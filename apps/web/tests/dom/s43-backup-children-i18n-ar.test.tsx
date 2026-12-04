/**
 * /backup child panels in Arabic (lane S43): SyncActivityCard, BackupInspectionPanel and
 * ImportPreview carried English literals. Mounted in `ar`; no Latin-only sentence may remain.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))
vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) =>
    url.includes('merge-reports')
      ? Promise.resolve({
          ok: true,
          reports: [
            {
              id: 'r1',
              at: 1764840000000,
              source: 'cloud-pull',
              ok: true,
              tablesProcessed: 12,
              inserted: 3,
              updated: 1,
              tombstoned: 0,
              rescheduledCards: 2,
              error: null,
            },
          ],
        })
      : Promise.resolve({
          ok: true,
          conflicts: [
            {
              id: 'c1',
              reportId: 'r1',
              at: 1,
              table: 'cards',
              winner: 'incoming',
              columns: ['front'],
              incomingAt: 'a',
              localAt: 'b',
            },
          ],
        }),
}))

const ENGLISH = [
  'Sync activity',
  'Try again',
  'Cloud pull',
  'added',
  'updated',
  'rescheduled',
  'conflict',
  'Inspect backup',
  'Smart Merge',
  'Full Replace',
  'Table counts',
  'Local now',
  'Incoming',
  'First cards',
  'Import preview',
  'A new deck',
  'Keep local data',
  'unavailable',
  'omitted',
]
function noEnglish(text: string) {
  for (const w of ENGLISH) expect(text).not.toContain(w)
}

afterEach(cleanup)

describe('backup children in ar', () => {
  it('SyncActivityCard', async () => {
    const { SyncActivityCard } = await import('@/components/backup/SyncActivityCard')
    const qc = new QueryClient()
    const { container } = render(
      <QueryClientProvider client={qc}>
        <SyncActivityCard />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(container.textContent).toContain('سحب من السحابة'))
    await waitFor(() => expect(container.textContent).toContain('تعارض واحد'))
    noEnglish(container.textContent ?? '')
    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe('نشاط المزامنة')
  })

  it('BackupInspectionPanel', async () => {
    const { BackupInspectionPanel } = await import('@/components/backup/BackupInspectionPanel')
    const state = {
      status: 'ready',
      inspection: {
        version: 3,
        exportedAt: '',
        incomingRows: 5,
        omittedLocalTables: [],
        integrity: { status: 'verified', checked: 4, mismatched: [] },
        unavailableTables: [],
        tables: [
          {
            name: 'cards',
            included: true,
            protected: false,
            incomingRows: 5,
            presentLocally: true,
            localRows: 2,
          },
          {
            name: 'x',
            included: false,
            protected: false,
            incomingRows: 0,
            presentLocally: false,
            localRows: 0,
          },
        ],
      },
    } as never
    const { container } = render(
      <BackupInspectionPanel
        state={state}
        busy={false}
        onInspect={() => {}}
        onRestore={() => {}}
      />,
    )
    noEnglish(container.textContent ?? '')
    expect(container.textContent).toContain('جداول')
  })

  it('ImportPreview', async () => {
    const { ImportPreview } = await import('@/components/ImportPreview')
    const { container } = render(
      <ImportPreview
        fileName="deck.apkg"
        deckName="deck"
        headline="س"
        warning={null}
        samples={[{ front: '', type: 'basic' } as never]}
        rejections={[{ index: 1, reason: 'ر' }]}
        confirmLabel="استيراد"
        cancelLabel="إلغاء"
        importing
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    )
    noEnglish(container.textContent ?? '')
    expect(screen.getByLabelText('معاينة الاستيراد')).toBeTruthy()
  })
})
