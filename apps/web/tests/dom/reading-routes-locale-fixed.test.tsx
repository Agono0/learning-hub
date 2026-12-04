/**
 * RV5l flip-tests: the fixed state of the reading literals. The library panel says its words
 * through the catalog in both locales, and the corner and font keys exist in en and ar.
 */
import React from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-literals'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-reading-literals.ar'
import { FONTS } from '@learning-hub/core/reading/display'
import { SOURCE_KINDS, SOURCE_STATUSES } from '@/lib/reading-library-state'
import { writeStoredSetting } from '@/lib/settings-store'
import { ReadingLibraryPanel } from '@/components/reading/ReadingLibraryPanel'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const noop = () => {}
const sources = [
  { id: 1, title: 'Doc', kind: 'pdf', position: 40, priority: 7, status: 'reading' },
] as never

function panel() {
  return (
    <ReadingLibraryPanel
      scope={{ query: '', kind: 'all', status: 'all' }}
      onScope={noop}
      sources={sources}
      activeId={null}
      onSelect={noop}
      pending={false}
      error={false}
      moreError={false}
      fetchingMore={false}
      hasMore={false}
      onMore={noop}
      onRetry={noop}
      onRefresh={noop}
    />
  )
}

describe('reading literals are keyed (fixed state)', () => {
  it('has en and ar for corners, fonts, kinds and statuses', () => {
    const keys = [
      'l6x.corner.sentence.left',
      'l6x.corner.sentence.right',
      ...FONTS.map((f) => `l6x.font.${f.id}`),
      ...SOURCE_KINDS.filter((k) => k !== 'all').map((k) => `l6x.kind.${k}`),
      ...SOURCE_STATUSES.filter((s) => s !== 'all').map((s) => `l6x.status.${s}`),
    ]
    for (const key of keys) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
    }
    expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort())
  })

  it('library panel shows labelled words, not raw enums, and follows the locale', async () => {
    const { container } = render(panel())
    await waitFor(() => expect(container.textContent).toContain(en['l6x.lib.title']))
    expect(container.textContent).toContain(en['l6x.status.reading'])
    expect(container.textContent).not.toMatch(/\bpdf · 40%/)
    expect(container.textContent).toContain(en['l6x.lib.end'])
    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })
    await waitFor(() => expect(container.textContent).toContain(ar['l6x.lib.title']))
    expect(container.textContent).toContain(ar['l6x.status.reading'])
    expect(container.textContent).not.toContain(en['l6x.lib.title'])
  })
})
