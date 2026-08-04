import { useState } from 'react';
import { generateId } from '@/lib/id';

interface UseAiChatOptions {
  api?: string;
  body?: any;
}

export function useChat({ api = '/api/chat', body = {} }: UseAiChatOptions = {}) {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function append(msg: any) {
    const entry = { id: generateId(), ...msg };
    setMessages((s) => [...s, entry]);
  }

  function handleInputChange(e: any) {
    setInput(e.target.value);
  }

  async function handleSubmit(e?: any) {
    if (e && e.preventDefault) e.preventDefault();
    if (!input) return;
    append({ role: 'user', content: input });
    setIsLoading(true);
    try {
      const payload = { messages: [...messages, { role: 'user', content: input }], workoutData: body.workoutData };
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      append({ role: 'assistant', content: text });
      setInput('');
    } catch (err: any) {
      append({ role: 'assistant', content: `Error: ${String(err)}` });
    } finally {
      setIsLoading(false);
    }
  }

  return { messages, input, handleInputChange, handleSubmit, append, isLoading };
}

export default useChat;
