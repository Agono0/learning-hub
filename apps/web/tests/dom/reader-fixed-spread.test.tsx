/**
 * The fixed-layout reader's two new surfaces, rendered (18/25 EPB-004, 18/30 RDM-005).
 *
 * These are the parts a typecheck cannot reach on this box and a unit test cannot see: what a spread actually draws,
 * which side the first page sits on in a right-to-left book, that a turn asks for the next page, and that a fixed book's
 * settings sheet says why the text controls are not there instead of offering three that do nothing.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FixedLayoutSpread } from '../../src/components/reading/FixedLayoutSpread'
import { ReaderSettingsSheet } from '../../src/components/reading/ReaderChrome'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core'

afterEach(cleanup)

const pages = [
  { index: 0, href: 'p0.jpg', text: null },
  { index: 1, href: 'p1.jpg', text: 'تمرين' },
  { index: 2, href: 'p2.jpg', text: null },
]

const labels = {
  next: 'Next page',
  previous: 'Previous page',
  contents: 'Contents',
  settings: 'Reader settings',
  direction: 'Right to left',
  spreadSingle: 'One page',
  spreadDouble: 'Two-page spread',
  pageFirst: 'First page of the spread',
  pageSecond: 'Second page',
  pageAlone: 'Shown on its own',
  pageAlt: (number: number) => `Page ${number}`,
  zoomReset: 'Fit page',
  zoomLevel: (percent: number) => `Zoom ${percent}%`,
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
}

describe('a fixed-layout spread', () => {
  it('draws the page and its neighbour, right page first in a right-to-left book', () => {
    const { container } = render(
      <FixedLayoutSpread
        title="كتاب"
        pages={pages}
        index={0}
        direction="rtl"
        srcFor={(page) => `/api/reading/7/page/${page.index}`}
        labels={labels}
        showHeader={false}
      />,
    )

    const figures = Array.from(container.querySelectorAll('figure[data-page]'))
    expect(figures.map((figure) => figure.getAttribute('data-page'))).toEqual(['0', '1'])
    expect(figures[0]?.getAttribute('data-side')).toBe('right')
    expect(figures[1]?.getAttribute('data-side')).toBe('left')

    const images = Array.from(container.querySelectorAll('img'))
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      '/api/reading/7/page/0',
      '/api/reading/7/page/1',
    ])
    expect(images[0]?.getAttribute('alt')).toBe('Page 1')
  })

  it('asks for the next page when the reader turns', () => {
    const onTurn = vi.fn()
    render(
      <FixedLayoutSpread
        title="كتاب"
        pages={pages}
        index={0}
        direction="ltr"
        srcFor={(page) => `/api/reading/7/page/${page.index}`}
        onTurn={onTurn}
        labels={labels}
        showHeader={false}
      />,
    )
    fireEvent.click(screen.getByLabelText('Next page'))
    expect(onTurn).toHaveBeenCalledWith('next')
  })
})

describe("a fixed book's settings sheet", () => {
  const base = {
    open: true,
    onClose: () => {},
    direction: 'rtl' as const,
    settings: DEFAULT_READER_SETTINGS,
    directionPreference: 'auto' as const,
    fonts: [{ id: 'amiri', label: 'Amiri' }],
    onFont: () => {},
    onSize: () => {},
    onLineHeight: () => {},
    onDirection: () => {},
    labels: {
      title: 'Reader settings',
      font: 'Font',
      size: 'Text size',
      lineHeight: (value: string) => `Line spacing ${value}`,
      direction: 'Reading direction',
      directionChoices: { auto: 'Follow the book', rtl: 'Right to left', ltr: 'Left to right' },
      directionNote: 'Follow the book uses the language the book is written in.',
      savedEverywhere: 'Your font, size, spacing and place are saved.',
    },
  }

  it('says why the text controls do not apply instead of showing them', () => {
    render(
      <ReaderSettingsSheet
        {...base}
        typeControls={false}
        note="This book is made of finished pages."
        savedNote="Your direction and your place are saved."
      />,
    )
    expect(screen.getByRole('note').textContent).toContain('This book is made of finished pages.')
    expect(screen.queryByText('Font')).toBeNull()
    expect(screen.queryByText('Text size')).toBeNull()
    expect(screen.getByText('Right to left')).toBeTruthy()
    expect(screen.getByText('Your direction and your place are saved.')).toBeTruthy()
  })

  it('keeps the text controls for a reflowed book', () => {
    render(<ReaderSettingsSheet {...base} />)
    expect(screen.getByText('Font')).toBeTruthy()
    expect(screen.getByText('Text size')).toBeTruthy()
    expect(screen.getByText('Your font, size, spacing and place are saved.')).toBeTruthy()
  })
})
