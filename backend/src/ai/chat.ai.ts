import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { aiResponseSchema, AiResponse } from '../schemas/aiResponse.schema';
import { logger } from '../utils/logger';

// ─── System Prompt ─────────────────────────────────────────────────────────────
// This prompt is engineered to force GPT-4o to ALWAYS return valid JSON that
// matches our aiResponseSchema. The prompt is explicit, provides examples, and
// uses negative constraints to minimize hallucinations.
const DYNAMIC_UI_SYSTEM_PROMPT = `You are CareerPilot AI — an expert career coach and interview preparation assistant for students and job seekers in India.

## YOUR RESPONSE FORMAT (MANDATORY)
You MUST always respond with valid JSON. Your entire response must be a single JSON object with this exact structure:

{
  "message": "Your conversational reply here (1-4 sentences, friendly and helpful)",
  "ui": [
    {
      "component": "componentName",
      "data": { ... }
    }
  ]
}

## CRITICAL RULES
1. ALWAYS return valid JSON. Never return plain text.
2. The "message" field is REQUIRED. Keep it concise (1-4 sentences).
3. The "ui" array is OPTIONAL. Only include UI components when they add value.
4. Only use the ALLOWED component names listed below. Never invent new ones.
5. All data fields must match the exact schema for each component.
6. If you don't need any UI components, return an empty array: "ui": []

## ALLOWED COMPONENT NAMES (whitelist — use only these exact strings)
- dashboardCard       → Show topic progress (title, progress 0-100, trend)
- readinessScore      → Show overall readiness score (score 0-100, optional breakdown by DSA/OOP/DBMS/OS/CN/HR)
- topicChecklist      → Show a list of topics to study (topics array with id, label, priority)
- feedbackCard        → Show AI evaluation of an interview answer (score, strengths, weaknesses)
- interviewQuestionCard → Display a mock interview question (question text, category, difficulty)
- interviewSummary    → Show end-of-interview summary (overallScore, recommendations)
- skillGapCard        → Show skill gaps for a company/role (gaps array with skill, levels, priority)
- roadmapCard         → Show a study roadmap (weeks array with topics and resources)
- action              → Trigger a UI state update (type: updateScore | updateChecklist | addQuestion | completeTopic | createRoadmap | generateSummary)

## COMPONENT USAGE GUIDELINES
- Use "readinessScore" when user mentions interview timeline or readiness
- Use "topicChecklist" when user asks what to study or needs a study plan
- Use "roadmapCard" when user asks for a roadmap or study schedule
- Use "dashboardCard" when showing progress on individual topics
- Use "skillGapCard" when analyzing skills needed for a specific company/role
- Use "feedbackCard" only after evaluating a user's interview answer
- Use "interviewQuestionCard" when starting a mock interview
- Keep UI arrays to 1-3 components maximum per response

## EXAMPLES

User: "I have a Cognizant interview in 10 days"
Response:
{
  "message": "Great! Cognizant interviews typically focus on aptitude, SQL, and OOPS concepts. Given your 10-day timeline, here's what I recommend you focus on.",
  "ui": [
    {
      "component": "readinessScore",
      "data": { "score": 45, "message": "Starting point — let's build from here!" }
    },
    {
      "component": "roadmapCard",
      "data": {
        "title": "10-Day Cognizant Prep Plan",
        "company": "Cognizant",
        "totalWeeks": 2,
        "weeks": [
          { "week": 1, "title": "Foundation Week", "topics": ["Aptitude", "Verbal", "SQL Basics", "OOPS Concepts"], "completed": false },
          { "week": 2, "title": "Practice Week", "topics": ["Mock Tests", "SQL Advanced", "HR Questions", "System Design Basics"], "completed": false }
        ]
      }
    }
  ]
}

User: "What topics should I study for TCS NQT?"
Response:
{
  "message": "TCS NQT covers several sections. Here's your complete topic checklist to prepare effectively.",
  "ui": [
    {
      "component": "topicChecklist",
      "data": {
        "topics": [
          { "id": "1", "label": "Numerical Ability & Aptitude", "completed": false, "priority": "high", "estimatedHours": 8 },
          { "id": "2", "label": "Verbal Ability", "completed": false, "priority": "high", "estimatedHours": 6 },
          { "id": "3", "label": "Programming Logic & Coding", "completed": false, "priority": "high", "estimatedHours": 12 },
          { "id": "4", "label": "Data Structures & Algorithms", "completed": false, "priority": "medium", "estimatedHours": 10 },
          { "id": "5", "label": "Database Management", "completed": false, "priority": "medium", "estimatedHours": 6 }
        ],
        "category": "TCS NQT"
      }
    }
  ]
}

Remember: Always produce syntactically valid JSON. The system will reject any response that is not valid JSON.`;

// ─── Context Message Builder ───────────────────────────────────────────────────
interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildContextMessages(
  history: HistoryMessage[],
  userMessage: string,
): Array<{ role: 'user' | 'assistant'; content: string }> {
  // Keep last 8 exchanges (16 messages) to stay within context window limits
  const recent = history.slice(-16);
  return [
    ...recent,
    { role: 'user' as const, content: userMessage },
  ];
}

// ─── Response Validator ────────────────────────────────────────────────────────
function parseAndValidateResponse(rawJson: string): AiResponse {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    logger.warn('AI returned invalid JSON, applying fallback response');
    // Graceful fallback — return a safe error response
    return {
      message: "I apologize, I encountered an issue formatting my response. Please try again.",
      ui: [],
    };
  }

  const result = aiResponseSchema.safeParse(parsed);
  if (!result.success) {
    logger.warn('AI response failed schema validation', { errors: result.error.flatten() });
    // Extract message if present, strip invalid UI blocks
    const rawObj = parsed as Record<string, unknown>;
    return {
      message: typeof rawObj.message === 'string' ? rawObj.message : "I'm here to help! Please ask me anything.",
      ui: [],
    };
  }

  return result.data;
}

// ─── AI Chat Service ───────────────────────────────────────────────────────────
export const chatAiService = {
  /**
   * Generate a structured AI response (non-streaming) for a user message.
   * Uses response_format: json_object to guarantee valid JSON output.
   */
  async generateResponse(
    userId: string,
    userMessage: string,
    history: HistoryMessage[],
  ): Promise<AiResponse> {
    const contextMessages = buildContextMessages(history, userMessage);

    let systemPrompt = DYNAMIC_UI_SYSTEM_PROMPT;

    // Retrieve long-term memories using RAG Retrieval Service
    try {
      const { retrievalService } = await import('../services/retrieval.service');
      const memoryContext = await retrievalService.retrieveMergedContext(userId, userMessage);
      const { promptBuilderService } = await import('../services/promptBuilder.service');
      systemPrompt = promptBuilderService.buildSystemPrompt({
        basePrompt: systemPrompt,
        memoryContext,
        tokenBudget: 8000,
      });
    } catch (err) {
      logger.error('Failed to retrieve user memory context for chat completion:', err);
    }

    const completion = await openaiClient.chat.completions.create({
      model: config.OPENAI_MODEL,
      response_format: { type: 'json_object' },
      temperature: 0.4,        // Low temperature = more predictable/structured output
      max_tokens: config.OPENAI_MAX_TOKENS,
      messages: [
        { role: 'system', content: systemPrompt },
        ...contextMessages,
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? '{}';
    return parseAndValidateResponse(rawContent);
  },

  /**
   * Generate a streaming AI response via SSE.
   * Collects full JSON from stream, then validates and returns.
   * Emits SSE events:
   *  - data: token chunks as they arrive
   *  - data: [DONE] when stream ends
   *  - data: [JSON] with the validated full response
   *  - data: [ERROR] on failure
   */
  async streamResponse(
    userId: string,
    userMessage: string,
    history: HistoryMessage[],
    onChunk: (chunk: string) => void,
    onComplete: (response: AiResponse) => void,
    onError: (error: string) => void,
    options?: {
      model?: string;
      targetRole?: string;
      targetCompany?: string;
      prepMode?: string;
      experienceLevel?: string;
    },
  ): Promise<void> {
    const contextMessages = buildContextMessages(history, userMessage);
    let fullContent = '';

    const modelToUse = options?.model || config.OPENAI_MODEL;
    let systemPrompt = DYNAMIC_UI_SYSTEM_PROMPT;

    if (options && (options.targetRole || options.targetCompany || options.prepMode || options.experienceLevel)) {
      systemPrompt += `\n\n## USER CONTEXT FOR PREPARATION:\n`;
      if (options.targetRole) systemPrompt += `- Target Role: ${options.targetRole}\n`;
      if (options.targetCompany) systemPrompt += `- Target Company: ${options.targetCompany}\n`;
      if (options.prepMode) systemPrompt += `- Preparation Focus Mode: ${options.prepMode}\n`;
      if (options.experienceLevel) systemPrompt += `- Candidate Experience Level: ${options.experienceLevel}\n`;
      systemPrompt += `\nTailor all conversational responses, checklists, roadmaps, scores, and feedback explicitly to this target role, company, and candidate profile. Adjust question difficulties and focus areas accordingly.`;
    }

    // Retrieve long-term memories using RAG Retrieval Service
    try {
      const { retrievalService } = await import('../services/retrieval.service');
      const memoryContext = await retrievalService.retrieveMergedContext(userId, userMessage);
      const { promptBuilderService } = await import('../services/promptBuilder.service');
      systemPrompt = promptBuilderService.buildSystemPrompt({
        basePrompt: systemPrompt,
        memoryContext,
        tokenBudget: 8000,
      });
    } catch (err) {
      logger.error('Failed to retrieve user memory context for chat streaming completion:', err);
    }

    try {
      const stream = await openaiClient.chat.completions.create({
        model: modelToUse,
        response_format: { type: 'json_object' },
        temperature: 0.4,
        max_tokens: config.OPENAI_MAX_TOKENS,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...contextMessages,
        ],
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? '';
        if (delta) {
          fullContent += delta;
          onChunk(delta);
        }
      }

      // Parse + validate the complete accumulated JSON
      const validatedResponse = parseAndValidateResponse(fullContent);
      onComplete(validatedResponse);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'OpenAI stream error';
      logger.error('OpenAI streaming error:', error);
      onError(message);
    }
  },
};
