/**
 * /forms abuse and embed panels in Arabic (lane l7-forms-export, audit #2516).
 *
 * Neither panel had a translator: every heading, label, hint, empty line, button and refusal
 * reason was an English literal, on a page whose shell, list and publish bar are translated.
 * Mounted here in `ar`; the proof is that the lane's own Arabic values reach the DOM and no
 * English lane value survives. The rate-limited kind is in the fixture on purpose: main added it
 * to the kind map after this branch forked, so it is the one kind whose catalog key could go
 * missing while every test still passed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.endsWith('/abuse')) {
      return Promise.resolve({
        counts: [
          { kind: 'rate_limited', day: '2026-12-01', count: 3 },
          { kind: 'honeypot', day: '2026-12-01', count: 1 },
        ],
        log: [],
        storage: { enabled: true, usedBytes: 1048576, capBytes: 10485760 },
      })
    }
    if (url.endsWith('/purge-burst')) return Promise.resolve({ suggestions: [] })
    if (url.endsWith('/embed')) {
      return Promise.resolve({
        embed: {
          mode: 'restricted',
          origins: [],
          hasFileUpload: false,
          embeddable: true,
          refusal: null,
          frameAncestors: "'self'",
          snippet: null,
          singleQuestionFullLink: false,
          questions: [],
        },
      })
    }
    return Promise.resolve({})
  },
  apiSend: () => Promise.resolve({}),
}))

import { FormAbusePanel } from '@/components/forms/FormAbusePanel'
import { FormEmbedPanel } from '@/components/forms/FormEmbedPanel'

function latinOnlySentences(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    const text = (n.textContent ?? '').trim()
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[\u0600-\u06FF]/.test(text)) found.push(text)
  }
  return found
}

afterEach(cleanup)

describe('/forms abuse and embed panels in Arabic', () => {
  it('draws the abuse panel from the lane, including a kind main added later', async () => {
    const { container } = render(<FormAbusePanel formId="form-1" ownerId="owner" />)
    await screen.findByText(laneAr['l7.forms.abuse.title']!)
    const body = container.textContent ?? ''
    expect(body).toContain(laneAr['l7.forms.abuse.refused.title']!)
    expect(body).toContain(laneAr['l7.forms.abuse.kind.rate_limited']!)
    expect(body).not.toContain('l7.forms.abuse')
    expect(container.querySelector('section')?.getAttribute('dir')).toBe('rtl')
    expect(latinOnlySentences(container)).toEqual([])
  })

  it('draws the embed panel from the lane, with no English left', async () => {
    const { container } = render(<FormEmbedPanel formId="form-1" />)
    await screen.findByText(laneAr['l7.forms.embed.title']!)
    const body = container.textContent ?? ''
    expect(body).toContain(laneAr['l7.forms.embed.who.title']!)
    expect(body).toContain(laneAr['l7.forms.embed.save']!)
    expect(body).not.toContain('l7.forms.embed')
    expect(container.querySelector('form')?.getAttribute('dir')).toBe('rtl')
    const leftovers = Object.values(laneEn).filter(
      (value) =>
        !value.includes('{') && /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(value) && body.includes(value),
    )
    expect(leftovers).toEqual([])
  })
})
