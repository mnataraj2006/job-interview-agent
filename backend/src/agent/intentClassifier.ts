import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { logger } from '../utils/logger';

export type AgentIntent =
  | 'RESUME_ANALYSIS'
  | 'INTERVIEW_PREPARATION'
  | 'MOCK_INTERVIEW'
  | 'ROADMAP_GENERATION'
  | 'READINESS_ANALYSIS'
  | 'CAREER_GUIDANCE'
  | 'COMPANY_PREPARATION'
  | 'SKILL_GAP_ANALYSIS'
  | 'MEMORY_QUERY'
  | 'GENERAL_CHAT';

export interface ExtractedParameters {
  company?: string | null;
  role?: string | null;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | null;
  experienceLevel?: 'Entry' | 'Mid' | 'Senior' | null;
  category?: string | null;
  topics?: string[] | null;
  query?: string | null;
}

export interface IntentClassificationResult {
  intent: AgentIntent;
  confidence: number;
  reasoning: string;
  extractedParameters: ExtractedParameters;
}

const INTENT_CLASSIFICATION_SYSTEM_PROMPT = `You are the core Intent Classifier for CareerPilot.
Your job is to analyze the user's message and determine their primary intent from the following list of 10 supported intents:

1. RESUME_ANALYSIS: Analyzing user's resume, uploading resume, evaluating resume content, recommending resume fixes.
2. INTERVIEW_PREPARATION: General mock interview questions, start prep sessions, learning topics.
3. MOCK_INTERVIEW: An active mock interview context (starting a mock interview, answering questions, evaluating interview).
4. ROADMAP_GENERATION: Requests for study roadmaps, preparation timelines, schedules (e.g. 5 days, 2 weeks plan).
5. READINESS_ANALYSIS: Checking scores, progress tracker, readiness dashboard request.
6. CAREER_GUIDANCE: General guidance on choosing a career path, roles, transition.
7. COMPANY_PREPARATION: Focusing prep on a specific company (e.g. Google, Infosys, Cognizant).
8. SKILL_GAP_ANALYSIS: Evaluating matching skills vs job descriptions, missing skills.
9. MEMORY_QUERY: Asking the AI what it remembers about the user, their background, previous sessions, or past mistakes.
10. GENERAL_CHAT: Conversational greeting, general non-technical talk, fallback.

You MUST also extract relevant parameters from the message:
- company: Target company name mentioned (e.g., "Cognizant", "Google")
- role: Target job role mentioned (e.g., "Frontend Developer", "Software Engineer")
- difficulty: Difficulty level mentioned ("Easy", "Medium", "Hard")
- experienceLevel: Experience level mentioned ("Entry", "Mid", "Senior")
- category: Specific subject category (e.g., "DSA", "OOP", "DBMS", "OS", "CN", "HR")
- topics: Specific programming language or technical topic (e.g., ["React", "Python", "SQL"])
- query: The raw query for vector memory retrieval if they are asking about their profile/history.

## RESPONSE FORMAT
You MUST respond with a single, valid JSON object with the following schema:
{
  "intent": "INTENT_NAME",
  "confidence": 0.0 to 1.0,
  "reasoning": "brief explanation",
  "extractedParameters": {
    "company": string or null,
    "role": string or null,
    "difficulty": "Easy" | "Medium" | "Hard" | null,
    "experienceLevel": "Entry" | "Mid" | "Senior" | null,
    "category": string or null,
    "topics": array of strings or null,
    "query": string or null
  }
}
`;

export class IntentClassifier {
  async classify(userMessage: string): Promise<IntentClassificationResult> {
    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.1, // low temp for deterministic classification
        messages: [
          { role: 'system', content: INTENT_CLASSIFICATION_SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
      });

      const rawContent = completion.choices[0]?.message?.content ?? '{}';
      const parsed = JSON.parse(rawContent) as IntentClassificationResult;

      // Ensure fallback values
      if (!parsed.intent) parsed.intent = 'GENERAL_CHAT';
      if (!parsed.confidence) parsed.confidence = 0.5;
      if (!parsed.extractedParameters) parsed.extractedParameters = {};

      logger.info(`Classified user intent: ${parsed.intent} (confidence: ${parsed.confidence})`);
      return parsed;
    } catch (err) {
      logger.error('Failed to classify user intent via OpenAI:', err);
      // Fallback
      return {
        intent: 'GENERAL_CHAT',
        confidence: 0.5,
        reasoning: 'Fallback due to classification error',
        extractedParameters: {},
      };
    }
  }
}

export const intentClassifier = new IntentClassifier();
