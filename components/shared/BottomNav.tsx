'use client';
import { useRouter, usePathname } from 'next/navigation';
import { Dumbbell, LayoutDashboard, History, MessageCircle } from 'lucide-react';

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  // Jangan tampilkan menu bawah di halaman login, review, atau onboarding
  if (pathname === '/login' || pathname === '/review' || pathname === '/onboarding') return null;

  const navs = [
    { name: 'Workout', path: '/', icon: <Dumbbell size={24} /> },
    { name: 'Dashboard', path: '/progress', icon: <LayoutDashboard size={24} /> },
    { name: 'Coach', path: '/coach', icon: <MessageCircle size={24} /> },
    { name: 'History', path: '/history', icon: <History size={24} /> },
  ];

  return (
    <div className="fixed bottom-0 left-0 z-50 w-full border-t border-zinc-800 bg-zinc-950/90 pb-safe backdrop-blur-xl">
      <div className="mx-auto flex max-w-md items-center justify-around px-6 py-3">
        {navs.map((nav) => {
          const isActive = pathname === nav.path;
          return (
            <button
              key={nav.name}
              onClick={() => router.push(nav.path)}
              className={`flex flex-col items-center gap-1 transition-all active:scale-95 ${
                isActive ? 'text-emerald-500' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {nav.icon}
              <span className="text-[10px] font-bold tracking-wider">{nav.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}