/**
 * Voice Input System – Unit Tests
 *
 * Stack: Vitest + @testing-library/react
 * These tests cover the useSpeechRecognition hook, VoiceButton, and
 * the permission / transcript flows without requiring a real browser API.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';

// ─── Mock the speechDetection service ─────────────────────────────────────────
vi.mock('@/services/speechDetection', () => ({
  isSpeechRecognitionSupported: true,
  getSpeechRecognitionConstructor: vi.fn(),
  requestMicrophoneAccess: vi.fn(),
  queryMicrophonePermission: vi.fn(),
}));

import * as detection from '@/services/speechDetection';

// ─── Mock Framer Motion to avoid animation overhead in tests ──────────────────
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...p }: React.PropsWithChildren<object>) =>
      React.createElement('div', p, children),
    button: ({ children, ...p }: React.PropsWithChildren<object>) =>
      React.createElement('button', p, children),
    span: ({ children, ...p }: React.PropsWithChildren<object>) =>
      React.createElement('span', p, children),
  },
  AnimatePresence: ({ children }: React.PropsWithChildren<object>) =>
    React.createElement(React.Fragment, null, children),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

type SpeechRecognitionMock = {
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  abort: ReturnType<typeof vi.fn>;
  onstart: ((ev: Event) => void) | null;
  onend: ((ev: Event) => void) | null;
  onresult: ((ev: object) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onspeechend: ((ev: Event) => void) | null;
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
};

function createMockRecognition(): SpeechRecognitionMock {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
    onstart: null,
    onend: null,
    onresult: null,
    onerror: null,
    onspeechend: null,
    continuous: false,
    interimResults: true,
    lang: 'en-US',
    maxAlternatives: 1,
  };
}

// ─── Tests: Browser Detection ─────────────────────────────────────────────────

describe('speechDetection', () => {
  it('reports supported when SpeechRecognition is present', async () => {
    const { isSpeechRecognitionSupported } = await import('@/services/speechDetection');
    expect(typeof isSpeechRecognitionSupported).toBe('boolean');
  });

  it('requestMicrophoneAccess resolves true when getUserMedia succeeds', async () => {
    const mockStream = { getTracks: () => [{ stop: vi.fn() }] };
    const getUserMedia = vi.fn().mockResolvedValue(mockStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    const { requestMicrophoneAccess } = await import('@/services/speechDetection');
    const result = await requestMicrophoneAccess();
    expect(result).toBe(true);
  });

  it('requestMicrophoneAccess resolves false when getUserMedia throws', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('NotAllowedError'));
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    const { requestMicrophoneAccess } = await import('@/services/speechDetection');
    const result = await requestMicrophoneAccess();
    expect(result).toBe(false);
  });
});

// ─── Tests: useSpeechRecognition Hook ────────────────────────────────────────

describe('useSpeechRecognition', () => {
  let mockRecognition: SpeechRecognitionMock;

  beforeEach(() => {
    mockRecognition = createMockRecognition();
    const MockCtor = vi.fn(() => mockRecognition);
    vi.mocked(detection.getSpeechRecognitionConstructor).mockReturnValue(
      MockCtor as unknown as import('@/types/speech').SpeechRecognitionConstructor
    );
    vi.mocked(detection.requestMicrophoneAccess).mockResolvedValue(true);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns isSupported=true when constructor is available', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());
    expect(result.current.isSupported).toBe(true);
  });

  it('starts listening when startListening is called with permission granted', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => {
      await result.current.startListening();
    });

    // Simulate browser firing onstart
    act(() => {
      mockRecognition.onstart?.(new Event('start'));
    });

    expect(mockRecognition.start).toHaveBeenCalledTimes(1);
    expect(result.current.isListening).toBe(true);
    expect(result.current.voiceState).toBe('listening');
  });

  it('sets permission=denied when microphone access is refused', async () => {
    vi.mocked(detection.requestMicrophoneAccess).mockResolvedValue(false);
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => {
      await result.current.startListening();
    });

    expect(result.current.permission).toBe('denied');
    expect(result.current.voiceState).toBe('error');
    expect(result.current.error?.code).toBe('not-allowed');
  });

  it('updates transcript with final results from onresult', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => {
      await result.current.startListening();
    });
    act(() => { mockRecognition.onstart?.(new Event('start')); });

    const mockEvent = {
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: true,
          length: 1,
          0: { transcript: 'Hello CareerPilot', confidence: 0.92 },
        },
      },
    };

    act(() => { mockRecognition.onresult?.(mockEvent as object); });

    expect(result.current.transcript).toBe('Hello CareerPilot');
    expect(result.current.confidence).toBeCloseTo(0.92);
  });

  it('updates interimTranscript with interim results', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => { await result.current.startListening(); });
    act(() => { mockRecognition.onstart?.(new Event('start')); });

    const interimEvent = {
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: false,
          length: 1,
          0: { transcript: 'Hello Car', confidence: 0 },
        },
      },
    };
    act(() => { mockRecognition.onresult?.(interimEvent as object); });

    expect(result.current.interimTranscript).toBe('Hello Car');
  });

  it('stops listening when stopListening is called', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => { await result.current.startListening(); });
    act(() => { mockRecognition.onstart?.(new Event('start')); });

    act(() => { result.current.stopListening(); });

    expect(result.current.isListening).toBe(false);
    expect(result.current.voiceState).toBe('idle');
  });

  it('handles network error gracefully', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => { await result.current.startListening(); });
    act(() => { mockRecognition.onstart?.(new Event('start')); });

    act(() => { mockRecognition.onerror?.({ error: 'network' }); });

    expect(result.current.error?.code).toBe('network');
    expect(result.current.voiceState).toBe('error');
  });

  it('resetTranscript clears transcript and interimTranscript', async () => {
    const { useSpeechRecognition } = await import('@/hooks/useSpeechRecognition');
    const { result } = renderHook(() => useSpeechRecognition());

    await act(async () => { await result.current.startListening(); });
    act(() => { mockRecognition.onstart?.(new Event('start')); });

    const ev = {
      resultIndex: 0,
      results: {
        length: 1,
        0: { isFinal: true, length: 1, 0: { transcript: 'test', confidence: 1 } },
      },
    };
    act(() => { mockRecognition.onresult?.(ev as object); });
    expect(result.current.transcript).toBe('test');

    act(() => { result.current.resetTranscript(); });
    expect(result.current.transcript).toBe('');
    expect(result.current.interimTranscript).toBe('');
  });
});

// ─── Tests: VoiceButton Component ────────────────────────────────────────────

describe('VoiceButton', () => {
  it('renders and is clickable in idle state', async () => {
    const { VoiceButton } = await import('@/components/voice/VoiceButton');
    const onToggle = vi.fn();

    render(
      <VoiceButton
        voiceState="idle"
        isSupported={true}
        isListening={false}
        interimTranscript=""
        onToggle={onToggle}
      />
    );

    const btn = screen.getByRole('button', { name: /start voice input/i });
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('is disabled when browser is unsupported', async () => {
    const { VoiceButton } = await import('@/components/voice/VoiceButton');

    render(
      <VoiceButton
        voiceState="unsupported"
        isSupported={false}
        isListening={false}
        interimTranscript=""
        onToggle={vi.fn()}
      />
    );

    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
  });

  it('shows aria-pressed=true when listening', async () => {
    const { VoiceButton } = await import('@/components/voice/VoiceButton');

    render(
      <VoiceButton
        voiceState="listening"
        isSupported={true}
        isListening={true}
        interimTranscript="Hello"
        onToggle={vi.fn()}
      />
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });
});

// ─── Tests: PermissionDialog ──────────────────────────────────────────────────

describe('PermissionDialog', () => {
  it('renders when isOpen=true', async () => {
    const { PermissionDialog } = await import('@/components/voice/PermissionDialog');
    const error = { code: 'not-allowed' as const, message: 'Microphone permission denied.' };

    render(
      <PermissionDialog
        isOpen={true}
        error={error}
        onRetry={vi.fn()}
        onDismiss={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Microphone Blocked/i)).toBeInTheDocument();
  });

  it('does not render when isOpen=false', async () => {
    const { PermissionDialog } = await import('@/components/voice/PermissionDialog');

    render(
      <PermissionDialog
        isOpen={false}
        error={null}
        onRetry={vi.fn()}
        onDismiss={vi.fn()}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('calls onDismiss when Dismiss is clicked', async () => {
    const { PermissionDialog } = await import('@/components/voice/PermissionDialog');
    const onDismiss = vi.fn();
    const error = { code: 'not-allowed' as const, message: 'Permission denied.' };

    render(
      <PermissionDialog
        isOpen={true}
        error={error}
        onRetry={vi.fn()}
        onDismiss={onDismiss}
      />
    );

    fireEvent.click(screen.getByText('Dismiss'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
