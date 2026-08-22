import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const workoutData = body.workoutData;

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error("API KEY HILANG DI VERCEL!");
      throw new Error("Missing API Key");
    }

    const result = await generateObject({
      model: google('gemini-1.5-flash'), 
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
      Berikan 3 highlights singkat (pakai bahasa Indonesia), coachVerdict (1 paragraf memotivasi), dan saran nutrition.
      
      Data Workout Hari Ini:
      ${JSON.stringify(workoutData)}
      `,
    });

    return Response.json(result.object);

  } catch (error: any) {
    console.error("🔥 AI Report Error Catch:", error.message || error);
    
    // 🟢 DATA FIX: Jangan palsukan skor. Berikan error 500.
    return new Response(JSON.stringify({ 
      error: "Sistem Coach AI sedang sibuk atau API Key bermasalah. Data latihanmu aman, lanjutkan besok!" 
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
} // <-- Kurung kurawal penutup inilah yang tadinya hilang/terhapus!