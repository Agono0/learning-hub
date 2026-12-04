/**
 * A page on paper (`PagePrintSheet`) for scripts/browser-render.mjs, with the sheet's own stylesheet.
 *
 * The sheet is the real component and the stylesheet is the real generator: what a step here reads is
 * the paper a person's printer gets, not a second drawing of it. Exposes `window.renderSheet(fixture)`
 * so a spec can print an English page and an Arabic one and read the break rules back from Chromium,
 * which is the only place they can be read - a DOM test can see the classes and the CSS text, but not
 * that a block actually stayed on one sheet.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { pageSheetCss, type PageSheetArticle } from '@learning-hub/core/pages/print-sheet'
import { PagePrintSheet } from '../../../src/components/pages/PagePrintSheet'

export interface SheetFixture {
  title: string
  address: string
  dir: 'ltr' | 'rtl'
  markdown: string
  /** The translated "page n of m" pattern the sheet's footer uses. */
  pattern: string
}

const root = createRoot(document.getElementById('root')!)

;(window as unknown as { renderSheet: (fixture: SheetFixture) => void }).renderSheet = (
  fixture,
) => {
  const article: PageSheetArticle = { address: fixture.address, dir: fixture.dir }
  root.render(
    <>
      <style>{pageSheetCss([article], { pattern: fixture.pattern })}</style>
      <PagePrintSheet
        index={0}
        title={fixture.title}
        address={fixture.address}
        dir={fixture.dir}
        markdown={fixture.markdown}
      />
    </>,
  )
}

// The harness waits for something visible inside #root before the first step.
root.render(<p>ready</p>)
