// ==========================================
// src/app/(main)/review/page.tsx
// ==========================================
'use client';

import { useEffect, useState, Suspense, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { authFetch } from '@/lib/authFetch';
import { toStoredPhoto } from '@/lib/photos';
import { SESSION_SELECT, formatSupabaseSession } from '@/lib/workout/mappers';
import { fetchFinished, loadLoads } from '@/lib/workout/repository';
import { buildReportInput, fallbackNarrative } from '@/lib/workout/report';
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
  const [breakdown, setBreakdown] = useState<Record<string, number> | null>(null);
  
  // State Body Metrics & Photo
  const [bodyWeight, setBodyWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isSavingMetrics, setIsSavingMetrics] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Check-in badan cukup seminggu sekali: bila sudah ada dalam 7 hari terakhir, form dilipat.
  const [lastMetricDays, setLastMetricDays] = useState<number | null>(null);
  const [metricsOpen, setMetricsOpen] = useState(false);

  // 1. LOAD RAPOR: skor dihitung engine (deterministik), AI hanya menarasikan.
  useEffect(() => {
    async function loadReport() {
      try {
        setIsLoading(true);
        const { data: { user }, error: authErr } = await supabase.auth.getUser();
        if (authErr || !user) throw new Error("Anda harus login.");

        // Dipaksa 'any': tipe select bertingkat dari supabase-js tidak dapat diandalkan; data dipetakan oleh formatSupabaseSession.
        let query: any = supabase.from('workout_sessions').select(SESSION_SELECT).eq('user_id', user.id);
        query = sessionId
          ? query.eq('id', sessionId)
          : query.eq('is_finished', true).order('date', { ascending: false }).limit(1);
        const { data: row, error: dbError } = (await query.maybeSingle()) as { data: any | null; error: any };
        if (dbError || !row) { setErrorMsg("Data workout tidak ditemukan."); return; }
        const session = formatSupabaseSession(row);

        if (!sessionId) {
          const { data: last } = await supabase.from('body_metrics').select('date').eq('user_id', user.id)
            .order('date', { ascending: false }).limit(1).maybeSingle();
          const t = last?.date ? Date.parse(last.date) : NaN;
          const days = Number.isFinite(t) ? Math.floor((Date.now() - t) / 864e5) : null;
          setLastMetricDays(days);
          setMetricsOpen(days === null || days >= 7);
        }

        const [{ loads, bandLevels }, finished] = await Promise.all([loadLoads(supabase, user.id), fetchFinished(supabase, user.id)]);
        const input = buildReportInput(session, finished.some((f) => f.id === session.id) ? finished : [session, ...finished], loads, bandLevels);
        setBreakdown(input.grade.breakdown);

        // Rapor sudah tersimpan -> pakai (tidak panggil AI lagi)
        if (session.aiScore !== undefined && session.aiFeedback) {
          setReport({
            score: session.aiScore, recoveryHours: session.recoveryHoursNeeded ?? input.grade.recoveryHours, volumeShift: 0,
            highlights: session.aiHighlights ?? [], coachVerdict: session.aiFeedback, nutrition: fallbackNarrative(input).nutrition,
          });
          return;
        }

        let narrative = fallbackNarrative(input);
        try {
          const res = await authFetch('/api/report', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionType: input.sessionType, grade: input.grade, exercises: input.exercises }),
          });
          if (res.ok) narrative = await res.json();
        } catch { /* pakai narasi offline */ }

        setReport({ score: input.grade.score, recoveryHours: input.grade.recoveryHours, volumeShift: 0, ...narrative });
        await supabase.from('workout_sessions').update({
          ai_score: input.grade.score, recovery_hours_needed: input.grade.recoveryHours,
          ai_highlights: narrative.highlights, ai_feedback: narrative.coachVerdict,
        }).eq('id', session.id);
      } catch (error: any) {
        console.error("System Error Review:", error);
        setErrorMsg(error?.message || "Gagal memuat rapor.");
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

        photoUrl = toStoredPhoto(fileName); // bucket privat: simpan path, bukan URL publik
      }

      if (bodyWeight || waist || chest || arm || photoUrl) {
        await supabase.from('body_metrics').insert({
          user_id: user.id,
          body_weight: bodyWeight ? parseFloat(bodyWeight) : null,
          waist: waist ? parseFloat(waist) : null,
          chest: chest ? parseFloat(chest) : null,
          arm: arm ? parseFloat(arm) : null,
          photo_url: photoUrl
        });
      }

      const logged = Boolean(bodyWeight || waist || chest || arm || photoUrl);
      router.push(sessionId ? '/history' : logged ? '/progress' : '/');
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
            <span data-testid="report-score" className="text-4xl font-black text-white">{report?.score || 0}</span>
          </div>
        </div>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Overall Performance</p>
      </div>

      {/* Rincian skor (deterministik) */}
      {breakdown && (
        <div className="mt-6 grid grid-cols-5 gap-2 text-center">
          {[['Adherence', 'adherence'], ['Performa', 'performance'], ['Stimulus', 'stimulus'], ['Fatigue', 'fatigue'], ['Progres', 'progression']].map(([label, k]) => (
            <div key={k} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3">
              <p className="text-lg font-black text-white">{breakdown[k]}</p>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-zinc-500">{label}</p>
            </div>
          ))}
        </div>
      )}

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
      {!sessionId && !metricsOpen && (
        <button data-testid="metrics-toggle" onClick={() => setMetricsOpen(true)}
          className="mt-8 flex w-full items-center justify-between rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 px-5 py-4 text-left text-xs font-bold text-zinc-400 hover:bg-zinc-900">
          <span className="flex items-center gap-2"><Activity size={14} className="text-emerald-400" /> Check-in badan sudah {lastMetricDays === 0 ? 'hari ini' : `${lastMetricDays} hari lalu`}</span>
          <span className="text-zinc-600">Isi lagi?</span>
        </button>
      )}
      {!sessionId && metricsOpen && (
        <div className="mt-8 rounded-[1.5rem] border border-zinc-800 bg-zinc-900/40 p-5">
          <h3 className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
            <Activity size={14} /> Check-in mingguan
          </h3>
          <p className="mb-4 mt-2 text-xs text-zinc-500">Seminggu sekali cukup, semua boleh dikosongkan. Ukur pagi hari sebelum makan biar sebanding.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Bodyweight (kg)</label>
              <input type="number" value={bodyWeight} onChange={e=>setBodyWeight(e.target.value)} placeholder="e.g. 70" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Waist (cm)</label>
              <input type="number" value={waist} onChange={e=>setWaist(e.target.value)} placeholder="e.g. 80" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Chest (cm)</label>
              <input type="number" value={chest} onChange={e=>setChest(e.target.value)} placeholder="e.g. 95" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">Arm (cm)</label>
              <input type="number" value={arm} onChange={e=>setArm(e.target.value)} placeholder="e.g. 33" className="mt-2 w-full rounded-2xl border border-zinc-700 bg-zinc-950/80 p-3 text-white outline-none transition focus:border-emerald-500" />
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
          data-testid="review-save"
          onClick={handleSaveProgress} 
          disabled={isSavingMetrics}
          className="mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-white py-4 text-sm font-black uppercase tracking-widest text-black transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {isSavingMetrics ? 'SAVING DATA...' : sessionId ? 'Back To History' : (bodyWeight || waist || chest || arm || photoFile) ? 'Save & View Progress' : 'Selesai'} <ArrowRight size={18} />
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