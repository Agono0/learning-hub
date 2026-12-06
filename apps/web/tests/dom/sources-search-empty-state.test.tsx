/**
 * A search that matches nothing is not an empty library (page audit of `/sources`, findings A1 and
 * A2).
 *
 * The list has one empty branch, and it used to answer the empty-library sentence for a search
 * with no matches as well, which invites a duplicate of a source that already exists. The
 * duplicates callout used to count duplicate groups and call them duplicates, so one group of three
 * rows said "1 possible duplicates" while three rows were flagged. What this holds: a filtered empty
 * list names the query and offers to clear it, an unfiltered empty list still says the library is
 * empty, and the callout counts the flagged rows.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n'
import { en as capsrcEn } from '@learning-hub/core/i18n/catalogs/lanes/cap-capture-organize'
import { ar as capsrcAr } from '@learning-hub/core/i18n/catalogs/lanes/cap-capture-organize.ar'
import { en as galleryEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'

const useCachedRead = vi.fn()
vi.mock('@/lib/offline-reads', () => ({
  useCachedRead: (...args: unknown[]) => useCachedRead(...args),
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) =>
    createTranslator(locale ?? 'en', {
      ...CATALOGS,
      en: { ...CATALOGS.en, ...capsrcEn },
      ar: { ...CATALOGS.ar, ...capsrcAr },
    }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ text: '' })),
  apiSend: vi.fn(async () => ({})),
}))

import SourcesPage from '../../app/sources/page'

const wrap = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <SourcesPage />
    </QueryClientProvider>,
  )

/** A fresh read with no rows; the duplicates come from the same payload. */
const read = (duplicates: { key: string; ids: number[] }[] = []) =>
  useCachedRead.mockReturnValue({
    status: 'fresh',
    data: { sources: [], duplicates },
    reload: () => {},
  })

const search = () => screen.getByLabelText(capsrcEn['capsrc.search']) as HTMLInputElement

beforeEach(() => {
  cleanup()
  useCachedRead.mockReset()
})

describe('the sources list when nothing is on it', () => {
  it('says the library is empty when there is no search', () => {
    read()
    wrap()
    expect(screen.getByText(capsrcEn['capsrc.empty'])).toBeTruthy()
  })

  it('names the query when the search matched nothing, and offers to clear it', () => {
    read()
    wrap()
    fireEvent.change(search(), { target: { value: 'fractions' } })
    expect(screen.getByText('No source matches "fractions".')).toBeTruthy()
    // The library is not empty, so the empty-library sentence is not the one on screen.
    expect(screen.queryByText(capsrcEn['capsrc.empty'])).toBeNull()
    fireEvent.click(screen.getByText(galleryEn['template.gallery.clear']))
    expect(search().value).toBe('')
    expect(screen.getByText(capsrcEn['capsrc.empty'])).toBeTruthy()
  })

  it('counts the flagged rows, not the groups, in the duplicates callout', () => {
    read([{ key: 'same-url', ids: [1, 2, 3] }])
    wrap()
    expect(screen.getByText('3 possible duplicates')).toBeTruthy()
    expect(screen.queryByText('1 possible duplicates')).toBeNull()
  })
})
