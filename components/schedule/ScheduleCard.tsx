'use client';
import { useEffect, useState } from 'react';
import { BellRing, CalendarPlus, Download, Smartphone } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { currentUser } from '@/lib/workout/clientData';
import { saveSchedulePrefs } from '@/lib/workout/repository';
import type { SplitStyle } from '@/lib/workout/templates';
import { MAX_DAYS, MIN_DAYS, buildIcs, daysLabel, googleCalendarUrl } from '@/lib/workout/schedule';
import DayPicker from './DayPicker';
import SplitStylePicker from './SplitStylePicker';

interface Props { days: number[]; splitStyle: SplitStyle; sessionMinutes: number; onSaved?: () => void }

const TIME_KEY = 'gs-reminder-time';
type InstallEvent = Event & { prompt: () => Promise<void> };

/** Atur hari latihan, pasang pengingat di kalender HP, dan pasang app di layar utama. */
export default function ScheduleCard({ days, splitStyle, sessionMinutes, onSaved }: Props) {
  const [draft, setDraft] = useState<number[]>(days);
  const [style, setStyle] = useState<SplitStyle>(splitStyle);
  const [time, setTime] = useState('18:00');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => { setDraft(days); }, [days]);
  useEffect(() => { setStyle(splitStyle); }, [splitStyle]);
  useEffect(() => {
    const saved = localStorage.getItem(TIME_KEY);
    if (saved) setTime(saved);
    setStandalone(window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true);
    const onPrompt = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const daysChanged = draft.join() !== days.join();
  const changed = daysChanged || style !== splitStyle;
  const valid = draft.length >= MIN_DAYS && draft.length <= MAX_DAYS;

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const user = await currentUser();
      if (!user) throw new Error('Silakan login dulu.');
      await saveSchedulePrefs(supabase, user.id, { days: draft, splitStyle: style });
      setMsg(daysChanged
        ? 'Jadwal disimpan. Kalau sudah pasang pengingat, hapus acara lama di kalender lalu tambahkan lagi.'
        : 'Disimpan. Berlaku mulai sesi berikutnya yang belum dibuat.');
      onSaved?.();
    } catch (e: any) {
      setMsg(/training_days|split_style/.test(e?.message ?? '') ? 'Jalankan supabase/005_schedule.sql dulu di Supabase.' : 'Gagal menyimpan jadwal.');
    } finally { setSaving(false); }
  };

  const setTimeSaved = (t: string) => { setTime(t); localStorage.setItem(TIME_KEY, t); };
  const opts = () => ({ days, time, minutes: sessionMinutes, now: new Date(), url: window.location.origin });

  const downloadIcs = () => {
    const blob = new Blob([buildIcs(opts())], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'jadwal-go-shredded.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const openGoogle = () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    window.open(googleCalendarUrl({ ...opts(), timeZone: tz }), '_blank', 'noopener');
  };

  const btn = 'flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-950/80 px-3 py-3 text-xs font-black text-zinc-200 transition-all active:scale-95 hover:bg-zinc-800 disabled:opacity-50';

  return (
    <div data-testid="schedule-card" className="space-y-5">
      <div className="space-y-3">
        <p className="text-xs text-zinc-400">Hari latihan ({draft.length} hari): app menyiapkan sesi hanya di hari ini. Hari lain = istirahat.</p>
        <DayPicker value={draft} onChange={setDraft} />
        <p className="pt-1 text-xs text-zinc-400">Gaya program</p>
        <SplitStylePicker value={style} onChange={setStyle} days={valid ? draft.length : 0} />
        {!valid && <p className="text-[11px] font-bold text-amber-400">Pilih {MIN_DAYS}–{MAX_DAYS} hari.</p>}
        {changed && (
          <button data-testid="schedule-save" onClick={save} disabled={!valid || saving}
            className="w-full rounded-2xl bg-white py-3 text-xs font-black uppercase tracking-widest text-black transition-all active:scale-95 disabled:opacity-50">
            {saving ? 'Menyimpan...' : 'Simpan jadwal'}
          </button>
        )}
        {msg && <p className="text-xs text-zinc-300">{msg}</p>}
      </div>

      <div className="space-y-3 border-t border-zinc-800 pt-4">
        <p className="flex items-center gap-2 text-xs font-bold text-zinc-300"><BellRing size={14} className="text-emerald-400" /> Pengingat di kalender HP</p>
        <p className="text-xs text-zinc-500">Acara berulang tiap {daysLabel(days)}, alarm 15 menit sebelumnya.</p>
        <label className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950/80 px-4 py-2 text-xs font-bold text-zinc-400">
          Jam latihan
          <input type="time" value={time} onChange={(e) => setTimeSaved(e.target.value)} className="bg-transparent text-base font-black text-white outline-none" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={openGoogle} disabled={daysChanged} className={btn}><CalendarPlus size={16} /> Google Calendar</button>
          <button onClick={downloadIcs} disabled={daysChanged} className={btn}><Download size={16} /> File .ics</button>
        </div>
        <p className="text-[11px] text-zinc-600">{daysChanged ? 'Simpan jadwal dulu.' : 'File .ics untuk iPhone, Samsung Calendar, atau Outlook.'}</p>
      </div>

      {!standalone && (
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <p className="flex items-center gap-2 text-xs font-bold text-zinc-300"><Smartphone size={14} className="text-emerald-400" /> Pasang di layar utama</p>
          {install
            ? <button onClick={async () => { await install.prompt(); setInstall(null); }} className={`${btn} w-full`}>Pasang aplikasi</button>
            : <p className="text-xs text-zinc-500">Chrome: menu ⋮ → <b>Tambahkan ke layar utama</b>. iPhone (Safari): Bagikan → <b>Tambah ke Layar Utama</b>. Jadi sekali tap langsung buka, tanpa ketik alamat.</p>}
        </div>
      )}
    </div>
  );
}
