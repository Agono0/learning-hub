/**
 * The plan import card as markup (spec 19.8 PLN-171), English and Arabic: the preview must say what
 * would happen and why a refused item cannot land, because the learner is the one who decides.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  PlanImportView,
  type PlanImportPreview,
  type PlanImportState,
} from '../src/components/planner/PlanImportCard'

// The copy these assertions look for comes from the catalog, so a copy change fails the test
// here instead of leaving it green about a sentence the card no longer says.
const { t: enCopy } = createTranslator('en')
const { t: arCopy } = createTranslator('ar')

const html = (el: React.ReactElement) =>
  renderToString(el)
    .replace(/<!-- -->/g, '')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')

const entry = (over: Partial<PlanImportPreview['entries'][number]> = {}) => ({
  uid: 'u1',
  title: 'Statistics, chapter 3',
  day: '2026-12-07',
  startMinute: 540,
  minutes: 60,
  action: 'add' as const,
  ...over,
})

const preview = (over: Partial<PlanImportPreview> = {}): PlanImportPreview => ({
  ok: true,
  entries: [entry()],
  counts: { add: 1, update: 0, skip: 0, refuse: 0 },
  skipped: { noTime: 0, overlap: 0, unreadable: 0 },
  from: '2026-12-07',
  to: '2026-12-07',
  series: 0,
  ...over,
})

const view = (state: PlanImportState, locale = 'en', dir: 'ltr' | 'rtl' = 'ltr') => {
  const { t } = createTranslator(locale)
  return html(
    React.createElement(PlanImportView, {
      state,
      locale,
      t,
      dir,
      onChoose: () => {},
      onApply: () => {},
      onCancel: () => {},
    }),
  )
}

describe('PlanImportCard', () => {
  it('offers the picker and discloses the server preview before saving', () => {
    const out = view({ kind: 'idle' })
    expect(out).toContain(enCopy('pln.import.title'))
    expect(out).toContain(enCopy('pln.import.choose'))
    expect(out).toContain(
      'The file is sent to this app’s server to be read and is not kept. Import these saves the accepted blocks',
    )
  })

  it('counts new, updated, already matching and refused before anything is written', () => {
    const out = view({
      kind: 'preview',
      preview: preview({
        counts: { add: 2, update: 1, skip: 3, refuse: 1 },
        entries: [
          entry({ uid: 'a' }),
          entry({ uid: 'b' }),
          entry({ uid: 'c', action: 'refuse', reason: 'overlap' }),
        ],
      }),
    })
    expect(out).toContain('2 new blocks')
    expect(out).toContain(enCopy('pln.import.update', { count: 1 }))
    expect(out).toContain(enCopy('pln.import.skip', { count: 3 }))
    expect(out).toContain(enCopy('pln.import.refuse', { count: 1 }))
    expect(out).toContain(enCopy('pln.import.apply'))
  })

  it('names each refused item and why it cannot land', () => {
    const out = view({
      kind: 'preview',
      preview: preview({
        counts: { add: 0, update: 0, skip: 0, refuse: 2 },
        entries: [
          entry({ uid: 'a', title: 'From the file', action: 'refuse', reason: 'overlap' }),
          entry({
            uid: 'b',
            title: 'Holiday',
            day: '2026-12-08',
            startMinute: null,
            action: 'refuse',
            reason: 'no-time',
          }),
        ],
      }),
    })
    expect(out).toContain(enCopy('pln.import.refusedTitle'))
    expect(out).toContain('From the file')
    expect(out).toContain(enCopy('pln.import.reason.overlap'))
    expect(out).toContain('Holiday')
    expect(out).toContain(enCopy('pln.import.reason.noTime'))
    // Nothing can land, so the confirm button is disabled and the card says so.
    expect(out).toContain(enCopy('pln.import.empty'))
    expect(out).toContain('disabled')
  })

  it('says how many refused items it did not name', () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      entry({ uid: `r${i}`, title: `Item ${i}`, action: 'refuse', reason: 'overlap' }),
    )
    const out = view({
      kind: 'preview',
      preview: preview({ counts: { add: 0, update: 0, skip: 0, refuse: 8 }, entries: many }),
    })
    expect(out).toContain('3 more')
  })

  it('speaks Arabic with the Arabic plural for two refused items', () => {
    const out = view(
      {
        kind: 'preview',
        preview: preview({
          counts: { add: 0, update: 0, skip: 0, refuse: 2 },
          entries: [
            entry({ uid: 'a', action: 'refuse', reason: 'overlap' }),
            entry({ uid: 'b', action: 'refuse', reason: 'no-time', startMinute: null }),
          ],
        }),
      },
      'ar',
      'rtl',
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('عنصران متعذّران')
    expect(out).toContain(arCopy('pln.import.reason.overlap'))
    expect(out).toContain(arCopy('pln.import.reason.noTime'))
  })

  it('reports what landed after the import', () => {
    const out = view({ kind: 'done', applied: { added: 2, updated: 1, unchanged: 3, refused: 1 } })
    expect(out).toContain('2 blocks added')
    expect(out).toContain('1 updated')
    expect(out).toContain('1 left out')
  })
})
