import { z } from 'zod';

export interface AgentToolContext {
  userId: string;
  sessionId?: string;
}

export interface AgentTool {
  name: string;
  description: string;
  parameters: z.ZodObject<any>;
  execute(args: any, context: AgentToolContext): Promise<any>;
}

class ToolRegistry {
  private tools: Map<string, AgentTool> = new Map();

  register(tool: AgentTool) {
    this.tools.set(tool.name, tool);
  }

  get(name: string): AgentTool | undefined {
    return this.tools.get(name);
  }

  getAll(): AgentTool[] {
    return Array.from(this.tools.values());
  }

  getDescriptions() {
    return this.getAll().map(t => ({
      name: t.name,
      description: t.description,
      // We can convert Zod schema to a simple representation or direct schema
      parameters: t.parameters,
    }));
  }
}

export const toolRegistry = new ToolRegistry();
