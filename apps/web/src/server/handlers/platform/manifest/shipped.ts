/**
 * The members the shipped manifest carries, as data the route can bundle.
 *
 * `apps/web/public/manifest.webmanifest` is the artifact the app ships and the
 * file anyone can read; it cannot be imported as JSON here (the bundlers treat
 * that extension as an asset URL, not a module), and the hub worker has no
 * filesystem to read it from. So the same members live here as a typed constant
 * and `apps/web/tests/platform-manifest-route.test.ts` asserts this object is
 * deeply equal to the parsed shipped file: the two entries converge, and a
 * change to one without the other is red.
 */
import type { WebAppManifest } from '@learning-hub/core/platform/manifest'

/** The shipped file also carries a description and a share target. */
export interface ShippedManifest extends WebAppManifest {
  description?: string
  share_target?: unknown
}

export const SHIPPED_MANIFEST: ShippedManifest = {
  name: 'Learning HUB',
  short_name: 'Learning HUB',
  description:
    'Research-backed self-learning system: FSRS-6 spaced repetition, interactive courses, active reading, and notes.',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: '#0a0a0b',
  theme_color: '#4f46e5',
  icons: [
    {
      src: '/icon-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any maskable',
    },
    {
      src: '/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any maskable',
    },
    {
      src: '/icon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'any',
    },
  ],
  share_target: {
    action: '/capture/share',
    method: 'GET',
    params: { title: 'title', text: 'text', url: 'url' },
  },
}
