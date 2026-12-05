import { describe, expect, it } from 'vitest'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { snapshotId } from '@learning-hub/core/backup-safety/index'
import { SafetyCopiesPanel } from '../src/components/backup/SafetyCopiesPanel'
import { SAFETY_STRINGS } from '../src/components/backup/safety-strings'

const now = new Date('2026-12-03T12:00:00.000Z')
const snaps = [
  {
    id: snapshotId('undo', new Date('2026-12-03T11:30:00.000Z')),
    reason: 'undo' as const,
    takenAt: '2026-12-03T11:30:00.000Z',
    bytes: 90 * 1024,
  },
  {
    id: snapshotId('replace', new Date('2026-12-02T09:00:00.000Z')),
    reason: 'replace' as const,
    takenAt: '2026-12-02T09:00:00.000Z',
    bytes: 2048 * 1024,
  },
]
const html = (
  locale: 'en' | 'ar',
  over: Partial<React.ComponentProps<typeof SafetyCopiesPanel>> = {},
) =>
  renderToStaticMarkup(
    React.createElement(SafetyCopiesPanel, {
      locale,
      snapshots: snaps,
      now,
      onRestore: () => {},
      ...over,
    }),
  )

describe('safety copies panel', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(SAFETY_STRINGS.ar).sort()).toEqual(Object.keys(SAFETY_STRINGS.en).sort())
  })
  it.each(['en', 'ar'] as const)(
    'renders every copy in %s with no raw key and the right direction',
    (locale) => {
      const out = html(locale)
      expect(out).toContain(`dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`)
      expect(out.match(/data-testid="safety-copy"/g)).toHaveLength(2)
      expect(out).toContain(SAFETY_STRINGS[locale].putBack)
      expect(out).not.toMatch(/\{n\}/)
    },
  )
  it('shows the empty state and the open confirm box', () => {
    expect(html('en', { snapshots: [] })).toContain(SAFETY_STRINGS.en.empty)
    const open = html('ar', { initialOpenId: snaps[0]!.id })
    expect(open).toContain(SAFETY_STRINGS.ar.confirmLabel)
    // the confirm button starts disabled until UNDO is typed
    expect(open).toMatch(/<button type="submit"[^>]*disabled/)
  })
  it('writes the markup for the headless render when asked', () => {
    const dir = process.env.SAFETY_HTML_OUT
    if (!dir) return
    mkdirSync(dir, { recursive: true })
    for (const locale of ['en', 'ar'] as const) {
      writeFileSync(
        join(dir, `${locale}.html`),
        html(locale, { initialOpenId: snaps[0]!.id, doneMessage: SAFETY_STRINGS[locale].done }),
      )
    }
  })
})
