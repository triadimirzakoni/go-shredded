import type { MetadataRoute } from 'next';

// Agar bisa dipasang ke layar utama HP (sekali tap langsung buka, tanpa bilah alamat).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Go Shredded',
    short_name: 'Go Shredded',
    description: 'Jadwal dan catatan latihan hipertrofi',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#020617',
    theme_color: '#020617',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
