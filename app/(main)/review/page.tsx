// @ts-nocheck
// ==========================================
// src/app/(main)/review/page.tsx
// ==========================================
'use client';

import { useEffect, useState, Suspense, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, TrendingUp, Timer, Utensils, AlertCircle, ArrowLeft, ArrowRight, Camera, Activity } from 'lucide-react';

interface ReportData {
  score: number;
  recoveryHours: number;
  volumeShift: number;
  highlights: string[];
  coachVerdict: string;
  nutrition: string;
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('id'); // Ambil ID jika dibuka dari History
  const router = useRouter();
  
  // State Report AI
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // State Body Metrics & Photo
  const [bodyWeight, setBodyWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isSavingMetrics, setIsSavingMetrics] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. FETCH ATAU GENERATE REPORT AI
  useEffect(() => {
    async function loadReport() {
      try {
        setIsLoading(true);
        
        // 0. Ambil user login (Wajib demi keamanan)
        const { data: { user }, error: authErr } = await supabase.auth.getUser();
        if (authErr || !user) throw new Error("Anda harus login.");

        // 1. Ambil data sesi dari Supabase
        let query = supabase
          .from('workout_sessions')
          .select(`
            id, 
            routine_name, 
            ai_score, 
            recovery_hours_needed, 
            ai_highlights, 
            ai_feedback, 
            exercise_targets (
              exercises (name), 
              target_weight, 
              target_reps, 
              target_sets, 
              set_records (actual_weight, actual_reps, is_completed)
            )
          `)
          .eq('user_id', user.id); // 🟢 FIX KUNCI KEAMANAN
        
        if (sessionId) {
          query = query.eq('id', sessionId);
        } else {
          // Jika tidak ada ID di URL, ambil sesi terakhir yang baru selesai hari ini
          query = query.eq('is_finished', true).order('date', { ascending: false }).limit(1);
        }

        const { data: sessionData, error: dbError } = await query.single();
        
        if (dbError || !sessionData) {
          setErrorMsg("Data workout tidak ditemukan.");
          return setIsLoading(false);
        }

        // 2. Jika AI Score sudah ada di database, langsung pakai (TIDAK PERLU PANGGIL AI LAGI)
        if (sessionData.ai_score !== null && sessionData.ai_score !== undefined) {
          setReport({
            score: sessionData.ai_score,
            recoveryHours: sessionData.recovery_hours_needed || 48,
            volumeShift: 0, // Fallback jika tidak tersimpan
            highlights: sessionData.ai_highlights || ["Sesi latihan diselesaikan dengan baik."],
            coachVerdict: sessionData.ai_feedback || "Kerja bagus. Lanjutkan progresmu minggu depan.",
            nutrition: "Pastikan konsumsi protein minimal 30g setelah sesi ini."
          });
          return setIsLoading(false);
        }

        // 3. Jika belum ada AI Score, kita panggil API (Route Handler) kita
        const payload = {
          workoutData: sessionData.exercise_targets.map((ex: any) => ({
            name: ex.exercises.name,
            target: `${ex.target_sets} sets x ${ex.target_reps} reps @ ${ex.target_weight}kg`,
            actual: ex.set_records.filter((s:any) => s.is_completed).map((s:any) => `${s.actual_reps} reps @ ${s.actual_weight}kg`)
          }))
        };

        const res = await fetch('/api/report', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(payload) 
        });

        if (res.ok) {
          const aiData = await res.json();
          setReport(aiData);

          // SIMPAN HASIL AI KE DATABASE AGAR PERMANEN
          await supabase.from('workout_sessions').update({
            ai_score: aiData.score,
            recovery_hours_needed: aiData.recoveryHours,
            ai_highlights: aiData.highlights,
            ai_feedback: aiData.coachVerdict
          }).eq('id', sessionData.id);
          
        } else {
          // Tangkap error 500 dari backend
          const errData = await res.json();
          setErrorMsg(errData.error || "Gagal membuat AI Report.");
        }
      } catch (error) {
        console.error("System Error Review:", error);
        setReport({
          score: 0,
          recoveryHours: 24,
          volumeShift: 0,
          highlights: ["Data sedang diamankan."],
          coachVerdict: "Coach AI sedang offline. Tapi data bebanmu sudah tersimpan aman untuk auto-regulation minggu depan.",
          nutrition: "Istirahat yang cukup."
        });
      } finally {
        setIsLoading(false);
      }
    }
    loadReport();
  }, [sessionId]);

  // 2. FUNGSI SIMPAN METRIK & FOTO (Lalu Pindah ke Dashboard)
  const handleSaveProgress = async () => {
    setIsSavingMetrics(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not found");

      let photoUrl = null;

      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('progress_photos')
          .upload(fileName, photoFile);
        
        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('progress_photos').getPublicUrl(fileName);
        photoUrl = data.publicUrl;
      }

      if (bodyWeight || waist || photoUrl) {
        await supabase.from('body_metrics').insert({
          user_id: user.id,
          body_weight: bodyWeight ? parseFloat(bodyWeight) : null,
          waist: waist ? parseFloat(waist) : null,
          photo_url: photoUrl
        });
      }

      router.push(sessionId ? '/history' : '/progress');
    } catch (error) {
      console.error("Gagal simpan metrik:", error);
      alert("Gagal mengupload foto/data.");
      setIsSavingMetrics(false);
    }
  };

  // UI STATE: LOADING
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-white">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-24 w-24 animate-ping rounded-full bg-emerald-500/20"></div>
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-zinc-800 border-t-emerald-500"></div>
        </div>
        <h2 className="mt-8 text-xl font-black uppercase tracking-widest">AI Coach Analyzing</h2>
        <p className="mt-2 text-sm font-semibold text-zinc-500 animate-pulse">Evaluating your performance data...</p>
      </div>
    );
  }

  // UI STATE: ERROR
  if (errorMsg && !report) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-5 text-white text-center">
        <AlertCircle size={48} className="text-red-500 mb-4" />
        <h2 className="text-xl font-black uppercase">{errorMsg || "Tidak ada rapor"}</h2>
        <button onClick={() => router.push('/')} className="mt-6 rounded-2xl bg-white px-6 py-3 font-black text-black">Kembali ke Home</button>
      </div>
    );
  }

  // UI STATE: FULL REPORT
  return (
    <div className="mx-auto max-w-2xl px-5 pt-12 pb-32 text-white">
      
      {/* Title */}
      <div className="text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500">Session Complete</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Coach Report</h1>
      </div>

      {/* Score Card Ring (Animasi) */}
      <div className="mt-8 flex flex-col items-center justify-center rounded-[2rem] border border-zinc-800/80 bg-zinc-900/50 p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-md">
        <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-[6px] border-zinc-800 bg-black shadow-[0_0_40px_rgba(16,185,129,0.15)]">
          <svg className="absolute inset-0 h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="transparent" stroke="currentColor" strokeWidth="8" className="text-emerald-500/20" />
            <circle cx="50" cy="50" r="46" fill="transparent" stroke="currentColor" strokeWidth="8" className="text-emerald-500 transition-all duration-1000 ease-out" strokeDasharray={`${(report?.score || 0) * 2.89} 289`} />
          </svg>
          <div className="text-center">
            <span className="text-4xl font-black text-white">{report?.score || 0}</span>
          </div>
        </div>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Overall Performance</p>
      </div>

      {/* Coach Verdict */}
      <div className="relative mt-8 overflow-hidden rounded-[2rem] border border-emerald-500/20 bg-emerald-500/5 p-6 sm:p-8">
        <div className="absolute -right-4 -top-4 text-emerald-500/10"><AlertCircle size={120} /></div>
        <h3 className="relative flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-emerald-400">
          <AlertCircle size={16} /> Coach's Verdict
        </h3>
        <p className="relative mt-4 text-sm leading-relaxed text-zinc-300">
          {report?.coachVerdict}
        </p>
      </div>

      {/* Highlights List */}
      <div className="mt-8">
        <h3 className="mb-4 text-xs font-black uppercase tracking-[0.25em] text-zinc-500">Key Takeaways</h3>
        <div className="space-y-3">
          {report?.highlights?.map((hl, idx) => (
            <div key={idx} className="flex items-start gap-3 rounded-2xl border border-zinc-800/60 bg-zinc-950/50 p-4">
              <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={18} />
              <p className="text-sm font-semibold leading-relaxed text-zinc-200">{hl}</p>
            </div>
          ))}
        </div>
      </div>

      {/* FORM METRIK & FOTO (Jika BUKAN DARI HISTORY) */}
      {!sessionId && (
        <div className="mt-8 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5">
          <h3 className="mb-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
            <Activity size={14} /> Log Body Metrics
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Bodyweight (kg)</label>
              <input type="number" value={bodyWeight} onChange={e=>setBodyWeight(e.target.value)} placeholder="e.g. 70" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Waist (cm)</label>
              <input type="number" value={waist} onChange={e=>setWaist(e.target.value)} placeholder="e.g. 80" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
            </div>
          </div>
          
          <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={e => setPhotoFile(e.target.files?.[0] || null)} className="hidden" />
          
          <button onClick={() => fileInputRef.current?.click()} className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 font-semibold transition ${photoFile ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400' : 'border-zinc-700 bg-zinc-950/80 text-zinc-200 hover:bg-zinc-800'}`}>
            {photoFile ? <><CheckCircle2 size={18} /> Photo Attached</> : <><Camera size={18} /> Take Progress Photo</>}
          </button>
        </div>
      )}

      {/* Action Button */}
      <div className="fixed bottom-0 left-0 z-50 w-full border-t border-zinc-800 bg-zinc-950/90 p-4 pb-safe backdrop-blur-xl">
        <button 
          onClick={handleSaveProgress} 
          disabled={isSavingMetrics}
          className="mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {isSavingMetrics ? 'SAVING DATA...' : (sessionId ? 'Back To History' : 'Save & View Progress')} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

// Wrapper Suspense diperlukan oleh Next.js untuk membaca Query Params URL
export default function ReviewPageWrapper() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.1),_transparent_50%),_#020617] text-white">
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-zinc-500">Loading...</div>}>
        <ReviewContent />
      </Suspense>
    </main>
  );
}