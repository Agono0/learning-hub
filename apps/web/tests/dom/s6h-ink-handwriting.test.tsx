/**
 * Handwriting in search (HNG-004, LSR-005).
 *
 * A page is searchable only after the reader opts in, and the words they type win over anything a
 * recogniser would have produced. The panel has to say both things out loud, because a search that
 * silently covers fewer pages than it appears to is worse than one that says what it left out.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { HandwritingSearch } from '../../src/components/ink/HandwritingSearch'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${JSON.stringify(params)}` : key

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('handwriting search', () => {
  it('says a page with no text cannot be searched', () => {
    render(<HandwritingSearch pageId="page-a" notebookId="book" t={t} />)
    expect(screen.getByText('l6.ink.handwriting.notIndexed')).toBeTruthy()
    expect(screen.getByText('l6.ink.handwriting.noRecogniser')).toBeTruthy()
  })

  it('searches the text the reader typed once they opted in', () => {
    render(<HandwritingSearch pageId="page-b" notebookId="book" t={t} />)

    fireEvent.click(screen.getByLabelText('l6.ink.handwriting.optIn'))
    fireEvent.change(screen.getByLabelText('l6.ink.handwriting.manual'), {
      target: { value: 'mitochondria make ATP' },
    })
    fireEvent.click(screen.getByText('l6.ink.handwriting.save'))

    fireEvent.change(screen.getByLabelText('l6.ink.handwriting.search'), {
      target: { value: 'mito' },
    })

    expect(screen.getByText('l6.ink.handwriting.hit.manual')).toBeTruthy()
    expect(screen.queryByText('l6.ink.handwriting.notIndexed')).toBeNull()
  })

  it('reports a query with no match instead of showing nothing', () => {
    render(<HandwritingSearch pageId="page-c" notebookId="book" t={t} />)
    fireEvent.change(screen.getByLabelText('l6.ink.handwriting.manual'), {
      target: { value: 'ribosome' },
    })
    fireEvent.click(screen.getByText('l6.ink.handwriting.save'))
    fireEvent.change(screen.getByLabelText('l6.ink.handwriting.search'), {
      target: { value: 'chloroplast' },
    })
    expect(screen.getByText(/l6\.ink\.handwriting\.noMatches/)).toBeTruthy()
  })
})
