/**
 * The members the app ships, as typed data: the single source of the manifest.
 *
 * The route answers `withAccessibleInstall(SHIPPED_MANIFEST)`. `apps/web/public/manifest.webmanifest`
 * is GENERATED from that same document (`npm run gen:manifest`) for the static export and the
 * native shells, which have no route handler. It is never edited by hand:
 * `apps/web/tests/platform-manifest-route.test.ts` compares its bytes with the document, so a hand
 * edit, or a change here without regenerating, is red.
 */
import type { WebAppManifest } from '@learning-hub/core/platform/manifest'

/** The shipped file also carries a description and a share target. */
export interface ShippedManifest extends WebAppManifest {
  description?: string
  id?: string
  share_target?: unknown
}

export const SHIPPED_MANIFEST: ShippedManifest = {
  name: 'Learning HUB',
  short_name: 'Learning HUB',
  description:
    'Research-backed self-learning system: FSRS-6 spaced repetition, interactive courses, active reading, and notes.',
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: '#181715',
  theme_color: '#181715',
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
  // The share target the app implements: POST /capture/share-target takes a multipart body and
  // writes the shared file into the handoff container (`apps/web/app/capture/share-target/route.ts`).
  // A GET target can carry a link and nothing else, so the file half of a share had nowhere to go.
  share_target: {
    action: '/capture/share-target',
    method: 'POST',
    enctype: 'multipart/form-data',
    params: {
      title: 'title',
      text: 'text',
      url: 'url',
      files: [
        {
          name: 'file',
          accept: [
            'image/*',
            'application/pdf',
            'application/*',
            'text/plain',
            '.pdf',
            '.docx',
            '.txt',
          ],
        },
      ],
    },
  },
}
