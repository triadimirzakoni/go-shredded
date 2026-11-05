import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi. Di Vercel: Project Settings > Environment Variables (isi SEBELUM build, nilainya ditanam saat build).');
}

// Inisialisasi single instance Supabase
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
