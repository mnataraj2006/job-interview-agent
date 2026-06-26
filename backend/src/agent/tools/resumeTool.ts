import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { resumeRepository, resumeAnalysisRepository } from '../../repositories/resume.repository';

export const resumeTool: AgentTool = {
  name: 'resumeTool',
  description: "Retrieves the user's active resume details, parsed work/project history, skills list, and previous AI readiness analysis.",
  parameters: z.object({}),
  async execute(_args: any, context: AgentToolContext): Promise<any> {
    const resume = await resumeRepository.findLatestByUserId(context.userId);
    if (!resume) {
      return { hasResume: false, message: 'No resume uploaded yet.' };
    }

    const analysis = await resumeAnalysisRepository.findByResumeId(resume._id.toString());

    return {
      hasResume: true,
      resumeId: resume._id.toString(),
      fileName: resume.originalFileName,
      status: resume.status,
      uploadedAt: resume.uploadedAt,
      parsedData: analysis?.parsedData || null,
      aiAnalysis: analysis?.aiAnalysis || null,
    };
  },
};

// Auto-register tool
toolRegistry.register(resumeTool);
