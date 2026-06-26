import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { openaiClient } from '../../config/openai.config';
import { config } from '../../config/env.config';
import { logger } from '../../utils/logger';

export const roadmapTool: AgentTool = {
  name: 'roadmapTool',
  description: "Generates a customized, weekly study roadmap/timeline plan for a user to prepare for a target role and company, taking into account their weak areas and preparation timeline.",
  parameters: z.object({
    role: z.string().optional(),
    company: z.string().optional(),
    timelineWeeks: z.number().optional(),
    weakTopics: z.array(z.string()).optional(),
    experienceLevel: z.string().optional(),
  }),
  async execute(args: any, context: AgentToolContext): Promise<any> {
    const role = args.role || 'Software Engineer';
    const company = args.company || 'Tech Company';
    const timelineWeeks = args.timelineWeeks || 4;
    const weakTopics = args.weakTopics || [];
    const experienceLevel = args.experienceLevel || 'Fresher';

    logger.info(`RoadmapTool: Generating roadmap for user=${context.userId}, role=${role}, company=${company}, weeks=${timelineWeeks}`);

    const prompt = `You are a CareerPilot Study Planner.
Generate a structured, weekly study roadmap for a candidate preparing for a job interview.

Candidate Details:
- Target Role: ${role}
- Target Company: ${company}
- Experience Level: ${experienceLevel}
- Timeline: ${timelineWeeks} weeks
- Weak Topics/Focus Areas: ${weakTopics.length > 0 ? weakTopics.join(', ') : 'None specified (general prep)'}

You MUST return a single valid JSON object that matches this schema:
{
  "title": "Name of the roadmap (e.g. 4-Week Prep Plan for Google (Software Engineer))",
  "company": "${company}",
  "role": "${role}",
  "totalWeeks": ${timelineWeeks},
  "weeks": [
    {
      "week": number (1-based index),
      "title": "Theme of the week",
      "topics": ["Specific Topic 1", "Specific Topic 2"],
      "resources": ["Recommended Resource 1 (e.g. LeetCode, MDN, YouTube link/name)"],
      "completed": false
    }
  ]
}

Ensure the roadmap contains exactly ${timelineWeeks} weeks. Do not output anything other than the JSON object.`;

    try {
      const completion = await openaiClient.chat.completions.create({
        model: config.OPENAI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.3,
        messages: [
          { role: 'system', content: 'You are a career development API that strictly returns valid JSON matching the specified schemas.' },
          { role: 'user', content: prompt },
        ],
      });

      const raw = completion.choices[0]?.message?.content ?? '{}';
      const parsed = JSON.parse(raw);
      return parsed;
    } catch (err) {
      logger.error('RoadmapTool: Failed to generate roadmap via OpenAI:', err);
      // Fallback roadmap
      return {
        title: `${timelineWeeks}-Week Preparation Plan for ${company}`,
        company,
        role,
        totalWeeks: timelineWeeks,
        weeks: Array.from({ length: timelineWeeks }, (_, i) => ({
          week: i + 1,
          title: `Preparation Phase ${i + 1}`,
          topics: ['General Mock Interviews', 'Q&A Practice', 'Review past mistakes'],
          resources: ['CareerPilot Dashboard'],
          completed: false,
        })),
      };
    }
  },
};

// Auto-register tool
toolRegistry.register(roadmapTool);
