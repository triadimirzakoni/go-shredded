declare const require: (m: string) => any;
const assert = require('node:assert/strict');
import {
  buildIcs, defaultTrainingDays, firstOccurrence, googleCalendarUrl, isTrainingDay, mondayOf, nextTrainingDate,
  normalizeTrainingDays, relativeDayLabel, sortDays, todayStatusFrom, weekDone, weekStreak, weekStrip, type DayRecord,
} from '../lib/workout/schedule';

// Selasa 8 Des 2026, 10:00 lokal
const now = new Date(2026, 11, 8, 10, 0);
const MWF = [1, 3, 5];

// ================= Hari latihan =================
assert.deepEqual(defaultTrainingDays(3), [1, 3, 5]);
assert.deepEqual(defaultTrainingDays(2), [1, 4]);
assert.deepEqual(defaultTrainingDays(9), [1, 2, 3, 4, 5, 6], 'dibatasi 6 hari');
assert.deepEqual(normalizeTrainingDays([5, 1, 3, 3], 4), [1, 3, 5], 'unik + urut Senin dulu');
assert.deepEqual(normalizeTrainingDays([0, 6], 3), [6, 0], 'Minggu di akhir');
assert.deepEqual(normalizeTrainingDays(null, 4), [1, 2, 4, 5], 'kosong -> bawaan dari days_per_week');
assert.deepEqual(normalizeTrainingDays([1], 3), [1, 3, 5], '1 hari tidak valid -> bawaan');
assert.deepEqual(normalizeTrainingDays([0, 1, 2, 3, 4, 5, 6], 3), [1, 3, 5], '7 hari tidak valid (harus ada istirahat)');
assert.deepEqual(normalizeTrainingDays(['x', 9, 2, 4], 3), [2, 4], 'nilai aneh dibuang');
assert.deepEqual(sortDays([0, 3, 1]), [1, 3, 0]);

assert.equal(isTrainingDay(MWF, now), false, 'Selasa = istirahat');
assert.equal(isTrainingDay(MWF, new Date(2026, 11, 9)), true, 'Rabu = latihan');
assert.equal(mondayOf(now).getDate(), 7);
assert.equal(mondayOf(new Date(2026, 11, 13)).getDate(), 7, 'Minggu masuk minggu yang dimulai Senin sebelumnya');
assert.equal(nextTrainingDate(MWF, now)!.getDate(), 9);
assert.equal(nextTrainingDate(MWF, new Date(2026, 11, 11))!.getDate(), 14, 'Jumat -> Senin depan');
assert.equal(nextTrainingDate([2], now)!.getDate(), 15, 'hari yang sama minggu depan, bukan hari ini');
assert.equal(relativeDayLabel(new Date(2026, 11, 9), now), 'besok');
assert.equal(relativeDayLabel(new Date(2026, 11, 10), now), 'lusa');
assert.equal(relativeDayLabel(new Date(2026, 11, 11), now), 'Jumat');

// ================= Strip minggu & streak =================
const rec = (localDate: string, finished = true, skipped = false): DayRecord => ({ localDate, finished, skipped });
const strip = weekStrip(MWF, [rec('2026-12-07'), rec('2026-12-09', false, true)], now);
assert.equal(strip.length, 7);
assert.equal(strip[0].short, 'Sen'); assert.equal(strip[6].short, 'Min');
assert.equal(strip[0].done, true); assert.equal(strip[0].isPast, true);
assert.equal(strip[1].isToday, true); assert.equal(strip[1].planned, false);
assert.equal(strip[2].skipped, true); assert.equal(strip[2].done, false);
assert.equal(strip[4].planned, true);

// Minggu ini 1 sesi (belum memenuhi 3) -> tidak memutus streak dari minggu-minggu lalu
const weeks: DayRecord[] = [
  rec('2026-12-07'),
  rec('2026-11-30'), rec('2026-12-02'), rec('2026-12-04'),       // minggu lalu: 3
  rec('2026-11-23'), rec('2026-11-25'), rec('2026-11-28'),       // 2 minggu lalu: 3 (Sabtu pengganti ikut dihitung)
  rec('2026-11-16'), rec('2026-11-18'),                          // 3 minggu lalu: 2 -> putus
  rec('2026-11-09'), rec('2026-11-11'), rec('2026-11-13'),
];
assert.equal(weekDone(weeks, now), 1);
assert.equal(weekStreak(MWF, weeks, now), 2);
const full = [...weeks, rec('2026-12-09'), rec('2026-12-11')];
assert.equal(weekStreak(MWF, full, new Date(2026, 11, 11, 20)), 3, 'minggu ini tercapai -> ikut dihitung');
assert.equal(weekDone([rec('2026-12-08'), rec('2026-12-08')], now), 1, 'dua baris di hari sama = 1 sesi');
assert.equal(weekStreak(MWF, [rec('2026-12-07', false, true)], now), 0);

// ================= Pengingat kalender =================
assert.equal(firstOccurrence(MWF, '18:00', now).getDate(), 9, 'hari ini istirahat -> Rabu');
const wed = new Date(2026, 11, 9, 7, 0);
assert.equal(firstOccurrence(MWF, '18:30', wed).getDate(), 9, 'hari latihan dan jamnya belum lewat -> hari ini');
assert.equal(firstOccurrence(MWF, '06:00', wed).getDate(), 11, 'jam sudah lewat -> hari latihan berikutnya');

const ics = buildIcs({ days: [5, 1, 3], time: '18:30', minutes: 45, now, url: 'https://contoh.test' });
assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
assert.ok(ics.includes('\r\nDTSTART:20261209T183000\r\n'), 'waktu lokal (floating), mulai Rabu');
assert.ok(ics.includes('\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR\r\n'));
assert.ok(ics.includes('\r\nDURATION:PT45M\r\n'));
assert.ok(ics.includes('TRIGGER:-PT15M'));
assert.ok(ics.includes('https://contoh.test'));
assert.ok(/\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/.test(ics), 'DTSTAMP UTC');
assert.ok(!/[^\r]\n/.test(ics), 'semua baris CRLF');

const g = new URL(googleCalendarUrl({ days: MWF, time: '18:00', minutes: 60, now, timeZone: 'Asia/Jakarta' }));
assert.equal(g.hostname, 'calendar.google.com');
assert.equal(g.searchParams.get('dates'), '20261209T180000/20261209T190000');
assert.equal(g.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR');
assert.equal(g.searchParams.get('ctz'), 'Asia/Jakarta');

// status hari ini dari data yang sudah ada (tanpa request tambahan)
assert.equal(todayStatusFrom([], MWF, now), 'rest', 'Selasa bukan hari latihan');
assert.equal(todayStatusFrom([], [2, 4], now), 'due');
assert.equal(todayStatusFrom([rec('2026-12-08', false, true)], [2, 4], now), 'skipped');
assert.equal(todayStatusFrom([rec('2026-12-08', false, true), rec('2026-12-08', false)], [2, 4], now), 'existing', 'dilewati lalu tetap latihan');
assert.equal(todayStatusFrom([rec('2026-12-08', false)], MWF, now), 'existing', 'tetap latihan di hari istirahat');

console.log('schedule.test OK');
