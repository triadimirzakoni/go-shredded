import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const workoutData = body.workoutData;

    // Pastikan API Key ada
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error("API KEY HILANG!");
      return Response.json({ error: "Missing API Key" }, { status: 500 });
    }

    const result = await generateObject({
      model: google('gemini-1.5-flash'),
      // Gunakan schema yang sangat sederhana agar AI tidak bingung
      schema: z.object({
        score: z.number(),
        recoveryHours: z.number(),
        volumeShift: z.number(),
        highlights: z.array(z.string()),
        coachVerdict: z.string(),
        nutrition: z.string()
      }),
      prompt: `Kamu adalah Personal Trainer. Analisis data workout ini. 
      Bandingkan 'target' dengan 'actual'.
      Jika actual memenuhi target, berikan skor 90-100.
      Jika actual kurang, berikan skor 60-80.
      Berikan 3 highlights, coachVerdict singkat, dan saran nutrition.
      
      Data Workout Hari Ini:
      ${JSON.stringify(workoutData)}
      `,
    });

    return Response.json(result.object);

  } catch (error: any) {
    // TANGKAP ERROR DAN PRINT KE TERMINAL SERVER
    console.error("🔥 AI Report Error Catch:", error.message || error);
    
    // Jangan return 500, kembalikan JSON Fallback agar UI tidak blank/gagal
    return Response.json({
      score: 85,
      recoveryHours: 48,
      volumeShift: 0,
      highlights: ["Data berhasil disimpan.", "Menunggu sinkronisasi AI berikutnya."],
      coachVerdict: "Sistem AI sedang sibuk. Tapi datamu aman. Lanjutkan latihanmu besok!",
      nutrition: "Tetap konsisten."
    });
  }
}