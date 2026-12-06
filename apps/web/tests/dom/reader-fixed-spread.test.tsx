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
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { ar as ar_l11_template_builder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder.ar'
import { en as en_s5_reading_welcome } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-welcome'
import { en as en_l6d_reading_studio } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'

afterEach(cleanup)

const pages = [
  { index: 0, href: 'p0.jpg', text: null },
  { index: 1, href: 'p1.jpg', text: 'تمرين' },
  { index: 2, href: 'p2.jpg', text: null },
]

const labels = {
  next: en_l6_learning_capture['l6.reader.next'],
  previous: en_l6_learning_capture['l6.reader.previous'],
  contents: en_l6_learning_capture['l6.reader.pane.contents'],
  settings: en_l6_learning_capture['l6.reader.settings'],
  direction: en_legacy['settings.language.direction.rtl'],
  spreadSingle: en_l6_learning_capture['l6.reader.flow.page'],
  spreadDouble: en_l6d_reading_studio['l6d.layout.spread'],
  pageFirst: en_l6_learning_capture['l6.reader.page.first'],
  pageSecond: en_l6_learning_capture['l6.reader.page.second'],
  pageAlone: en_l6_learning_capture['l6.reader.page.alone'],
  pageAlt: (number: number) => `Page ${number}`,
  zoomReset: en_l6_learning_capture['l6.reader.zoom.reset'],
  zoomLevel: (percent: number) => `Zoom ${percent}%`,
  zoomIn: en_legacy['vault.canvas.zoomIn'],
  zoomOut: en_legacy['vault.canvas.zoomOut'],
}

describe('a fixed-layout spread', () => {
  it('draws the page and its neighbour, right page first in a right-to-left book', () => {
    const { container } = render(
      <FixedLayoutSpread
        title={ar_l11_template_builder['template.prop.icon.book']}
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
        title={ar_l11_template_builder['template.prop.icon.book']}
        pages={pages}
        index={0}
        direction="ltr"
        srcFor={(page) => `/api/reading/7/page/${page.index}`}
        onTurn={onTurn}
        labels={labels}
        showHeader={false}
      />,
    )
    fireEvent.click(screen.getByLabelText(en_l6_learning_capture['l6.reader.next']))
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
    fonts: [{ id: 'amiri', label: en_l6_learning_capture['l6.arabicFonts.amiri'] }],
    onFont: () => {},
    onSize: () => {},
    onLineHeight: () => {},
    onDirection: () => {},
    labels: {
      title: en_l6_learning_capture['l6.reader.settings'],
      font: en_l6_learning_capture['l6.reader.font'],
      size: en_s5_reading_welcome['wlc.a11y.size'],
      lineHeight: (value: string) => `Line spacing ${value}`,
      direction: en_l6_learning_capture['l6.reader.direction'],
      directionChoices: {
        auto: en_l6_learning_capture['l6.reader.directionChoice.auto'],
        rtl: en_legacy['settings.language.direction.rtl'],
        ltr: en_legacy['settings.language.direction.ltr'],
      },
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
    expect(screen.queryByText(en_l6_learning_capture['l6.reader.font'])).toBeNull()
    expect(screen.queryByText(en_s5_reading_welcome['wlc.a11y.size'])).toBeNull()
    expect(screen.getByText(en_legacy['settings.language.direction.rtl'])).toBeTruthy()
    expect(screen.getByText('Your direction and your place are saved.')).toBeTruthy()
  })

  it('keeps the text controls for a reflowed book', () => {
    render(<ReaderSettingsSheet {...base} />)
    expect(screen.getByText(en_l6_learning_capture['l6.reader.font'])).toBeTruthy()
    expect(screen.getByText(en_s5_reading_welcome['wlc.a11y.size'])).toBeTruthy()
    expect(screen.getByText('Your font, size, spacing and place are saved.')).toBeTruthy()
  })
})
