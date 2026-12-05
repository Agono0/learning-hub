/**
 * A search row opens through the caller's guard (spec 09 COL-430).
 *
 * The row used to drop the handler its caller passed, so the title link navigated straight past the
 * unsaved-changes check the caller had written: the guard existed in the code and never ran. This
 * test asserts the outcome that matters - with the guard refusing, the row does not open the page -
 * rather than the weaker "the callback was called".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SearchResultRow, type SearchResultView } from '@/components/search/SearchResultRow'

afterEach(cleanup)

const result: SearchResultView = {
  pageId: 'page-1',
  blockId: null,
  title: 'Renewal notes',
  snippet: 'the renewal lands in March',
  canShare: false,
  canCopy: false,
}
const t = (key: string) => key

describe('SearchResultRow opens through the caller', () => {
  it('does not open the page when the guard refuses', async () => {
    const openPage = vi.fn()
    const mayLeave = vi.fn(async () => false)
    render(
      <ul>
        <SearchResultRow
          result={result}
          query="renewal"
          t={t}
          onOpen={async (row) => {
            if (await mayLeave()) openPage(row.pageId)
          }}
        />
      </ul>,
    )
    fireEvent.click(screen.getByText('Renewal notes'))
    await Promise.resolve()
    await Promise.resolve()
    expect(mayLeave).toHaveBeenCalled()
    expect(openPage).not.toHaveBeenCalled()
  })

  it('opens the page when the guard allows it', async () => {
    const openPage = vi.fn()
    render(
      <ul>
        <SearchResultRow
          result={result}
          query="renewal"
          t={t}
          onOpen={async (row) => {
            openPage(row.pageId)
          }}
        />
      </ul>,
    )
    fireEvent.click(screen.getByText('Renewal notes'))
    await Promise.resolve()
    await Promise.resolve()
    expect(openPage).toHaveBeenCalledWith('page-1')
  })

  it('keeps the plain link when no guard is passed', () => {
    render(
      <ul>
        <SearchResultRow result={result} query="renewal" t={t} />
      </ul>,
    )
    const link = screen.getByText('Renewal notes')
    expect(link.getAttribute('href')).toContain('page-1')
  })
})
