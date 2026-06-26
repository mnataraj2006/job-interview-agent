import axios from 'axios';
import { ChatSession, ChatSessionDetail } from '@/types/ai.types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('careerpilot-access-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 Unauthorized globally (auto-logout on token expiration)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("[CareerPilot] Access token expired or unauthorized. Redirecting to login.");
      localStorage.removeItem('careerpilot-access-token');
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }
    return Promise.reject(error);
  }
);

export const chatApi = {
  listSessions: async (limit = 20): Promise<ChatSession[]> => {
    const { data } = await api.get<{ data: ChatSession[] }>(`/chat/sessions?limit=${limit}`);
    return data.data;
  },

  getSession: async (sessionId: string): Promise<ChatSessionDetail> => {
    const { data } = await api.get<{ data: ChatSessionDetail }>(`/chat/sessions/${sessionId}`);
    return data.data;
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    await api.delete(`/chat/sessions/${sessionId}`);
  },
};
