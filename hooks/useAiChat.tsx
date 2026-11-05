import { useCallback, useRef, useState } from 'react';
import { generateId } from '@/lib/id';
import { authFetch } from '@/lib/authFetch';
import type { Proposal } from '@/lib/workout/substitutions';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposal?: Proposal | null;
  proposalStatus?: 'pending' | 'applied' | 'dismissed';
}

interface Options { api?: string; workoutData?: unknown }

export function useCoachChat({ api = '/api/chat', workoutData }: Options = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const history = useRef<ChatMessage[]>([]);

  const push = useCallback((m: Omit<ChatMessage, 'id'>) => {
    const entry: ChatMessage = { id: generateId(), ...m };
    history.current = [...history.current, entry];
    setMessages(history.current);
    return entry;
  }, []);

  const send = useCallback(async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;
    push({ role: 'user', content });
    setIsLoading(true);
    try {
      const res = await authFetch(api, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.current.map((m) => ({ role: m.role, content: m.content })), workoutData }),
      });
      if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
      const data = (await res.json()) as { reply: string; proposal: Proposal | null };
      push({ role: 'assistant', content: data.reply, proposal: data.proposal, proposalStatus: data.proposal ? 'pending' : undefined });
    } catch (err) {
      push({ role: 'assistant', content: `Coach lagi bermasalah: ${err instanceof Error ? err.message : String(err)}` });
    } finally {
      setIsLoading(false);
    }
  }, [api, workoutData, isLoading, push]);

  const setProposalStatus = useCallback((id: string, status: 'applied' | 'dismissed') => {
    history.current = history.current.map((m) => (m.id === id ? { ...m, proposalStatus: status } : m));
    setMessages(history.current);
  }, []);

  const say = useCallback((content: string) => { push({ role: 'assistant', content }); }, [push]);

  return { messages, isLoading, send, setProposalStatus, say };
}

export default useCoachChat;
