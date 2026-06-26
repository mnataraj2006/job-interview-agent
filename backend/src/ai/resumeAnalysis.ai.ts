import { openaiClient } from '../config/openai.config';
import { config } from '../config/env.config';
import { AIAnalysisResult } from '../types/resume.types';
import { ParsedResumeData } from '../types/resume.types';
import { AppError } from '../types/errors.types';
import { ResumeErrorCode } from '../types/resume-errors.types';
import { logger } from '../utils/logger';

// ─── Analysis Version ──────────────────────────────────────────────────────────
export const ANALYSIS_VERSION = '1.0';

// ─── System Prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are CareerPilot's expert resume analysis AI. Your role is to perform deep, accurate, and actionable resume evaluations for software engineering and technology roles.

You analyze resumes holistically: technical depth, project quality, education, experience progression, certifications, and overall interview readiness.

## Output Rules:
- Respond ONLY with a valid JSON object — no markdown, no code blocks, no explanations.
- Never include keys not defined in the schema.
- All arrays must have at least one item if applicable (do not return empty arrays unless truly nothing exists).
- readinessScore must be a number from 0 to 100.
- Scores should be honest and calibrated — a fresh graduate with 2 good projects should score 40-60, not 85+.

## Scoring Rubric:
- 0-30:  Very early stage. Missing most technical fundamentals.
- 31-50: Junior level. Some skills and projects but gaps are significant.
- 51-70: Mid-level. Solid foundation, good skills, but missing some depth or breadth.
- 71-85: Strong. Well-rounded, good projects, clear technical progression.
- 86-100: Exceptional. Deep expertise, impressive projects, production experience.

## JSON Schema to follow EXACTLY:
{
  "readinessScore": <integer 0-100>,
  "scoreSummary": "<one sentence explaining the score>",
  "strengths": [
    { "category": "<string>", "detail": "<string>" }
  ],
  "weaknesses": [
    { "category": "<string>", "detail": "<string>", "impact": "<string>" }
  ],
  "recommendations": [
    {
      "type": "<skill|project|certification|improvement>",
      "title": "<string>",
      "description": "<string>",
      "priority": "<high|medium|low>"
    }
  ],
  "targetRoles": ["<string>"],
  "missingSkills": ["<string>"]
}`;

// ─── User Prompt Builder ───────────────────────────────────────────────────────
const buildUserPrompt = (parsedData: ParsedResumeData): string => {
  const skillsStr = parsedData.skills.length > 0
    ? parsedData.skills.join(', ')
    : 'None listed';

  const educationStr = parsedData.education.length > 0
    ? parsedData.education.map(edu =>
        `${edu.degree} in ${edu.fieldOfStudy} from ${edu.institution} (${edu.startYear}-${edu.endYear})`
      ).join('\n')
    : 'No education listed';

  const experienceStr = parsedData.experience.length > 0
    ? parsedData.experience.map(exp =>
        `${exp.role} at ${exp.company} (${exp.startDate} - ${exp.endDate})\n` +
        `  Responsibilities: ${exp.description.join('; ')}\n` +
        `  Technologies: ${exp.technologies.join(', ')}`
      ).join('\n\n')
    : 'No experience listed';

  const projectsStr = parsedData.projects.length > 0
    ? parsedData.projects.map(proj =>
        `Project: ${proj.name}\n` +
        `  Description: ${proj.description}\n` +
        `  Technologies: ${proj.technologies.join(', ')}\n` +
        (proj.githubUrl ? `  GitHub: ${proj.githubUrl}` : '')
      ).join('\n\n')
    : 'No projects listed';

  const certificationsStr = parsedData.certifications.length > 0
    ? parsedData.certifications.map(cert =>
        `${cert.name} by ${cert.issuer} (${cert.year})`
      ).join('\n')
    : 'No certifications listed';

  return `Please analyze the following resume and return a JSON analysis:

## Candidate: ${parsedData.name || 'Unknown'}
## Contact: ${parsedData.email || 'N/A'} | ${parsedData.phone || 'N/A'}
## Location: ${parsedData.location || 'N/A'}
## LinkedIn: ${parsedData.linkedinUrl || 'N/A'}
## GitHub: ${parsedData.githubUrl || 'N/A'}

## SKILLS:
${skillsStr}

## EDUCATION:
${educationStr}

## WORK EXPERIENCE:
${experienceStr}

## PROJECTS:
${projectsStr}

## CERTIFICATIONS:
${certificationsStr}

---
Provide a thorough analysis. Be specific, honest, and constructive. Focus on tech industry standards.
Return ONLY the JSON object described in your system instructions.`;
};

// ─── AI Resume Analysis Service ────────────────────────────────────────────────
export class AIResumeAnalysisService {

  /**
   * Sends parsed resume data to OpenAI and returns structured AI analysis.
   * Uses JSON mode for guaranteed valid JSON output.
   */
  async analyzeResume(parsedData: ParsedResumeData): Promise<AIAnalysisResult> {
    logger.info(`Starting AI analysis for resume: ${parsedData.name || 'Unknown'}`);

    const userPrompt = buildUserPrompt(parsedData);

    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: config.OPENAI_MAX_TOKENS,
        temperature: 0.3,            // Low temp = consistent, deterministic output
        response_format: { type: 'json_object' }, // Enforces valid JSON
      });

      const rawResponse = completion.choices[0]?.message?.content;

      if (!rawResponse) {
        throw new AppError(
          'OpenAI returned an empty response',
          500,
          ResumeErrorCode.AI_ANALYSIS_FAILED,
        );
      }

      // Parse and validate the JSON response
      const analysisResult = this.parseAndValidateAIResponse(rawResponse);

      logger.info(`AI analysis completed. Readiness score: ${analysisResult.readinessScore}`);
      return analysisResult;

    } catch (error) {
      if (error instanceof AppError) throw error;

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('OpenAI API error:', errorMessage);

      throw new AppError(
        `AI analysis failed: ${errorMessage}`,
        500,
        ResumeErrorCode.AI_ANALYSIS_FAILED,
      );
    }
  }

  // ── Parse + Validate AI Response ─────────────────────────────────────────────
  private parseAndValidateAIResponse(rawJson: string): AIAnalysisResult {
    let parsed: Record<string, unknown>;

    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new AppError(
        'AI returned invalid JSON. Please try again.',
        500,
        ResumeErrorCode.AI_ANALYSIS_FAILED,
      );
    }

    // Validate and sanitize the required fields
    const readinessScore = typeof parsed['readinessScore'] === 'number'
      ? Math.min(100, Math.max(0, Math.round(parsed['readinessScore'])))
      : 0;

    return {
      readinessScore,
      scoreSummary: (parsed['scoreSummary'] as string) || 'Analysis complete.',
      strengths: Array.isArray(parsed['strengths']) ? parsed['strengths'] as AIAnalysisResult['strengths'] : [],
      weaknesses: Array.isArray(parsed['weaknesses']) ? parsed['weaknesses'] as AIAnalysisResult['weaknesses'] : [],
      recommendations: Array.isArray(parsed['recommendations']) ? parsed['recommendations'] as AIAnalysisResult['recommendations'] : [],
      targetRoles: Array.isArray(parsed['targetRoles']) ? parsed['targetRoles'] as string[] : [],
      missingSkills: Array.isArray(parsed['missingSkills']) ? parsed['missingSkills'] as string[] : [],
    };
  }
}

export const aiResumeAnalysisService = new AIResumeAnalysisService();
