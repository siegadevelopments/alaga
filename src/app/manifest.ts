import type { MetadataRoute } from 'next';
import { messages } from '@/lib/messages';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: messages.appName,
    short_name: messages.appName,
    description: messages.tagline,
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
