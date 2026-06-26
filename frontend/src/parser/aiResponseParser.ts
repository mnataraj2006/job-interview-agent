import { AiResponse, aiResponseSchema, ALLOWED_COMPONENTS, UiBlock } from '@/types/ai.types';

// ─── Parse Result ──────────────────────────────────────────────────────────────
export type ParseResult =
  | { success: true; data: AiResponse }
  | { success: false; error: string; fallback: AiResponse };

const FALLBACK_RESPONSE: AiResponse = {
  message: "I encountered an issue formatting my response. Please try asking again.",
  ui: [],
};

// ─── Parser Engine ─────────────────────────────────────────────────────────────
export const aiResponseParser = {
  /**
   * Parse and validate a raw JSON string from the SSE stream.
   * Returns either a validated AiResponse or a structured fallback.
   * NEVER throws — all errors are captured and returned as ParseResult.
   */
  parse(raw: string): ParseResult {
    // Step 1: JSON parse
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw.trim());
    } catch {
      return {
        success: false,
        error: 'Invalid JSON from AI response',
        fallback: FALLBACK_RESPONSE,
      };
    }

    // Step 2: Zod schema validation
    const result = aiResponseSchema.safeParse(parsed);
    if (!result.success) {
      // Attempt to salvage the message field even if UI blocks are invalid
      const rawObj = parsed as Record<string, unknown>;
      const salvaged: AiResponse = {
        message:
          typeof rawObj.message === 'string' && rawObj.message.length > 0
            ? rawObj.message
            : FALLBACK_RESPONSE.message,
        ui: [],
      };
      return {
        success: false,
        error: result.error.message,
        fallback: salvaged,
      };
    }

    // Step 3: Filter out any unknown component names (belt-and-suspenders)
    const safeUi = result.data.ui.filter(block =>
      (ALLOWED_COMPONENTS as readonly string[]).includes(block.component),
    );

    return {
      success: true,
      data: { ...result.data, ui: safeUi as UiBlock[] },
    };
  },

  /**
   * Extract best-effort response from a ParseResult.
   * Always returns a usable AiResponse.
   */
  getResponse(result: ParseResult): AiResponse {
    return result.success ? result.data : result.fallback;
  },

  /**
   * Check if a string looks like complete JSON (quick heuristic
   * to avoid trying to parse partial SSE buffer).
   */
  isLikelyComplete(buffer: string): boolean {
    const trimmed = buffer.trim();
    return trimmed.startsWith('{') && trimmed.endsWith('}');
  },
};
