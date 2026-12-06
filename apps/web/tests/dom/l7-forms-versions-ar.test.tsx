/**
 * /forms version history in Arabic (lane l7-forms-export, audit #2516).
 *
 * `FormVersions` had no translator: the tab heading, its empty state, the restore result, the
 * version rows, the compare and restore controls and the diff list's aria-label were English
 * literals, on a page whose shell is translated. Mounted here in `ar`; the proof is that the
 * Arabic lane's own values reach the DOM and no English lane value survives.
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
  apiGet: (url: string) =>
    url.endsWith('/versions')
      ? Promise.resolve({
          versions: [
            {
              id: 'v2',
              createdAt: '2026-12-01T10:00:00.000Z',
              publishedBy: 'owner',
              definition: { fields: [{ id: 'f1', label: 'label-a', type: 'text' }] },
            },
            {
              id: 'v1',
              createdAt: '2026-11-01T10:00:00.000Z',
              publishedBy: 'owner',
              definition: {
                fields: [
                  { id: 'f1', label: 'label-a', type: 'text' },
                  { id: 'f2', label: 'label-b', type: 'text' },
                ],
              },
            },
          ],
        })
      : Promise.resolve({ fields: [{ id: 'f1', label: 'label-a', type: 'text' }] }),
  apiSend: () => Promise.resolve({ brokenFieldIds: [], state: 'published' }),
}))

import { FormVersions } from '@/components/forms/FormVersions'

afterEach(cleanup)

describe('FormVersions in Arabic', () => {
  it('draws its heading, rows and controls from the lane, with no English left', async () => {
    const { container } = render(<FormVersions formId="form-1" ownerId="owner" changed={() => {}} />)
    await screen.findByText(laneAr['l7.forms.versions.title']!)
    const body = container.textContent ?? ''
    expect(body).toContain(laneAr['l7.forms.versions.latest']!)
    expect(body).toContain(laneAr['l7.forms.versions.restore']!)
    expect(body).toContain(laneAr['l7.forms.versions.compare']!)
    // The section follows the translator's direction, not the document's.
    expect(container.querySelector('section')?.getAttribute('dir')).toBe('rtl')
    // The count is a plural block, not a bare interpolation: one field and two fields take
    // different Arabic words, and a string count would throw instead of rendering.
    expect(body).toContain('حقل واحد')
    expect(body).toContain('حقلان')
    const leftovers = Object.values(laneEn).filter(
      (value) => !value.includes('{') && /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(value) && body.includes(value),
    )
    expect(leftovers).toEqual([])
  })
})
