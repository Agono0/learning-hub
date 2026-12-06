/**
 * The capture templates capture panel in Arabic, mounted for real.
 *
 * capture-i18n-ar.test.tsx replaces SelectionCapturePanel (and the other four panels) with
 * `() => null`, so it cannot see their text. This test mounts the panel itself in `ar` and
 * asserts its title, headings, labels and buttons, then drives install, the paid refusal, an unknown variable and an apply. Proven in jsdom, not in a browser.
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

import { CaptureTemplatesPanel } from '@/components/capture/CaptureTemplatesPanel'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const ar = (key: string) => laneAr[`capture.i18n.templates.${key}`]!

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

// The gallery entry names and the template body are the reader's data and the app's samples.
const SAMPLE_DATA = ['Lecture note', 'Paid theme note']
const panelSentences = (root: HTMLElement) =>
  latinOnlySentences(root).filter(
    (x) => !SAMPLE_DATA.some((d) => x.includes(d)) && !x.includes('{{') && !x.includes('.com'),
  )

afterEach(cleanup)

describe('CaptureTemplatesPanel in Arabic', () => {
  it('prints its title, headings, labels, buttons and the blocked save in Arabic', () => {
    const { container } = render(<CaptureTemplatesPanel />)
    const text = stripIsolates(container.textContent)
    for (const key of [
      'capture.i18n.templates.title',
      'capture.i18n.templates.gallery',
      'capture.i18n.templates.write',
      'capture.i18n.templates.apply',
      'capture.i18n.templates.move',
      'capture.i18n.templates.export',
      'capture.i18n.templates.import',
      'capture.i18n.templates.applyBtn',
    ]) {
      expect(text, key).toContain(laneAr[key])
    }
    expect(text).toContain('يُمنع الحفظ حتى تُدخَل قيمة في: title')
    expect(text).toContain('يمكن تطبيق قالب واحد على الوارد')
    expect(panelSentences(container)).toEqual([])
  })

  it('answers install and the paid refusal in Arabic', async () => {
    const { container } = render(<CaptureTemplatesPanel />)
    const installs = screen.getAllByText(ar('install'))
    fireEvent.click(installs[0]!)
    await waitFor(() =>
      expect(stripIsolates(container.textContent)).toContain('ثُبّت Lecture note كنسخة'),
    )
    fireEvent.click(screen.getAllByText(ar('install'))[0]!)
    await waitFor(() =>
      expect(stripIsolates(container.textContent)).toContain(
        'يحتاج Paid theme note إلى حزمة مدفوعة',
      ),
    )
    expect(stripIsolates(container.textContent)).toContain(ar('reinstall'))
    expect(panelSentences(container)).toEqual([])
  })

  it('names an unknown variable in Arabic and applies once the title is typed', async () => {
    const { container } = render(<CaptureTemplatesPanel />)
    const textareas = container.querySelectorAll('textarea')
    fireEvent.change(textareas[0]!, { target: { value: '# {{title}} {{nope}}' } })
    await waitFor(() =>
      expect(stripIsolates(container.textContent)).toContain('متغير مجهول: nope عند الموضع'),
    )
    const title = Array.from(container.querySelectorAll('input')).find(
      (i) =>
        i.previousSibling?.textContent === ar('titleLabel') ||
        i.labels?.[0]?.textContent === ar('titleLabel'),
    )
    fireEvent.change(title!, { target: { value: 'x' } })
    fireEvent.click(screen.getByText(ar('applyBtn')))
    await waitFor(() => expect(stripIsolates(container.textContent)).toContain(ar('applied')))
    expect(panelSentences(container)).toEqual([])
  })

  it('has the Arabic for every templates key, and no key keeps its English value', () => {
    const keys = Object.keys(laneEn).filter((k) => k.startsWith('capture.i18n.templates.'))
    expect(keys.length).toBeGreaterThan(40)
    for (const key of keys) {
      expect(laneAr[key], key).toBeTruthy()
      expect(laneAr[key], key).not.toBe(laneEn[key])
    }
  })
})
