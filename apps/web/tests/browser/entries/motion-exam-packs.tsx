/**
 * /exam-sim/packs as a real component tree, for the entrance proof in
 * `apps/web/tests/browser/motion-entrances/exam-sim-packs.mjs`.
 *
 * Two downloaded packs: one fresh, one stale against a newer profile version, which is the pair the
 * screen's own copy is written around. The sealed paper is not in the payload the list reads, so
 * nothing here pretends to hold one.
 */
import './browser-env'
import React from 'react'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/exam-sim/packs/page'
import { installEntranceProof } from './motion-proof'
import { stubFetch } from './motion-fixtures'

const pack = (over: Record<string, unknown>) => ({
  id: 1,
  profileId: 4,
  profileVersion: 3,
  seed: 88214,
  configSnapshot: {},
  downloadedAt: '2026-12-05T18:20:00.000Z',
  expiresAt: '2026-12-19T18:20:00.000Z',
  state: 'downloaded',
  sizeBytes: 486_912,
  clockSkewMs: 0,
  startedAt: null,
  syncedAt: null,
  stale: false,
  ...over,
})

const packs = {
  packs: [
    pack({}),
    pack({
      id: 2,
      profileId: 9,
      profileVersion: 2,
      seed: 55190,
      state: 'started',
      sizeBytes: 1_204_224,
      startedAt: '2026-12-06T07:10:00.000Z',
      stale: true,
    }),
  ],
  totalBytes: 1_691_136,
}

stubFetch((url, method) => {
  if (method !== 'GET') return undefined
  if (url.pathname === '/api/exam-packs') return packs
  if (url.pathname === '/api/exam-profiles') {
    return {
      profiles: [
        {
          id: 4,
          nameEn: 'Medical board, step 1',
          nameAr: 'الطب، الخطوة الأولى',
          regionTag: 'EG',
          language: 'en',
          version: 4,
          config: {},
        },
        {
          id: 9,
          nameEn: 'Pharmacology midterm',
          nameAr: 'منتصف الفصل، علم الأدوية',
          regionTag: 'EG',
          language: 'en',
          version: 3,
          config: {},
        },
      ],
    }
  }
  return undefined
})

installEntranceProof({
  surface: 'exam-sim.packs',
  page: (
    <Providers>
      <Page />
    </Providers>
  ),
})
