// Satu-satunya tempat yang memanggil AI SDK. Bila versi 'ai' berubah API-nya, cukup perbaiki file ini.
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import type { z } from 'zod';

export const MODEL_ID = 'gemini-flash-latest';

interface Msg { role: 'user' | 'assistant'; content: string }
interface Opts<S extends z.ZodTypeAny> { schema: S; system: string; prompt?: string; messages?: Msg[] }

// Tipe SDK 'ai' sering berubah antar mayor; kontrak yang kita pakai didefinisikan di sini, bukan oleh tipe SDK.
type GenerateObjectFn = (o: Record<string, unknown>) => Promise<{ object: unknown }>;
const run = generateObject as unknown as GenerateObjectFn;

export async function generateStructured<S extends z.ZodTypeAny>(opts: Opts<S>): Promise<z.infer<S>> {
  const { object } = await run({
    model: google(MODEL_ID),
    schema: opts.schema,
    system: opts.system,
    ...(opts.messages ? { messages: opts.messages } : { prompt: opts.prompt ?? '' }),
  });
  return object as z.infer<S>;
}
