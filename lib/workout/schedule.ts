// Jadwal mingguan: hari latihan pilihan user, strip minggu ini, streak, dan pengingat kalender.
// Angka hari sama dengan Date.getDay(): 0 = Minggu ... 6 = Sabtu. Semua fungsi murni (ada tes).
import { localDateString } from './date';

export interface Weekday { day: number; short: string; long: string; ics: string }

/** Urutan tampilan: Senin dulu. */
export const WEEKDAYS: Weekday[] = [
  { day: 1, short: 'Sen', long: 'Senin', ics: 'MO' },
  { day: 2, short: 'Sel', long: 'Selasa', ics: 'TU' },
  { day: 3, short: 'Rab', long: 'Rabu', ics: 'WE' },
  { day: 4, short: 'Kam', long: 'Kamis', ics: 'TH' },
  { day: 5, short: 'Jum', long: 'Jumat', ics: 'FR' },
  { day: 6, short: 'Sab', long: 'Sabtu', ics: 'SA' },
  { day: 0, short: 'Min', long: 'Minggu', ics: 'SU' },
];
const ORDER = WEEKDAYS.map((w) => w.day);
const byDay = (d: number) => WEEKDAYS.find((w) => w.day === d)!;

export const MIN_DAYS = 2;
export const MAX_DAYS = 6; // sama dengan check days_per_week di 003

const DEFAULTS: Record<number, number[]> = {
  2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6],
};

/** Hari bawaan untuk user lama yang baru punya days_per_week. */
export function defaultTrainingDays(daysPerWeek: number): number[] {
  const n = Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(daysPerWeek || 3)));
  return [...DEFAULTS[n]];
}

/** Bersihkan nilai dari DB; jatuh ke bawaan bila kosong/tidak valid. */
export function normalizeTrainingDays(raw: unknown, daysPerWeek: number): number[] {
  const list = Array.isArray(raw) ? raw.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [];
  const uniq = sortDays([...new Set(list)]);
  return uniq.length >= MIN_DAYS && uniq.length <= MAX_DAYS ? uniq : defaultTrainingDays(daysPerWeek);
}

export const sortDays = (days: number[]) => [...days].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
export const isTrainingDay = (days: number[], date: Date) => days.includes(date.getDay());
export const dayName = (d: number) => byDay(d).long;
export const daysLabel = (days: number[]) => sortDays(days).map((d) => byDay(d).short).join(', ');

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Senin (00:00 lokal) dari minggu tanggal ini. */
export function mondayOf(date: Date): Date {
  const d = startOfDay(date);
  return addDays(d, -((d.getDay() + 6) % 7));
}

/** Hari latihan berikutnya SESUDAH tanggal ini (besok s.d. 7 hari lagi). */
export function nextTrainingDate(days: number[], from: Date): Date | null {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(from, i);
    if (days.includes(d.getDay())) return d;
  }
  return null;
}

/** "besok", "lusa", atau nama hari. */
export function relativeDayLabel(target: Date, now: Date): string {
  const diff = Math.round((startOfDay(target).getTime() - startOfDay(now).getTime()) / 864e5);
  if (diff === 0) return 'hari ini';
  if (diff === 1) return 'besok';
  if (diff === 2) return 'lusa';
  return dayName(target.getDay());
}

export interface DayRecord { localDate: string; finished: boolean; skipped: boolean }

export interface DayCell {
  date: string; day: number; short: string;
  planned: boolean; done: boolean; skipped: boolean; isToday: boolean; isPast: boolean;
}

/** 7 sel Senin–Minggu untuk minggu berjalan. */
export function weekStrip(days: number[], records: DayRecord[], now: Date): DayCell[] {
  const mon = mondayOf(now);
  const today = localDateString(now);
  return WEEKDAYS.map((_, i) => {
    const d = addDays(mon, i);
    const date = localDateString(d);
    const recs = records.filter((r) => r.localDate === date);
    return {
      date, day: d.getDay(), short: byDay(d.getDay()).short,
      planned: days.includes(d.getDay()),
      done: recs.some((r) => r.finished),
      skipped: recs.length > 0 && recs.every((r) => r.skipped),
      isToday: date === today,
      isPast: date < today,
    };
  });
}

export type TodayStatus = 'existing' | 'skipped' | 'rest' | 'due';

/** Hari ini: sudah ada sesi, sudah dilewati, hari istirahat, atau waktunya latihan (tanpa request tambahan). */
export function todayStatusFrom(records: DayRecord[], days: number[], now: Date): TodayStatus {
  const today = records.filter((r) => r.localDate === localDateString(now));
  if (today.some((r) => !r.skipped)) return 'existing';
  if (today.length) return 'skipped';
  return isTrainingDay(days, now) ? 'due' : 'rest';
}

/** Jumlah sesi selesai minggu ini (satu per hari). */
export function weekDone(records: DayRecord[], now: Date): number {
  const from = localDateString(mondayOf(now));
  const to = localDateString(addDays(mondayOf(now), 6));
  return new Set(records.filter((r) => r.finished && r.localDate >= from && r.localDate <= to).map((r) => r.localDate)).size;
}

/**
 * Minggu beruntun yang targetnya tercapai (sesi selesai >= jumlah hari latihan).
 * Minggu berjalan ikut dihitung hanya bila targetnya sudah tercapai; kalau belum, tidak memutus streak.
 */
export function weekStreak(days: number[], records: DayRecord[], now: Date): number {
  const target = Math.max(1, days.length);
  let streak = weekDone(records, now) >= target ? 1 : 0;
  for (let w = 1; w <= 104; w++) {
    if (weekDone(records, addDays(now, -7 * w)) >= target) streak++;
    else break;
  }
  return streak;
}

// ================= Pengingat kalender =================

export interface ReminderOptions { days: number[]; time: string; minutes: number; now: Date; url?: string }

const pad = (n: number) => String(n).padStart(2, '0');
const floating = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function parseTime(time: string): { h: number; m: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  const h = m ? Math.min(23, Number(m[1])) : 18;
  const min = m ? Math.min(59, Number(m[2])) : 0;
  return { h, m: min };
}

/** Kejadian pertama: hari ini bila hari latihan dan jamnya belum lewat, kalau tidak hari latihan berikutnya. */
export function firstOccurrence(days: number[], time: string, now: Date): Date {
  const { h, m } = parseTime(time);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  if (days.includes(now.getDay()) && today > now) return today;
  const next = nextTrainingDate(days, now) ?? addDays(now, 1);
  return new Date(next.getFullYear(), next.getMonth(), next.getDate(), h, m);
}

const rrule = (days: number[]) => `FREQ=WEEKLY;BYDAY=${sortDays(days).map((d) => byDay(d).ics).join(',')}`;
const TITLE = 'Latihan Go Shredded';
const details = (url?: string) => `Buka Go Shredded dan tekan Start Workout.${url ? ` ${url}` : ''}`;
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** File .ics berulang mingguan dengan alarm 15 menit sebelumnya. Waktu "floating" = jam lokal HP. */
export function buildIcs(o: ReminderOptions): string {
  const start = firstOccurrence(o.days, o.time, o.now);
  const minutes = Math.max(15, Math.round(o.minutes || 60));
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Go Shredded//Jadwal Latihan//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:go-shredded-${sortDays(o.days).join('')}-${utcStamp(o.now)}@go-shredded`,
    `DTSTAMP:${utcStamp(o.now)}`,
    `DTSTART:${floating(start)}`,
    `DURATION:PT${minutes}M`,
    `RRULE:${rrule(o.days)}`,
    `SUMMARY:${icsText(TITLE)}`,
    `DESCRIPTION:${icsText(details(o.url))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Waktunya latihan', 'TRIGGER:-PT15M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

/** Link "tambah acara" Google Calendar dengan pengulangan mingguan. */
export function googleCalendarUrl(o: ReminderOptions & { timeZone?: string }): string {
  const start = firstOccurrence(o.days, o.time, o.now);
  const end = new Date(start.getTime() + Math.max(15, Math.round(o.minutes || 60)) * 6e4);
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: TITLE, details: details(o.url),
    dates: `${floating(start)}/${floating(end)}`, recur: `RRULE:${rrule(o.days)}`,
  });
  if (o.timeZone) q.set('ctz', o.timeZone);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
