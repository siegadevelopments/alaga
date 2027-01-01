import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Alaga',
    short_name: 'Alaga',
    description: "Keep up with your family's health, and your own.",
    start_url: '/',
    display: 'standalone',
    background_color: '#F4F6EE',
    theme_color: '#F4F6EE',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
