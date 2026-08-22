// ==========================================
// src/app/api/chat/route.ts
// ==========================================
import { google } from '@ai-sdk/google';
import { streamText } from 'ai';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, workoutData } = await req.json();

    // Jika API Key tidak ada, berikan peringatan langsung
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return new Response("Bro, API Key Gemini lu belum di-set di Vercel!", { status: 500 });
    }

    const systemPrompt = `
      Kamu adalah Coach Titan, pelatih hypertrophy profesional untuk "Go Shredded". 
      Target user: Laki-laki dengan alat terbatas (Dumbbell, pull up bar, bodyweight).
      Gaya bicara: Singkat, keras (tough love), to the point, dan memotivasi. Gunakan bahasa gaul (lu/gw).
      Tugasmu: Evaluasi performa latihan user hari ini dan jawab pertanyaan mereka seputar fitness/form.
      
      DATA LATIHAN HARI INI: 
      ${workoutData ? JSON.stringify(workoutData) : 'User tidak melampirkan data latihan hari ini.'}
      
      Aturan:
      - Jangan panjang lebar (Maksimal 3-4 kalimat per balasan).
      - Jika ada angka target vs actual, analisis itu. (Misal: "Lu gagal di Bench Press, tahan beban minggu depan").
    `;

    // Kita gunakan model flash-latest yang paling cepat
    const result = await streamText({
      model: google('gemini-flash-latest'),
      system: systemPrompt,
      messages,
    });

// @ts-ignore
    return result.toDataStreamResponse ? result.toDataStreamResponse() : result.toTextStreamResponse();
  } catch (error: any) {
    console.error("🔥 CHAT API ERROR:", error);
    return new Response(`Coach Titan lagi offline: ${error.message}`, { status: 500 });
  }
}