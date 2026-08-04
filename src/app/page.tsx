// src/app/page.tsx
'use client'; 

import { Dumbbell, Activity, CalendarDays, Camera } from 'lucide-react';
import { useRouter } from 'next/navigation'; // <-- Senjata buat pindah halaman

export default function Dashboard() {
  const router = useRouter(); // Inisialisasi router

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-6 font-sans max-w-md mx-auto shadow-2xl">
      
      {/* Header */}
      <header className="mb-8 mt-4">
        <h1 className="text-3xl font-black tracking-tight text-white">
          GO <span className="text-red-500">SHREDDED.</span>
        </h1>
        <p className="text-neutral-400 mt-1">No excuses, just progressive overload.</p>
      </header>

      {/* Quick Stats Card */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 mb-8 flex justify-between items-center shadow-lg">
        <div>
          <p className="text-sm text-neutral-400 mb-1">Volume Minggu Ini</p>
          <p className="text-2xl font-bold">12,450 <span className="text-sm text-neutral-500 font-normal">kg</span></p>
        </div>
        <div className="bg-red-500/10 p-3 rounded-full">
          <Activity className="text-red-500 w-6 h-6" />
        </div>
      </div>

      {/* Main Actions (Menu Utama) */}
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <Dumbbell className="w-5 h-5 text-red-500" /> Start Training
      </h2>
      
      <div className="grid grid-cols-1 gap-3 mb-8">
        {/* 🔥 TOMBOL INI SEKARANG BERFUNGSI 🔥 */}
        <button 
          onClick={() => router.push('/workout/active')} 
          className="w-full bg-neutral-100 text-neutral-950 hover:bg-white font-bold py-4 rounded-xl active:scale-95 transition-all flex justify-between items-center px-6"
        >
          <span>Mulai Sesi Kosong</span>
          <span className="text-xl">➔</span>
        </button>
        
        <button 
          onClick={() => alert("Fitur Template akan segera hadir!")}
          className="w-full bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 font-bold py-4 rounded-xl active:scale-95 transition-all text-left px-6"
        >
          Pilih Jadwal (Template)
        </button>
      </div>

      {/* Fitur Shredded */}
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <Camera className="w-5 h-5 text-red-500" /> Progress
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <button className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 p-4 rounded-xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all">
          <CalendarDays className="w-6 h-6 text-neutral-400" />
          <span className="font-semibold text-sm">Log History</span>
        </button>
        <button className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 p-4 rounded-xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all">
          <Camera className="w-6 h-6 text-neutral-400" />
          <span className="font-semibold text-sm">Body Photo</span>
        </button>
      </div>

    </main>
  );
}