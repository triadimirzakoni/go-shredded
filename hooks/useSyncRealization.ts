// ==========================================
// src/hooks/useSyncRealization.ts
// ==========================================
import { supabase } from '@/lib/supabase';
import { WorkoutSession } from '@/types';
import { calculateNextSessionTarget } from '@/lib/progression';

const DUMMY_USER_ID = '11111111-1111-1111-1111-111111111111';

export function useSyncRealization() {
  
  const syncAndGenerateNext = async (session: WorkoutSession) => {
    try {
      // 1. UPDATE SESI HARI INI MENJADI FINISHED
      await supabase
        .from('workout_sessions')
        .update({ is_finished: true })
        .eq('id', session.id);

      // 2. SIMPAN REALISASI SET AKTUAL KE DATABASE
      // Loop tiap latihan dan set, lalu update ke DB
      for (const exercise of session.exercises) {
        for (const set of exercise.realizedSets) {
          await supabase
            .from('set_records')
            .update({
              actual_weight: set.actualWeight,
              actual_reps: set.actualReps,
              is_completed: set.isCompleted
            })
            .eq('id', set.id);
        }
      }

      // 3. 🧠 AUTO-REGULATION: BUAT JADWAL SESI BERIKUTNYA
      // Ambil limit maksimal beban kosan user (Mock: 20kg)
      const USER_MAX_DUMBBELL_WEIGHT = 20; 

      // Bikin Sesi Baru (Misal dijadwalkan 3 hari dari sekarang)
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 3);
      
      const nextSessionId = crypto.randomUUID();
      await supabase.from('workout_sessions').insert({
        id: nextSessionId,
        user_id: DUMMY_USER_ID,
        date: nextDate.toISOString(),
        routine_name: session.routineName, // Tetap "Push Day"
        is_finished: false
      });

      // Loop latihan untuk dihitung target barunya
      for (const exercise of session.exercises) {
        // Panggil Algoritma yang kita buat di awal!
        const nextTarget = calculateNextSessionTarget(exercise, USER_MAX_DUMBBELL_WEIGHT);
        
        const nextExerciseTargetId = crypto.randomUUID();
        
        // Simpan target baru yang sudah di-overload
        await supabase.from('exercise_targets').insert({
          id: nextExerciseTargetId,
          session_id: nextSessionId,
          exercise_id: exercise.exerciseId,
          target_weight: nextTarget.targetWeight,
          target_reps: nextTarget.targetReps,
          target_sets: nextTarget.targetSets,
          intensity_tag: nextTarget.intensityTag
        });

        // Bikin slot set kosong sesuai jumlah targetSets yang baru
        const newSetsToInsert = [];
        for (let i = 1; i <= (nextTarget.targetSets || 3); i++) {
          newSetsToInsert.push({
            target_id: nextExerciseTargetId,
            set_number: i,
            actual_weight: nextTarget.targetWeight, // Default isi dengan target
            actual_reps: nextTarget.targetReps      // Default isi dengan target
          });
        }
        await supabase.from('set_records').insert(newSetsToInsert);
      }

      console.log("✅ Sync & Auto-Regulation Success!");

    } catch (error) {
      console.error("❌ Gagal sync:", error);
    }
  };

  return { syncAndGenerateNext };
}