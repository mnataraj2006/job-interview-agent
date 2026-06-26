import { chatService } from '../../src/services/chat.service';
import { chatRepository } from '../../src/repositories/chat.repository';
import { chatAiService } from '../../src/ai/chat.ai';
import { AppError } from '../../src/types/errors.types';
import { Response } from 'express';
import { IChatSessionDocument } from '../../src/models/chatSession.model';

jest.mock('../../src/repositories/chat.repository', () => ({
  chatRepository: {
    create: jest.fn(),
    findByIdAndUser: jest.fn(),
    appendMessage: jest.fn(),
    getRecentMessages: jest.fn(),
    findByUser: jest.fn(),
    softDelete: jest.fn(),
  },
}));

jest.mock('../../src/ai/chat.ai', () => ({
  chatAiService: {
    streamResponse: jest.fn(),
  },
}));

describe('ChatService', () => {
  const userId = 'user_123';
  const sessionId = 'session_123';
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockResponse = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
  });

  describe('handleMessage()', () => {
    it('should create a new session and stream OpenAI response', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        title: 'Hello',
      } as unknown as IChatSessionDocument;

      (chatRepository.create as jest.Mock).mockResolvedValue(mockSession);
      (chatRepository.getRecentMessages as jest.Mock).mockResolvedValue([
        { role: 'user', content: 'Hello' }
      ]);

      (chatAiService.streamResponse as jest.Mock).mockImplementation(
        async (_userId, _msg, _history, onChunk, onComplete, _onError) => {
          onChunk('A');
          onChunk('B');
          onComplete({ message: 'AB', ui: [] });
        }
      );

      await chatService.handleMessage(userId, 'Hello', undefined, mockResponse as Response);

      expect(chatRepository.create).toHaveBeenCalledWith(userId, 'Hello');
      expect(chatRepository.appendMessage).toHaveBeenCalledTimes(2); // user and assistant
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
      expect(mockResponse.write).toHaveBeenCalledWith(`event: session\ndata: ${JSON.stringify({ sessionId })}\n\n`);
      expect(mockResponse.write).toHaveBeenCalledWith(`event: token\ndata: ${JSON.stringify({ token: 'A' })}\n\n`);
      expect(mockResponse.write).toHaveBeenCalledWith(`event: token\ndata: ${JSON.stringify({ token: 'B' })}\n\n`);
      expect(mockResponse.write).toHaveBeenCalledWith(`event: response\ndata: ${JSON.stringify({ message: 'AB', ui: [] })}\n\n`);
      expect(mockResponse.write).toHaveBeenCalledWith(`event: done\ndata: ${JSON.stringify({ sessionId })}\n\n`);
      expect(mockResponse.end).toHaveBeenCalled();
    });

    it('should use existing session if sessionId is provided', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        title: 'Hello',
      } as unknown as IChatSessionDocument;

      (chatRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);
      (chatRepository.getRecentMessages as jest.Mock).mockResolvedValue([]);
      (chatAiService.streamResponse as jest.Mock).mockImplementation(
        async (_userId, _msg, _history, _onChunk, onComplete, _onError) => {
          onComplete({ message: 'Hi', ui: [] });
        }
      );

      await chatService.handleMessage(userId, 'Hi there', sessionId, mockResponse as Response);

      expect(chatRepository.findByIdAndUser).toHaveBeenCalledWith(sessionId, userId);
      expect(chatRepository.create).not.toHaveBeenCalled();
      expect(chatRepository.appendMessage).toHaveBeenCalledTimes(2);
    });

    it('should throw AppError if session is not found', async () => {
      (chatRepository.findByIdAndUser as jest.Mock).mockResolvedValue(null);

      await expect(
        chatService.handleMessage(userId, 'Hi there', sessionId, mockResponse as Response)
      ).rejects.toThrow(AppError);
    });

    it('should handle errors in chatAiService streamResponse gracefully', async () => {
      const mockSession = {
        _id: { toString: () => sessionId },
        title: 'Hello',
      } as unknown as IChatSessionDocument;

      (chatRepository.create as jest.Mock).mockResolvedValue(mockSession);
      (chatRepository.getRecentMessages as jest.Mock).mockResolvedValue([]);

      (chatAiService.streamResponse as jest.Mock).mockImplementation(
        async (_userId, _msg, _history, _onChunk, _onComplete, onError) => {
          onError('Stream failed');
        }
      );

      await chatService.handleMessage(userId, 'Hello', undefined, mockResponse as Response);

      expect(mockResponse.write).toHaveBeenCalledWith(`event: error\ndata: ${JSON.stringify({ message: 'Stream failed' })}\n\n`);
    });
  });

  describe('listSessions()', () => {
    it('should list sessions for user', async () => {
      (chatRepository.findByUser as jest.Mock).mockResolvedValue([]);
      await chatService.listSessions(userId, 10, 0);
      expect(chatRepository.findByUser).toHaveBeenCalledWith(userId, 10, 0);
    });
  });

  describe('getSession()', () => {
    it('should return session if found', async () => {
      const mockSession = { _id: sessionId };
      (chatRepository.findByIdAndUser as jest.Mock).mockResolvedValue(mockSession);
      const res = await chatService.getSession(userId, sessionId);
      expect(res).toBe(mockSession);
    });

    it('should throw AppError if session not found', async () => {
      (chatRepository.findByIdAndUser as jest.Mock).mockResolvedValue(null);
      await expect(chatService.getSession(userId, sessionId)).rejects.toThrow(AppError);
    });
  });

  describe('deleteSession()', () => {
    it('should call soft delete', async () => {
      (chatRepository.softDelete as jest.Mock).mockResolvedValue(true);
      await chatService.deleteSession(userId, sessionId);
      expect(chatRepository.softDelete).toHaveBeenCalledWith(sessionId, userId);
    });

    it('should throw AppError if session delete fails', async () => {
      (chatRepository.softDelete as jest.Mock).mockResolvedValue(false);
      await expect(chatService.deleteSession(userId, sessionId)).rejects.toThrow(AppError);
    });
  });
});
