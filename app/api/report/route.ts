import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { workoutData } = await req.json();

    const result = await generateObject({
      model: google('gemini-1.5-flash'),
      schema: z.object({
        score: z.number().describe('Skor performa 0-100. Berikan nilai tinggi (85-100) jika actual >= target. Jika ada yang gagal/kurang, kurangi nilainya.'),
        recoveryHours: z.number().describe('Estimasi jam istirahat yang direkomendasikan berdasarkan volume (misal: 24, 48, atau 72)'),
        volumeShift: z.number().describe('Estimasi persentase kenaikan/penurunan volume dibanding target (misal: 5 untuk naik 5%, -2 untuk turun 2%)'),
        highlights: z.array(z.string()).describe('Berikan tepat 3 poin singkat highlight performa hari ini (contoh: "Target Floor Press tercapai sempurna", "Fatigue terjadi di repetisi akhir")'),
        coachVerdict: z.string().describe('Satu paragraf singkat (maks 3 kalimat) feedback dari Coach dengan nada tegas namun memotivasi, gunakan bahasa gaul gym sesekali.'),
        nutrition: z.string().describe('Satu kalimat saran nutrisi spesifik pasca latihan ini (contoh: "Konsumsi minimal 40g protein dalam 2 jam ke depan.")')
      }),
      prompt: `Kamu adalah Personal Trainer elit yang kejam tapi peduli. Analisis data workout dari klienmu hari ini. 
      Tugasmu: Bandingkan secara spesifik 'target' dengan 'actual'. 
      Jika actual memenuhi atau melebihi target, itu artinya sukses. Jika actual lebih kecil dari target, berarti user mengalami fatigue/kegagalan.
      
      Data Workout Hari Ini:
      ${JSON.stringify(workoutData)}
      `,
    });

    return Response.json(result.object);
  } catch (error) {
    console.error("AI Report Error:", error);
    return Response.json({ error: "Gagal memproses AI" }, { status: 500 });
  }
}