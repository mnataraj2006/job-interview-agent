import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { AppError } from '../types/errors.types';
import { logger } from '../utils/logger';
import { InterviewType, ExperienceLevel, InterviewDifficulty } from '../models/interviewSession.model';
import { QuestionCategory } from '../models/question.model';

// ─── Interfaces for AI Output ──────────────────────────────────────────────────
export interface AIInterviewPlan {
  topics: string[];
  evaluationCriteria: string;
  firstQuestion: {
    questionText: string;
    category: QuestionCategory;
    difficulty: InterviewDifficulty;
  };
}

export interface AIGeneratedQuestion {
  questionText: string;
  category: QuestionCategory;
  difficulty: InterviewDifficulty;
}

export interface AIAnswerEvaluation {
  evaluation: {
    correctness: number;
    completeness: number;
    clarity: number;
    confidence: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  modelAnswer: string;
}

// ─── AI Mock Interview Service ─────────────────────────────────────────────────
export class AIInterviewService {

  // 1. Generate Interview Plan & First Question
  async generateInterviewPlan(params: {
    role: string;
    company: string;
    interviewType: InterviewType;
    experienceLevel: ExperienceLevel;
    difficulty: InterviewDifficulty;
  }): Promise<AIInterviewPlan> {
    const { role, company, interviewType, experienceLevel, difficulty } = params;
    logger.info(`AI: Generating ${interviewType} interview plan for ${role} at ${company} (${difficulty}/${experienceLevel})`);

    const systemPrompt = `You are CareerPilot's master interview conductor AI. Your task is to plan a mock interview and generate the first question.
You MUST output ONLY a valid JSON object. Do not include markdown codeblocks or trailing comments.

Follow this JSON Schema:
{
  "topics": ["Topic 1", "Topic 2", "Topic 3"],
  "evaluationCriteria": "Detailed explanation of what skills and performance indicators to evaluate.",
  "firstQuestion": {
    "questionText": "First question text",
    "category": "DSA|OOP|DBMS|OS|CN|HR|Behavioral",
    "difficulty": "Easy|Medium|Hard"
  }
}

Guidelines based on Interview Type:
- HR: Focus on soft skills, alignment with ${company}, career goals, and common HR prompts. First question category must be "HR".
- Technical: Focus on CS subjects (DSA, OOP, DBMS, OS, CN) and programming (C, C++, Java, Python, JS, SQL). Category must be one of: "DSA", "OOP", "DBMS", "OS", "CN".
- Behavioral: STAR-format prompts focusing on past experiences, challenges, conflict, and teamwork. Category must be "Behavioral".

Company Context:
If ${company} is Google/Amazon/Microsoft, simulate their high standards. For example: Google focuses on deep algorithmic problem-solving. Amazon focuses on leadership principles. TCS/Infosys/Accenture focuses on foundational concepts.
`;

    const userPrompt = `Generate a ${difficulty} difficulty interview plan for a ${experienceLevel} level candidate interviewing for a ${role} role at ${company}. Type: ${interviewType}.`;

    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.5,
        response_format: { type: 'json_object' },
      });

      const rawJson = completion.choices[0]?.message?.content;
      if (!rawJson) throw new Error('Empty AI response');

      return JSON.parse(rawJson) as AIInterviewPlan;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown AI error';
      logger.error('Failed to generate interview plan from AI:', errMsg);
      throw new AppError(`Failed to plan interview: ${errMsg}`, 500, 'AI_PLANNING_FAILED');
    }
  }

  // 2. Generate Next Adaptive Question
  async generateNextQuestion(
    session: {
      role: string;
      company: string;
      interviewType: InterviewType;
      experienceLevel: ExperienceLevel;
      difficulty: InterviewDifficulty;
    },
    history: Array<{
      questionText: string;
      category: QuestionCategory;
      difficulty: InterviewDifficulty;
      answerText?: string;
      score?: number;
    }>,
  ): Promise<AIGeneratedQuestion> {
    logger.info(`AI: Generating next adaptive question for session of ${session.role}`);

    const systemPrompt = `You are CareerPilot's expert interviewer AI. Your task is to dynamically generate the next question.
You MUST output ONLY a valid JSON object. Do not include markdown codeblocks or trailing comments.

Follow this JSON Schema:
{
  "questionText": "The next question",
  "category": "DSA|OOP|DBMS|OS|CN|HR|Behavioral",
  "difficulty": "Easy|Medium|Hard"
}

Dynamic Difficulty Adaptation rules:
- Look at the candidate's last answer score (0-100 scale).
- If the score was low (under 50), adapt the difficulty down (e.g. from Hard to Medium, or Medium to Easy) or ask a simplified follow-up question clarifying the same topic.
- If the score was high (above 80), raise the difficulty (e.g. from Easy to Medium, or Medium to Hard) or ask a challenging extension of the same concept.
- If the score was average (50-80), maintain the current difficulty and move to another topic related to the interview type.
- Do NOT repeat questions that have already been asked in the history.

Interview Context:
- Role: ${session.role}
- Company: ${session.company}
- Interview Type: ${session.interviewType}
- Overall Difficulty Target: ${session.difficulty}
`;

    const userPrompt = `Given the following conversation history:
${JSON.stringify(history, null, 2)}

Generate the next question matching the rules.`;

    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.6,
        response_format: { type: 'json_object' },
      });

      const rawJson = completion.choices[0]?.message?.content;
      if (!rawJson) throw new Error('Empty AI response');

      return JSON.parse(rawJson) as AIGeneratedQuestion;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown AI error';
      logger.error('Failed to generate next question from AI:', errMsg);
      throw new AppError(`Failed to generate question: ${errMsg}`, 500, 'AI_QUESTION_FAILED');
    }
  }

  // 3. Evaluate Answer & Generate Feedback
  async evaluateAnswer(
    question: { questionText: string; category: QuestionCategory; difficulty: InterviewDifficulty },
    answerText: string,
  ): Promise<AIAnswerEvaluation> {
    logger.info(`AI: Evaluating answer for category ${question.category}`);

    const systemPrompt = `You are CareerPilot's senior candidate evaluator AI. Your role is to perform strict, constructive evaluations of candidates' answers.
You MUST output ONLY a valid JSON object. Do not include markdown codeblocks or trailing comments.

Follow this JSON Schema:
{
  "evaluation": {
    "correctness": <integer 0-100>,
    "completeness": <integer 0-100>,
    "clarity": <integer 0-100>,
    "confidence": <integer 0-100>,
    "communication": <integer 0-100>
  },
  "strengths": ["Strength point 1", "Strength point 2"],
  "weaknesses": ["Weakness point 1", "Weakness point 2"],
  "improvements": ["Improvement advice 1", "Improvement advice 2"],
  "modelAnswer": "Comprehensive, correct model answer showing how a senior candidate would answer this question perfectly."
}

Evaluation Rubric:
- correctness: Accuracy of the technical concepts/facts.
- completeness: Did they address all parts of the question, or did they miss edge cases, time/space complexity, or context?
- clarity: Is the answer structured, coherent, and easy to follow, or is it vague/rambling?
- confidence: Assertive, lack of filler words ("uh", "um", "I think", "maybe" in their text), and definite statements.
- communication: Professional tone, clear syntax, and terminology usage.
`;

    const userPrompt = `
Question Category: ${question.category}
Question Difficulty: ${question.difficulty}
Question: ${question.questionText}

Candidate's Answer:
"${answerText}"

Provide the evaluation and feedback.`;

    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const rawJson = completion.choices[0]?.message?.content;
      if (!rawJson) throw new Error('Empty AI response');

      return JSON.parse(rawJson) as AIAnswerEvaluation;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown AI error';
      logger.error('Failed to evaluate answer from AI:', errMsg);
      throw new AppError(`Failed to evaluate answer: ${errMsg}`, 500, 'AI_EVALUATION_FAILED');
    }
  }
}

export const aiInterviewService = new AIInterviewService();
