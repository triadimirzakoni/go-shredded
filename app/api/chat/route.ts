// ==========================================
// src/app/api/chat/route.ts (UPDATE: GEMINI VERSION)
// ==========================================
import { google } from '@ai-sdk/google';
import { streamText } from 'ai';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, workoutData } = await req.json();

  const systemPrompt = `
    Kamu adalah pelatih hypertrophy profesional untuk "Go Shredded". 
    Target user: Anak kos dengan alat terbatas (Dumbbell maksimal, pull up bar, bodyweight).
    Gaya bicara: Singkat, to the point, sedikit keras (tough love) tapi memotivasi. 
    Gunakan bahasa gaul Indonesia (lu/gw).
    
    Data Workout Hari ini: 
    ${workoutData ? JSON.stringify(workoutData) : 'User sedang bertanya lanjutan.'}

    Tugas:
    Berikan evaluasi instan (max 3 kalimat) tentang performa mereka hari ini.
  `;

  const result = await streamText({
    // Menggunakan gemini-1.5-flash karena sangat cepat dan murah
    model: google('gemini-3.5-flash'), 
    system: systemPrompt,
    messages,
  });

  return result.toDataStreamResponse();
}