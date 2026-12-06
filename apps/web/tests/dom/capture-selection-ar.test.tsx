/**
 * The selection capture panel in Arabic, mounted for real.
 *
 * capture-i18n-ar.test.tsx replaces SelectionCapturePanel (and the other four panels) with
 * `() => null`, so it cannot see their text. This test mounts the panel itself in `ar` and
 * asserts its title, labels and buttons, then drives a blank refusal, a saved selection with undo, and the address-bar action. Proven in jsdom, not in a browser.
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
vi.mock('@/lib/capture-outbox-store', () => ({
  OUTBOX_ACCOUNT: 'local',
  drainLocalOutbox: () => Promise.resolve(),
  localOutboxStore: { put: () => Promise.resolve(), remove: () => Promise.resolve() },
}))
vi.mock('@learning-hub/core/capture', () => ({ enqueueCapture: () => Promise.resolve() }))

import { SelectionCapturePanel } from '@/components/capture/SelectionCapturePanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = (key: string) => laneAr[`capture.i18n.selection.${key}`]!

/** Sentences of two or more Latin words and no Arabic letter, outside the product-name list. */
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

describe('SelectionCapturePanel in Arabic', () => {
  it('prints its title, labels and buttons in Arabic', () => {
    const { container } = render(<SelectionCapturePanel />)
    for (const key of [
      'capture.i18n.selection.title',
      'capture.i18n.selection.text',
      'capture.i18n.selection.html',
      'capture.i18n.selection.pageUrl',
      'capture.i18n.selection.save',
      'capture.i18n.selection.omnibox',
      'capture.i18n.selection.omniboxSave',
    ]) {
      expect(container.textContent, key).toContain(laneAr[key])
    }
    expect(latinOnlySentences(container)).toEqual([])
  })

  it('says a blank selection is refused, in Arabic', async () => {
    const { container } = render(<SelectionCapturePanel />)
    fireEvent.click(screen.getByText(ar('save')))
    await waitFor(() => expect(container.textContent).toContain(ar('blank')))
    expect(latinOnlySentences(container)).toEqual([])
  })

  it('saves a selection and offers undo, in Arabic', async () => {
    const { container } = render(<SelectionCapturePanel />)
    fireEvent.change(container.querySelector('textarea')!, { target: { value: 'hello' } })
    fireEvent.click(screen.getByText(ar('save')))
    await waitFor(() => expect(container.textContent).toContain(ar('savedPlain')))
    expect(container.textContent).toContain(ar('undo'))
    expect(latinOnlySentences(container)).toEqual([])
  })

  it('names the address-bar action in Arabic', () => {
    const { container } = render(<SelectionCapturePanel />)
    fireEvent.change(container.querySelector('input[placeholder*="الفكرة"]')!, {
      target: { value: 'lh a thought' },
    })
    // The translator wraps each value in bidi isolates; strip them to compare the sentence.
    const text = stripIsolates(container.textContent ?? '')
    expect(text).toContain('سيُحفظ كنص: a thought')
  })

  it('has the Arabic for every selection key, and no key keeps its English value', () => {
    const keys = Object.keys(laneEn).filter((k) => k.startsWith('capture.i18n.selection.'))
    expect(keys.length).toBeGreaterThan(20)
    for (const key of keys) {
      expect(laneAr[key], key).toBeTruthy()
      expect(laneAr[key], key).not.toBe(laneEn[key])
    }
  })
})
