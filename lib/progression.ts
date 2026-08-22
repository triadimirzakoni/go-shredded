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
  
  // Ambil data sesi saat ini. Jika tidak ada targetRepsMin, asumsikan jaraknya 2 reps (misal 10-12)
  const { targetWeight, targetReps, targetSets, intensityTag, realizedSets } = currentData;
  const targetRepsMin = currentData.targetRepsMin || targetReps - 2; 

  const completedSets = realizedSets.filter(s => s.isCompleted);
  if (completedSets.length === 0) return { targetWeight, targetReps, targetSets }; 

  // 1. Analisis Performa & Kelelahan
  const avgReps = completedSets.reduce((sum, set) => sum + set.actualReps, 0) / completedSets.length;
  const avgRir = completedSets.reduce((sum, set) => sum + (set.rir || 0), 0) / completedSets.length;

  // Syarat Overload: Apakah user berhasil menyentuh batas ATAS reps di SEMUA set, dengan sisa tenaga aman?
  const hitCeiling = completedSets.every(set => set.actualReps >= targetReps && (set.rir === undefined || set.rir >= 1));
  
  // Syarat Deload: Apakah rata-rata reps jatuh di bawah batas BAWAH?
  const failedFloor = avgReps < targetRepsMin;

  // ============================================
  // SKENARIO 1: GAGAL / DELOAD (Terlalu Berat)
  // ============================================
  if (failedFloor || (avgRir === 0 && avgReps <= targetRepsMin)) {
    return {
      targetWeight: Math.max(0, targetWeight - Math.ceil(targetWeight * 0.1)), // Turun beban 10%
      targetReps: targetReps, // Reps dikembalikan ke batas atas untuk recovery
      targetSets: targetSets,
      intensityTag: null // Buang intensity technique agar otot istirahat
    };
  }

  // ============================================
  // SKENARIO 2: SUCCESS / PROGRESSIVE OVERLOAD
  // ============================================
  if (hitCeiling) {
    // A. Jika beban DUMBBELL belum mentok kosan -> NAIK BEBAN
    if (targetWeight < userMaxWeightLimit && currentData.equipmentType === 'Dumbbell') {
      return {
        targetWeight: targetWeight + 2, // Naik 2kg (sesuaikan lompatan dumbbell)
        targetReps: targetReps, // Tetap gunakan rentang yang sama
      };
    }
    
    // B. Beban Mentok -> NAIK REPS (Mentok 20)
    if (targetReps < 20) {
      return { targetReps: targetReps + 2 };
    }
    
    // C. Beban Mentok & Reps Mentok -> NAIK SETS (Mentok 5)
    if (targetSets < 5) {
      return { targetSets: targetSets + 1 };
    }
  }

  // ============================================
  // SKENARIO 3: MAINTAIN (Double Progression)
  // ============================================
  // User berhasil mencapai batas bawah (misal target 8-10, dia dapet 9, 8, 8). 
  // Biarkan dia tetap di beban yang sama minggu depan untuk mengejar angka 10, 10, 10.
  return { targetWeight, targetReps, targetSets, intensityTag };
}