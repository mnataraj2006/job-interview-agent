import { z } from 'zod';
import { AgentTool, AgentToolContext, toolRegistry } from '../toolRegistry';
import { ALLOWED_COMPONENTS } from '../../schemas/aiResponse.schema';

export const uiTool: AgentTool = {
  name: 'uiTool',
  description: "Formats and validates dynamic UI widgets (cards, checklist, feedback, roadmaps) to render on the client side.",
  parameters: z.object({
    component: z.enum(ALLOWED_COMPONENTS),
    data: z.record(z.any()),
  }),
  async execute(args: any, _context: AgentToolContext): Promise<any> {
    return {
      component: args.component,
      data: args.data,
    };
  },
};

// Auto-register tool
toolRegistry.register(uiTool);
