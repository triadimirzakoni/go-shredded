// ==========================================
// src/lib/progression.ts
// ==========================================
import { ExerciseTarget } from "@/types";

// Konstan batasan hypertrophy
const REP_CEILING = 20;
const SET_CEILING = 5;

// Urutan peningkatan intensitas (Jika beban, reps, dan set sudah mentok)
const INTENSITY_TAGS_PROGRESSION = [
  null,
  "Slow Eccentric (3-sec down)",
  "1-Second Pause at Bottom",
  "Drop-set on Last Set"
];

/**
 * Menganalisis set aktual vs target, lalu merancang target untuk sesi berikutnya.
 */
export function calculateNextSessionTarget(
  currentData: ExerciseTarget,
  userMaxWeightLimit: number
): Partial<ExerciseTarget> {
  
  const { targetWeight, targetReps, targetSets, intensityTag, realizedSets } = currentData;

  // 1. Hitung performa aktual (ambil rata-rata reps yang berhasil diselesaikan)
  const completedSets = realizedSets.filter(s => s.isCompleted);
  
  // Jika user bolong/skip latihan ini
  if (completedSets.length === 0) {
    return { targetWeight, targetReps, targetSets, intensityTag }; // Maintain
  }

  const avgReps = completedSets.reduce((sum, set) => sum + set.actualReps, 0) / completedSets.length;
  const isTargetAchieved = avgReps >= targetReps && completedSets.length >= targetSets;

  // 2. SKENARIO GAGAL SIGNIFIKAN (Deload)
  // Jika rata-rata reps kurang dari target dikurangi 2 (misal target 12, tapi rata2 cuma dapet 9)
  if (avgReps <= targetReps - 2) {
    return {
      targetWeight: Math.max(0, targetWeight - (targetWeight * 0.1)), // Turunkan beban 10%
      targetReps: targetReps,
      targetSets: targetSets,
      intensityTag: null // Reset intensitas jika kewalahan
    };
  }

  // 3. SKENARIO BERHASIL MENCAPAI TARGET (Progressive Overload)
  if (isTargetAchieved) {
    
    // A. Coba naikkan beban (Jika belum mentok alat kosan)
    if (targetWeight < userMaxWeightLimit && currentData.equipmentType === 'Dumbbell') {
      return {
        targetWeight: targetWeight + 1, // Naik 1kg (Sesuaikan increment alat)
        targetReps: Math.max(8, targetReps - 2), // Kembalikan reps ke rentang bawah (8 reps)
        targetSets: targetSets,
        intensityTag: intensityTag
      };
    }

    // B. Beban Mentok -> Naikkan Reps (Sampai 20 Reps)
    if (targetReps < REP_CEILING) {
      return {
        targetWeight: targetWeight, // Beban tetap
        targetReps: targetReps + 1, // Tambah 1 rep per set
        targetSets: targetSets,
        intensityTag: intensityTag
      };
    }

    // C. Reps Mentok -> Naikkan Sets (Sampai 5 Sets)
    if (targetSets < SET_CEILING) {
      return {
        targetWeight: targetWeight,
        targetReps: targetReps,
        targetSets: targetSets + 1, // Tambah 1 set
        intensityTag: intensityTag
      };
    }

    // D. Sets Mentok -> Naikkan Intensity (Tempo, Pause, Drop-set)
    const currentTagIndex = INTENSITY_TAGS_PROGRESSION.indexOf(intensityTag);
    if (currentTagIndex < INTENSITY_TAGS_PROGRESSION.length - 1) {
      return {
        targetWeight: targetWeight,
        targetReps: targetReps,
        targetSets: targetSets,
        intensityTag: INTENSITY_TAGS_PROGRESSION[currentTagIndex + 1]
      };
    }

    // Jika SEMUA sudah mentok (Beast Mode / Perlu beli alat baru)
    return { targetWeight, targetReps, targetSets, intensityTag };
  }

  // 4. SKENARIO PAS-PASAN (Maintain)
  // Berhasil, tapi tidak full, atau pas banget di angka target (Belum siap overload)
  return { targetWeight, targetReps, targetSets, intensityTag };
}