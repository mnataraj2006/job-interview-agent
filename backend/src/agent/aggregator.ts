export interface AggregatedContext {
  resume?: any;
  interview?: any;
  roadmap?: any;
  analytics?: any;
  memory?: any;
}

export class ResultAggregator {
  /**
   * Merges multiple tool results into a structured aggregated context packet.
   * Ensures that duplicate fields or nested structures are handled or cleaned.
   */
  aggregate(toolResults: Array<{ toolName: string; result: any }>): AggregatedContext {
    const context: AggregatedContext = {};

    for (const { toolName, result } of toolResults) {
      if (!result) continue;

      switch (toolName) {
        case 'resumeTool':
          context.resume = this.cleanResumeData(result);
          break;
        case 'interviewTool':
          context.interview = result;
          break;
        case 'roadmapTool':
          context.roadmap = result;
          break;
        case 'analyticsTool':
          context.analytics = result;
          break;
        case 'memoryTool':
          context.memory = result;
          break;
        default:
          // For dynamically loaded or other tools, merge under generic key or ignore
          break;
      }
    }

    return context;
  }

  /**
   * Formats the aggregated context as a clean text string for injection into LLM prompts.
   */
  formatToPromptString(context: AggregatedContext): string {
    const blocks: string[] = [];

    if (context.resume) {
      blocks.push(`### Resume Information:\n${JSON.stringify(context.resume, null, 2)}`);
    }

    if (context.interview) {
      blocks.push(`### Active Mock Interview Context:\n${JSON.stringify(context.interview, null, 2)}`);
    }

    if (context.analytics) {
      blocks.push(`### Interview Analytics & Topic Performance:\n${JSON.stringify(context.analytics, null, 2)}`);
    }

    if (context.roadmap) {
      blocks.push(`### Current Study Roadmap / Timeline Plan:\n${JSON.stringify(context.roadmap, null, 2)}`);
    }

    if (context.memory) {
      blocks.push(`### Memory Search Results:\n${JSON.stringify(context.memory, null, 2)}`);
    }

    return blocks.join('\n\n');
  }

  private cleanResumeData(data: any): any {
    if (!data) return null;
    // Strip unnecessary database identifiers, __v, processing times if present to minimize prompt tokens
    const { _id, userId, createdAt, updatedAt, __v, processingTimeMs, ...clean } = data;
    return clean;
  }
}

export const resultAggregator = new ResultAggregator();
