import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ADL Tunisie — Alliance pour le Développement Local',
    short_name: 'ADL Tunisie',
    description:
      "Alliance pour le Développement Local - Tunisie (ADL Tunisie), association soumise au décret-loi n° 2011-88, œuvrant pour une société locale inclusive et durable.",
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1d4ed8',
    lang: 'fr',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
