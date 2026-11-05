declare const require: any;
declare const console: any;
const assert = require('node:assert/strict');
import { loadLoads } from '../lib/workout/repository';

// Supabase palsu: tabel -> fungsi yang membalas berdasarkan kolom yang diminta.
function fake(handlers: Record<string, (cols: string) => { data: any; error: any }>) {
  return {
    from(table: string) {
      let cols = '';
      const q: any = {
        select(c: string) { cols = c; return q; }, eq() { return q; }, in() { return q; }, maybeSingle: async () => handlers[table](cols),
        then(res: any) { return Promise.resolve(handlers[table](cols)).then(res); },
      };
      return q;
    },
  } as any;
}
(async () => {
  console.warn = () => {};
  // migrasi 003 belum jalan: query lengkap error, query dasar sukses
  const old = fake({
    user_profiles: (c) => c.includes('goal') ? { data: null, error: { message: 'column goal does not exist' } } : { data: { experience_level: 'Beginner', max_dumbbell_weight: 20 }, error: null },
    equipment_inventory: () => ({ data: [{ kind: 'dumbbell', weight_kg: 5, label: null }, { kind: 'dumbbell', weight_kg: '10', label: null }, { kind: 'band', weight_kg: null, label: 'heavy' }, { kind: 'band', weight_kg: null, label: 'Light' }, { kind: 'pullup_bar', weight_kg: null, label: null }], error: null }),
  });
  const p = await loadLoads(old, 'u');
  assert.equal(p.hasProfile, true, 'profil lama tidak boleh dianggap tidak ada');
  assert.equal(p.experience, 'Beginner'); assert.equal(p.goal, 'build_muscle'); assert.equal(p.daysPerWeek, 3);
  assert.deepEqual(p.loads, [5, 10]);
  assert.deepEqual(p.bandLevels, [1, 3], 'band light+heavy -> level 1 dan 3 (case-insensitive), dumbbell tidak tercampur');

  // profil benar-benar tidak ada -> hasProfile false (diarahkan onboarding)
  const none = fake({ user_profiles: () => ({ data: null, error: null }), equipment_inventory: () => ({ data: [], error: null }) });
  const q = await loadLoads(none, 'u');
  assert.equal(q.hasProfile, false); assert.equal(q.hasInventory, false); assert.deepEqual(q.bandLevels, []);
  assert.ok(q.loads.length > 0, 'fallback beban default saat inventory kosong');

  // profil baru lengkap
  const full = fake({
    user_profiles: () => ({ data: { experience_level: 'Advanced', max_dumbbell_weight: 30, goal: 'strength', priority_muscle: 'legs', days_per_week: 4, session_minutes: 45 }, error: null }),
    equipment_inventory: () => ({ data: [], error: null }),
  });
  const f = await loadLoads(full, 'u');
  assert.deepEqual([f.goal, f.priority, f.daysPerWeek, f.sessionMinutes], ['strength', 'legs', 4, 45]);
  console.log('✅ tes fallback profil lolos');
})();
