'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Dumbbell } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async (isSignUp: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const { error: authError } = isSignUp 
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

      if (authError) throw authError;

      // Jika sukses, arahkan ke Home
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_50%),_#020617] px-6 text-white">
      <div className="w-full max-w-sm rounded-[2rem] border border-zinc-800 bg-zinc-950/80 p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
            <Dumbbell size={32} />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-widest text-white">Go Shredded</h1>
          <p className="mt-2 text-xs font-bold text-zinc-500 uppercase tracking-widest">AI Hypertrophy Coach</p>
        </div>

        {error && <div className="mb-4 rounded-xl bg-red-500/10 p-3 text-center text-sm font-semibold text-red-500">{error}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Email</label>
            <input 
              data-testid="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-white outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Password</label>
            <input 
              data-testid="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-white outline-none transition focus:border-emerald-500"
            />
          </div>

          <div className="mt-8 flex gap-3 pt-4">
            <button 
              data-testid="login-submit" onClick={() => handleAuth(false)} disabled={loading}
              className="flex-1 rounded-2xl bg-white p-4 text-sm font-black uppercase tracking-widest text-black transition active:scale-95 disabled:opacity-50"
            >
              Login
            </button>
            <button 
              data-testid="login-signup" onClick={() => handleAuth(true)} disabled={loading}
              className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm font-black uppercase tracking-widest text-white transition active:scale-95 hover:bg-zinc-800 disabled:opacity-50"
            >
              Daftar
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}