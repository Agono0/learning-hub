/**
 * /forms (FormsWorkspace) in Arabic (lane S43, s4-english-leftovers).
 *
 * The workspace header, picker labels, tab labels and the empty state were English literals that
 * stayed English in Arabic mode. Mounted here in `ar`; the proof is that no English `s4.el.*`
 * value and no Latin-only sentence survives.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({ workspaces: [] }),
  apiSend: () => Promise.resolve({}),
}))
vi.mock('@/lib/databases-api', () => ({
  databaseRequest: () => Promise.resolve({ databases: [] }),
}))
for (const panel of [
  'FormAbusePanel',
  'FormPublishBar',
  'FormFieldsEditor',
  'FormOpeningPanel',
  'FormWelcomePanel',
  'FormResponses',
  'FormSettingsPanel',
  'FormEmbedPanel',
  'FormVersions',
]) {
  vi.doMock(`@/components/forms/${panel}`, () => ({ [panel]: () => null }))
}

import { FormsWorkspace } from '@/components/forms/FormsWorkspace'

function latinOnlySentences(root: HTMLElement): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const found: string[] = []
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    const text = (n.textContent ?? '').trim()
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(text) && !/[؀-ۿ]/.test(text)) found.push(text)
  }
  return found
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/forms in Arabic', () => {
  it('renders the empty workspace with no English UI sentence', async () => {
    const { container } = render(<FormsWorkspace />)
    await screen.findByText(laneAr['s4.el.forms.empty']!)
    expect(container.textContent).toContain(laneAr['s4.el.forms.title']!)
    const body = container.textContent ?? ''
    const leftovers = Object.values(laneEn).filter(
      (value) => !value.includes('{') && /[A-Za-z]/.test(value) && body.includes(value),
    )
    expect(leftovers).toEqual([])
    expect(latinOnlySentences(container)).toEqual([])
  })
})
