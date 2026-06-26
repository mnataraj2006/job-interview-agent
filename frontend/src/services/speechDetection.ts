import type { SpeechRecognitionConstructor } from '@/types/speech';

// ─── Browser Feature Detection ─────────────────────────────────────────────────

/**
 * Returns the native SpeechRecognition constructor (prefixed or not),
 * or null when the browser does not support it.
 */
export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;

  const w = window as Window;

  if (w.SpeechRecognition) return w.SpeechRecognition;
  if (w.webkitSpeechRecognition) return w.webkitSpeechRecognition;

  return null;
}

/** True when the current browser supports the Web Speech API. */
export const isSpeechRecognitionSupported: boolean =
  getSpeechRecognitionConstructor() !== null;

/**
 * Check the current microphone permission state without triggering a prompt.
 * Falls back to 'prompt' when the Permissions API is unavailable.
 */
export async function queryMicrophonePermission(): Promise<PermissionState> {
  try {
    if (navigator.permissions) {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      return status.state;
    }
  } catch {
    // Permissions API may not support 'microphone' query in some environments
  }
  return 'prompt';
}

/**
 * Request actual microphone access so the browser shows its native prompt.
 * Returns true if access was granted.
 */
export async function requestMicrophoneAccess(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    // Immediately stop all tracks — we only needed the permission prompt.
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}
