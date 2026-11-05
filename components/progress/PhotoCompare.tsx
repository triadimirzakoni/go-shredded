'use client';
import { useState } from 'react';

export interface Photo { url: string; date: string }

const label = (p: Photo) => new Date(p.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: '2-digit' });

export default function PhotoCompare({ photos }: { photos: Photo[] }) {
  const [beforeIdx, setBeforeIdx] = useState(0);
  const [afterIdx, setAfterIdx] = useState(Math.max(0, photos.length - 1));
  const [pos, setPos] = useState(50);

  if (photos.length === 0) return <p className="text-sm text-zinc-500">Belum ada foto. Tambahkan foto progres di halaman rapor setelah latihan.</p>;
  if (photos.length === 1) {
    return (
      <div className="relative aspect-[3/4] overflow-hidden rounded-[1.25rem] border border-zinc-800">
        <img src={photos[0].url} alt={`Foto ${label(photos[0])}`} className="h-full w-full object-cover" />
        <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-1 text-[10px] font-bold">{label(photos[0])}</span>
      </div>
    );
  }
  const before = photos[beforeIdx], after = photos[afterIdx];
  const select = (id: string, value: number, set: (n: number) => void, text: string) => (
    <label htmlFor={id} className="flex-1 text-[10px] font-black uppercase tracking-widest text-zinc-500">
      {text}
      <select id={id} value={value} onChange={(e) => set(Number(e.target.value))}
        className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-2 py-2 text-xs font-bold normal-case tracking-normal text-white">
        {photos.map((p, i) => <option key={p.url} value={i}>{label(p)}</option>)}
      </select>
    </label>
  );

  return (
    <div>
      <div className="mb-3 flex gap-3">
        {select('photo-before', beforeIdx, setBeforeIdx, 'Sebelum')}
        {select('photo-after', afterIdx, setAfterIdx, 'Sesudah')}
      </div>
      <div className="relative aspect-[3/4] select-none overflow-hidden rounded-[1.25rem] border border-zinc-800 bg-zinc-900">
        <img src={after.url} alt={`Sesudah ${label(after)}`} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <img src={before.url} alt={`Sebelum ${label(before)}`} className="absolute inset-0 h-full w-full object-cover" draggable={false}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.6)]" style={{ left: `${pos}%` }} />
        <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-1 text-[10px] font-bold">{label(before)}</span>
        <span className="absolute right-2 top-2 rounded-md bg-emerald-500 px-2 py-1 text-[10px] font-bold text-black">{label(after)}</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Geser perbandingan foto"
          className="absolute inset-x-0 bottom-3 mx-auto w-[85%] accent-emerald-500" />
      </div>
    </div>
  );
}
