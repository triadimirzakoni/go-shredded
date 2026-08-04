// ==========================================
// src/app/api/chat/route.ts
// ==========================================

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, workoutData } = await req.json();

  const workoutSummary = workoutData
    ? JSON.stringify(workoutData)
    : 'User sedang bertanya lanjutan.';

  const fallbackText = `Coach: fokus dulu pada konsistensi. Hari ini kamu sudah mengerjakan ${workoutSummary}. Jaga form, tambah beban sedikit saja saat rasa aman, dan jangan skip recovery.`;

  return new Response(fallbackText, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}