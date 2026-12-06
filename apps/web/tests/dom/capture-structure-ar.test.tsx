/**
 * The template structure capture panel in Arabic, mounted for real.
 *
 * capture-i18n-ar.test.tsx replaces SelectionCapturePanel (and the other four panels) with
 * `() => null`, so it cannot see their text. This test mounts the panel itself in `ar` and
 * asserts its title and section headings, then drives simulate, apply defaults, the bulk preview and add. Proven in jsdom, not in a browser.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-i18n.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))

import { TemplateStructurePanel } from '@/components/capture/TemplateStructurePanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = (key: string) => laneAr[`capture.i18n.structure.${key}`]!

/** Sentences of two or more Latin words and no Arabic letter. */
function latinOnlySentences(root: HTMLElement): string[] {
  const found: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    const text = (n.textContent ?? '').trim()
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[\u0600-\u06FF]/.test(text)) found.push(text)
  }
  return found
}

afterEach(cleanup)

describe('TemplateStructurePanel in Arabic', () => {
  it('prints its title, section headings and the schema state in Arabic', () => {
    const { container } = render(<TemplateStructurePanel />)
    const text = stripIsolates(container.textContent)
    for (const key of ['title', 'schema', 'body', 'simulate', 'dynamic', 'defaults', 'add']) {
      expect(text, key).toContain(ar(key))
    }
    expect(text).toContain('عنصر واحد معطّل')
    expect(text).toContain(laneAr['capture.i18n.structure.blocked'].split('{list}')[0]!)
    // 'open tasks' and 'due this week' are seeded block queries, which is the reader's own data, not panel text.
    expect(
      latinOnlySentences(container).filter((x) => !['open tasks', 'due this week'].includes(x)),
    ).toEqual([])
  })

  it('answers the buttons in Arabic', async () => {
    const { container } = render(<TemplateStructurePanel />)
    fireEvent.click(screen.getByText(ar('simulate')))
    await waitFor(() => expect(stripIsolates(container.textContent)).toContain(ar('markedNow')))
    fireEvent.click(screen.getByText(ar('applyDefaults')))
    await waitFor(() => expect(stripIsolates(container.textContent)).toContain('طُبّق:'))
    fireEvent.click(screen.getByText(ar('bulkPreview')))
    await waitFor(() =>
      expect(stripIsolates(container.textContent)).toContain('سيغيّر التطبيق الجماعي 3 صفوف'),
    )
    fireEvent.click(screen.getByText(ar('add')))
    await waitFor(() => expect(stripIsolates(container.textContent)).toContain(ar('expandedOnce')))
    expect(stripIsolates(container.textContent)).toContain(ar('impact').split('{future')[0]!)
    // 'open tasks' and 'due this week' are seeded block queries, which is the reader's own data, not panel text.
    expect(
      latinOnlySentences(container).filter((x) => !['open tasks', 'due this week'].includes(x)),
    ).toEqual([])
  })

  it('has the Arabic for every structure key, and no key keeps its English value', () => {
    const keys = Object.keys(laneEn).filter((k) => k.startsWith('capture.i18n.structure.'))
    expect(keys.length).toBeGreaterThan(30)
    for (const key of keys) {
      expect(laneAr[key], key).toBeTruthy()
      expect(laneAr[key], key).not.toBe(laneEn[key])
    }
  })
})
