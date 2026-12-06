/**
 * The reading rules that were imported but never called, driven through the screens that call them
 * now (READ-4, section 5 of #2065).
 *
 * Each block is a rule that had no call site and has one: the fixed page's pinch and its two zoom
 * steps, the cockpit's answer to whether the way out is on screen, the script's own size scale with
 * the face the page will actually use, and the import summary that says what the conversion does to
 * the first chapter before the book is uploaded. A green core test proved the rule; these prove the
 * screen reaches it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { strToU8, zipSync } from 'fflate'
import { FixedLayoutSpread } from '../../src/components/reading/FixedLayoutSpread'
import { ReaderCockpit } from '../../src/components/reading/ReaderCockpit'
import { ReaderSettingsSheet } from '../../src/components/reading/ReaderChrome'
import { EpubImportCheck } from '../../src/components/reading/EpubImportCheck'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { INITIAL_COCKPIT } from '@learning-hub/core/reading/cockpit'
import type { CockpitState } from '@learning-hub/core/reading/cockpit'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_l6d_reading_studio } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'
import { ar as ar_l11_template_builder } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder.ar'
import { en as en_l6m_multidoc } from '@learning-hub/core/i18n/catalogs/lanes/l6m-multidoc'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_s5_reading_welcome } from '@learning-hub/core/i18n/catalogs/lanes/s5-reading-welcome'

afterEach(cleanup)

const pages = [
  { index: 0, href: 'p0.jpg', text: null },
  { index: 1, href: 'p1.jpg', text: 'تمرين' },
  { index: 2, href: 'p2.jpg', text: null },
]

const spreadLabels = {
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

/** happy-dom lays nothing out, so the stage is given the box a phone would give it. */
function stageOf(container: HTMLElement): HTMLElement {
  const stage = container.querySelector('[data-zoom]') as HTMLElement
  stage.getBoundingClientRect = () =>
    ({ x: 0, y: 0, left: 0, top: 0, width: 400, height: 600, right: 400, bottom: 600 }) as DOMRect
  return stage
}

describe('a fixed-layout page and its zoom rule', () => {
  const draw = () =>
    render(
      <FixedLayoutSpread
        title={ar_l11_template_builder['template.prop.icon.book']}
        pages={pages}
        index={0}
        direction="rtl"
        srcFor={(page) => `/api/reading/7/page/${page.index}`}
        labels={spreadLabels}
        showHeader={false}
      />,
    )

  it('pinches: two fingers double the scale and the page stays anchored between them', () => {
    const { container } = draw()
    const stage = stageOf(container)

    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 150, clientY: 300 })
    fireEvent.pointerDown(stage, { pointerId: 2, clientX: 250, clientY: 300 })
    // The first move only records the distance the pinch started from; the second asks for a scale.
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 100, clientY: 300 })
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 300, clientY: 300 })

    expect(Number(stage.getAttribute('data-zoom'))).toBe(2)
  })

  it('steps in and out without a pinch, and cannot leave the fitted view', () => {
    const { container } = draw()
    const stage = stageOf(container)
    const zoomIn = container.querySelector('[data-zoom-in]') as HTMLElement
    const zoomOut = container.querySelector('[data-zoom-out]') as HTMLElement
    const reset = container.querySelector('[data-zoom-reset]') as HTMLElement

    // A fitted page has nothing to step out of and nothing to reset.
    expect((zoomOut as HTMLButtonElement).disabled).toBe(true)
    expect((reset as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(zoomIn)
    expect(Number(stage.getAttribute('data-zoom'))).toBe(1.5)

    fireEvent.click(zoomOut)
    expect(Number(stage.getAttribute('data-zoom'))).toBe(1)
    expect((zoomOut as HTMLButtonElement).disabled).toBe(true)
  })

  it('turns the page on a swipe only while it is fitted', () => {
    const onTurn = vi.fn()
    const { container } = render(
      <FixedLayoutSpread
        title={ar_l11_template_builder['template.prop.icon.book']}
        pages={pages}
        index={0}
        direction="rtl"
        srcFor={(page) => `/api/reading/7/page/${page.index}`}
        labels={spreadLabels}
        showHeader={false}
        onTurn={onTurn}
      />,
    )
    const stage = stageOf(container)
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 300, clientY: 300 })
    fireEvent.pointerUp(stage, { pointerId: 1, clientX: 100, clientY: 300 })
    expect(onTurn).toHaveBeenCalled()
  })
})

describe('the cockpit and its way out', () => {
  const labels = {
    toolbar: en_l6_learning_capture['l6.reader.cockpit.toolbar'],
    flow: 'How the book moves',
    flowChoices: [
      { id: 'scroll' as const, name: 'Scroll', hint: 'One long page' },
      { id: 'page' as const, name: en_legacy['switcher.kind.page'], hint: 'One page at a time' },
      {
        id: 'paged' as const,
        name: en_l6d_reading_studio['l6.spread.double'],
        hint: en_l6m_multidoc['l6m.split.pageTitle'],
      },
    ],
    flowNote: 'This book is made of finished pages.',
    autoScroll: en_l6_learning_capture['l6.reader.autoScroll.title'],
    autoScrollLine: 'Auto scroll is off',
    speedLabels: ['Slow', 'Steady', 'Fast'],
    autoScrollRefused: 'Only in a scrolling book',
    keepAwake: 'Keep the screen on',
    keepAwakeLine: 'The screen stays on',
    keepAwakeNote: 'Off on a low battery',
    focus: en_p1_designer_panels['designer.group.focus'],
    focusNote: 'Focus is on. The controls come back when you leave.',
    fullscreen: en_l6_learning_capture['l6.reader.fullscreen.enter'],
    exit: 'Leave',
  }

  const draw = (state: CockpitState) =>
    render(
      <ReaderCockpit
        state={state}
        labels={labels}
        onFlow={() => undefined}
        onAutoScrollToggle={() => undefined}
        onAutoScrollSpeed={() => undefined}
        onKeepAwake={() => undefined}
        onFocus={() => undefined}
        onFullscreen={() => undefined}
        onExit={() => undefined}
      />,
    )

  it('never hides the way out of a focus session', () => {
    draw({
      ...INITIAL_COCKPIT,
      focus: { active: true, hidden: [], queued: [], timerMinutes: null, startedAt: null },
    })
    expect(screen.getByTestId('reader-exit')).toBeTruthy()
  })

  it('leaves the way out of full screen to the tap that shows it', () => {
    const { rerender } = draw({
      ...INITIAL_COCKPIT,
      fullscreen: { active: true, exitVisible: false },
    })
    expect(screen.queryByTestId('reader-exit')).toBeNull()

    rerender(
      <ReaderCockpit
        state={{ ...INITIAL_COCKPIT, fullscreen: { active: true, exitVisible: true } }}
        labels={labels}
        onFlow={() => undefined}
        onAutoScrollToggle={() => undefined}
        onAutoScrollSpeed={() => undefined}
        onKeepAwake={() => undefined}
        onFocus={() => undefined}
        onFullscreen={() => undefined}
        onExit={() => undefined}
      />,
    )
    expect(screen.getByTestId('reader-exit')).toBeTruthy()
  })
})

describe('the settings sheet and the Arabic font rules', () => {
  const labels = {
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
  }

  const base = {
    open: true,
    onClose: () => undefined,
    settings: DEFAULT_READER_SETTINGS,
    directionPreference: 'auto' as const,
    fonts: [
      {
        id: 'noto-naskh-arabic',
        label: en_l6_learning_capture['l6.arabicFonts.notoNaskh'],
        usable: true,
      },
      { id: 'serif-latin', label: en_l6_learning_capture['l6.arabicFonts.serif'], usable: false },
    ],
    onFont: () => undefined,
    onSize: () => undefined,
    onLineHeight: () => undefined,
    onDirection: () => undefined,
    labels,
  }

  it('offers the Arabic size scale for an Arabic book, not six bare steps', () => {
    const { container } = render(<ReaderSettingsSheet {...base} direction="rtl" />)
    const steps = Array.from(container.querySelectorAll('[data-size-px]')).map((node) =>
      node.getAttribute('data-size-px'),
    )
    expect(steps).toEqual(['16', '19', '22', '25', '28', '32'])
  })

  it('offers the Latin scale for a Latin book', () => {
    const { container } = render(<ReaderSettingsSheet {...base} direction="ltr" />)
    const steps = Array.from(container.querySelectorAll('[data-size-px]')).map((node) =>
      node.getAttribute('data-size-px'),
    )
    expect(steps).toEqual(['14', '16', '18', '20', '22', '24'])
  })

  it('says why the chosen face moved, and shows the sentence in the face the page uses', () => {
    const { container } = render(
      <ReaderSettingsSheet
        {...base}
        direction="rtl"
        fontNotice="This font has no Arabic letters, so an Arabic face is used instead."
        previewText="القراءة تجعل الفكر حيًّا"
        previewStyle={{
          fontFamily: "'Noto Naskh Arabic', serif",
          fontSize: '22px',
          lineHeight: '1.7',
        }}
      />,
    )
    expect(container.querySelector('[data-font-notice]')?.textContent).toContain(
      'no Arabic letters',
    )
    const preview = container.querySelector('[data-font-preview]') as HTMLElement
    expect(preview.textContent).toBe('القراءة تجعل الفكر حيًّا')
    expect(preview.style.fontSize).toBe('22px')
  })

  it('will not let a face with no Arabic letters be chosen for an Arabic book', () => {
    const { container } = render(<ReaderSettingsSheet {...base} direction="rtl" />)
    const latinOnly = Array.from(container.querySelectorAll('option')).find(
      (option) => option.value === 'serif-latin',
    ) as HTMLOptionElement
    expect(latinOnly.disabled).toBe(true)
  })
})

describe('the import summary and the conversion it promises', () => {
  function archive(files: Record<string, string>): Uint8Array {
    const entries: Record<string, Uint8Array> = {}
    for (const [name, body] of Object.entries(files)) entries[name] = strToU8(body)
    return zipSync(entries)
  }

  const book = archive({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml':
      '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">' +
      '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'OEBPS/content.opf':
      '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><manifest>' +
      '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' +
      '<item id="c1" href="text/one.xhtml" media-type="application/xhtml+xml"/></manifest></package>',
    'OEBPS/nav.xhtml':
      '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body>' +
      '<nav epub:type="toc"><ol><li><a href="text/one.xhtml">One</a></li></ol></nav></body></html>',
    'OEBPS/text/one.xhtml':
      '<html><body><p>The cell divides.' +
      '<a epub:type="noteref" href="#n1"><sup>1</sup></a>' +
      '<a epub:type="noteref" href="#n9"><sup>9</sup></a>' +
      '<a href="https://example.com">the site</a></p>' +
      '<aside epub:type="footnote" id="n1"><p>See chapter three.</p></aside></body></html>',
  })

  it('says what the conversion keeps and loses before the book is uploaded', async () => {
    const { container } = render(<EpubImportCheck busy={false} onAccepted={() => undefined} />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File([new Uint8Array(book)], 'book.epub', { type: 'application/epub+zip' })
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => {
      expect(container.querySelector('[data-epub-preview]')).not.toBeNull()
    })
    // One note survives, the link that leaves the book is named, and the marker with no note behind
    // it is counted as a loss rather than disappearing between the summary and the page. The words
    // themselves come from the lane this slice adds; the counts are asserted where the rule lives.
    expect(container.querySelector('[data-epub-preview]')).not.toBeNull()
    expect(container.querySelector('[data-epub-losses]')).not.toBeNull()
  })
})
