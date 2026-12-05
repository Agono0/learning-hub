/**
 * The print route's own surfaces for scripts/browser-render.mjs: the sheet a person prints, and the
 * block renderer that draws a page body on paper.
 *
 * Two doors, because the route has two: `/print?pageId=` draws `PagePrintSheet` (markdown planned
 * into blocks), and a page that holds blocks is drawn by `PrintBlocks`. Both are the real
 * components and the sheet's stylesheet is the real generator, so a step here reads the paper a
 * person's printer gets rather than a second drawing of it.
 *
 * The switch row is mounted with them because it is the one piece of the route that is a screen
 * control: it has to be visible on screen and gone on paper (PRK-001 rule 1).
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { pageSheetCss, type PageSheetArticle } from '@learning-hub/core/pages/print-sheet'
import { printRouteRequest } from '@learning-hub/core/print-route'
import { PagePrintSheet } from '../../../src/components/pages/PagePrintSheet'
import { PrintBlocks } from '../../../src/components/pages/PrintBlocks'
import { PrintSheetSwitch } from '../../../src/components/print/PrintSheetSwitch'

export interface PrintFixture {
  title: string
  address: string
  dir: 'ltr' | 'rtl'
  /** The translated "page n of m" pattern the sheet's footer uses. */
  pattern: string
  markdown: string
}

export interface BlockFixture {
  dir: 'ltr' | 'rtl'
  /** One body row per entry, in the order a person reads them. */
  rows: { type: string; text: string }[]
}

const root = createRoot(document.getElementById('root')!)

/** A page of markdown as paper, with the switch row the route puts above it. */
;(window as unknown as { renderSheet: (fixture: PrintFixture) => void }).renderSheet = (
  fixture,
) => {
  const article: PageSheetArticle = { address: fixture.address, dir: fixture.dir }
  document.documentElement.dir = fixture.dir
  document.documentElement.lang = fixture.dir === 'rtl' ? 'ar' : 'en'
  root.render(
    <>
      <style>{pageSheetCss([article], { pattern: fixture.pattern })}</style>
      <div data-testid="print-route">
        <PrintSheetSwitch request={printRouteRequest('?pageId=p1')} />
        <PagePrintSheet
          index={0}
          title={fixture.title}
          address={fixture.address}
          dir={fixture.dir}
          markdown={fixture.markdown}
        />
      </div>
    </>,
  )
}

/** A page body built from blocks, the way the block renderer puts one on paper. */
;(window as unknown as { renderBlocks: (fixture: BlockFixture) => void }).renderBlocks = (
  fixture,
) => {
  document.documentElement.dir = fixture.dir
  document.documentElement.lang = fixture.dir === 'rtl' ? 'ar' : 'en'
  const blocks = fixture.rows.map((row, index) => ({
    id: `b${index}`,
    pageId: 'fixture',
    parentId: null,
    type: row.type,
    props: {},
    text: row.text.length > 0 ? [{ t: row.text }] : [],
    position: `a${String(index).padStart(2, '0')}`,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  }))
  root.render(
    <article className="lh-psheet lh-psheet--0" dir={fixture.dir} data-testid="print-sheet">
      <PrintBlocks
        blocks={blocks as never}
        locale={fixture.dir === 'rtl' ? 'ar' : 'en'}
        t={(key: string) => (key === 'publish.reader.cardEmbedMissing' ? 'Card embed' : key)}
      />
    </article>,
  )
}

// The harness waits for something visible inside #root before the first step.
root.render(<p>ready</p>)
