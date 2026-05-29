import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vox Amoris MIS',
    short_name: 'Vox Amoris',
    description: 'Management Information System for Vox Amoris Catholic Choir.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#f8f9fc',
    theme_color: '#3e53a4',
    lang: 'en',
    categories: ['productivity', 'business'],
    icons: [
      {
        src: '/assets/images/favicon.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/assets/images/logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/assets/images/logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
