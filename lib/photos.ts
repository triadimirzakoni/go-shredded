import { supabase } from '@/lib/supabase';

const PREFIX = 'storage:';
export const toStoredPhoto = (path: string) => `${PREFIX}${path}`;

/** Foto progres bersifat privat: simpan path, tampilkan lewat signed URL (berlaku 1 jam). */
export async function resolvePhotoUrls(values: (string | null)[]): Promise<(string | null)[]> {
  const paths = values.filter((v): v is string => !!v && v.startsWith(PREFIX)).map((v) => v.slice(PREFIX.length));
  const signed: Record<string, string> = {};
  if (paths.length) {
    const { data } = await supabase.storage.from('progress_photos').createSignedUrls(paths, 3600);
    data?.forEach((d: { path: string | null; signedUrl: string | null }) => { if (d.path && d.signedUrl) signed[d.path] = d.signedUrl; });
  }
  return values.map((v) => (!v ? null : v.startsWith(PREFIX) ? signed[v.slice(PREFIX.length)] ?? null : v));
}
