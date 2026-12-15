import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Gestión IDEMAR',
    short_name: 'Gestión IDEMAR',
    description: 'Sistema institucional modular para inventario, mantenciones y gestión de recursos · Chonchi',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F5F6F8',
    theme_color: '#202630',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
