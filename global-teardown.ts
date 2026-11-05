import * as fs from 'node:fs';
import { USER_FILE, admin, readUser } from './env';

/** Hapus data user uji (urutan menghormati FK), lalu user-nya. Best-effort: gagal tidak menggagalkan tes. */
export default async function globalTeardown() {
  if (!fs.existsSync(USER_FILE)) return;
  const { id } = readUser();
  const del = async (q: string) => {
    const r = await admin(q, { method: 'DELETE' });
    if (!r.ok) console.warn(`[teardown] ${q} -> ${r.status}`);
  };
  try {
    const sessions = (await (await admin(`/rest/v1/workout_sessions?select=id&user_id=eq.${id}`)).json()) as { id: string }[];
    if (Array.isArray(sessions) && sessions.length) {
      const sids = sessions.map((s) => s.id).join(',');
      const targets = (await (await admin(`/rest/v1/exercise_targets?select=id&session_id=in.(${sids})`)).json()) as { id: string }[];
      if (Array.isArray(targets) && targets.length) await del(`/rest/v1/set_records?target_id=in.(${targets.map((t) => t.id).join(',')})`);
      await del(`/rest/v1/exercise_targets?session_id=in.(${sids})`);
    }
    for (const t of ['readiness_checks', 'workout_sessions', 'body_metrics', 'injury_flags', 'mesocycles', 'equipment_inventory']) await del(`/rest/v1/${t}?user_id=eq.${id}`);
    await del(`/rest/v1/user_profiles?id=eq.${id}`);
    await del(`/auth/v1/admin/users/${id}`);
  } catch (e) {
    console.warn('[teardown] gagal membersihkan user uji:', e);
  }
}
