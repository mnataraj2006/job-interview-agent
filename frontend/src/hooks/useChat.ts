import { useRef, useCallback } from 'react';
import { useCareerPilotStore } from '@/store/useCareerPilotStore';
import { aiResponseParser } from '@/parser/aiResponseParser';
import { SseSessionEvent, SseTokenEvent, SseDoneEvent, SseErrorEvent, AiResponse } from '@/types/ai.types';
import { chatApi } from '@/services/chatApi';

interface UseChatReturn {
  sendMessage: (text: string, sessionId?: string) => Promise<void>;
  isStreaming: boolean;
  error: string | null;
  clearError: () => void;
}

/**
 * useChat — manages the full SSE lifecycle for AI chat.
 *
 * SSE Event Protocol (matches backend):
 *   event: session  → { sessionId: string }
 *   event: token    → { token: string }
 *   event: response → validated AiResponse JSON
 *   event: error    → { message: string }
 *   event: done     → { sessionId: string }
 */
export function useChat(): UseChatReturn {
  const {
    addUserMessage,
    setStreaming,
    setError,
    updateStreamingMessage,
    finalizeStreamingMessage,
    setActiveSession,
    setSessions,
    error,
    settings,
  } = useCareerPilotStore();

  // Ref to cancel fetch in-flight
  const abortControllerRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (text: string, sessionId?: string) => {
    if (!text.trim()) return;

    // Cancel any previous in-flight request
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    // Optimistic: add user message immediately
    addUserMessage(text);
    setStreaming(true);
    setError(null);

    try {
      const token = localStorage.getItem('careerpilot-access-token');
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: text,
          sessionId,
          model: settings.modelSelected,
          targetRole: settings.targetRole,
          targetCompany: settings.targetCompany,
          prepMode: settings.prepMode,
          experienceLevel: settings.experienceLevel,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (response.status === 401) {
        console.warn("[CareerPilot] useChat: Access token expired. Redirecting to login.");
        localStorage.removeItem('careerpilot-access-token');
        window.location.href = '/auth';
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('Response body is null');
      }

      // ── Stream reader ────────────────────────────────────────────────────────
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResponse: AiResponse | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE frames from buffer
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? ''; // Keep incomplete frame

        for (const frame of frames) {
          if (!frame.trim()) continue;

          // Parse event type and data
          const eventMatch = frame.match(/^event: (\w+)/m);
          const dataMatch  = frame.match(/^data: (.+)$/m);

          if (!dataMatch) continue;
          const eventType = eventMatch?.[1] ?? 'message';
          const rawData   = dataMatch[1];

          let parsed: unknown;
          try { parsed = JSON.parse(rawData); } catch { continue; }

          switch (eventType) {
            case 'session': {
              const evt = parsed as SseSessionEvent;
              setActiveSession(evt.sessionId);
              break;
            }
            case 'token': {
              const evt = parsed as SseTokenEvent;
              updateStreamingMessage(evt.token);
              break;
            }
            case 'response': {
              // Full validated JSON response from backend
              const parseResult = aiResponseParser.parse(JSON.stringify(parsed));
              finalResponse = aiResponseParser.getResponse(parseResult);
              break;
            }
            case 'error': {
              const evt = parsed as SseErrorEvent;
              setError(evt.message);
              setStreaming(false);
              break;
            }
            case 'done': {
              const evt = parsed as SseDoneEvent;
              setActiveSession(evt.sessionId);
              break;
            }
          }
        }
      }

      // Finalize: add the complete assistant message with UI blocks
      if (finalResponse) {
        finalizeStreamingMessage(finalResponse);
      } else {
        finalizeStreamingMessage({ message: 'Response received.', ui: [] });
      }

      // Refresh sessions to show any newly created session in the sidebar
      chatApi.listSessions()
        .then(data => setSessions(data))
        .catch(err => console.error("[CareerPilot] Failed to refresh sessions:", err));
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Network error';
      setError(msg);
      setStreaming(false);
    }
  }, [addUserMessage, setStreaming, setError, updateStreamingMessage, finalizeStreamingMessage, setActiveSession, setSessions]);

  const clearError = useCallback(() => setError(null), [setError]);

  return {
    sendMessage,
    isStreaming: useCareerPilotStore(s => s.isStreaming),
    error,
    clearError,
  };
}
