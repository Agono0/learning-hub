/**
 * A deck on paper (`DeckSheet`) for scripts/browser-render.mjs, planned by the real sheet rules.
 *
 * The plan is the shipped one - `sheetGeometry`, `sheetRows`, `sheetRowHeights`, `planSheetRows`,
 * `sheetSections`, `sheetCss` - so a step here reads the paper the route prints rather than a second
 * layout. Only the face heights are fixtures: the route measures each face in the DOM before it
 * paginates, and a harness has no database to measure from. Exposes `window.renderDeck({count, layout})`
 * so a spec can print both layouts and read the fixed-height pages and their breaks back.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { printCard, printHeader, type PrintLayout } from '@learning-hub/core/cards/print'
import {
  planSheetRows,
  sheetCss,
  sheetGeometry,
  sheetRows,
  sheetSections,
} from '@learning-hub/core/cards/print-sheet'
import { defaultPaperSize } from '@learning-hub/core/platform-print/layout'
import { DeckSheet } from '../../../src/components/decks/DeckSheet'

/** The words a fixture card carries; enough that a face has more than one line. */
const face = (n: number) => `the past tense of write ${n}, and its second line`

/** The keys the sheet's own lines use, with the values they are given. */
const t = (key: string, values?: Record<string, string | number>): string => {
  if (key === 'l11b.print.page') return `page ${values?.page} of ${values?.total}`
  if (key === 'l11b.print.side.fronts') return `fronts · page ${values?.page} of ${values?.total}`
  if (key === 'l11b.print.side.backs') return `backs · page ${values?.page} of ${values?.total}`
  if (key === 'l11b.print.deck') return String(values?.name ?? '')
  if (key === 'l11b.print.count') return `${values?.count} cards`
  if (key === 'l11b.print.date') return `printed ${values?.date}`
  return key
}

const root = createRoot(document.getElementById('root')!)

;(
  window as unknown as { renderDeck: (input: { count: number; layout: PrintLayout }) => void }
).renderDeck = ({ count, layout }) => {
  const cards = Array.from({ length: count }, (_, i) =>
    printCard({
      id: i + 1,
      type: 'basic',
      content: { basic: { front: face(i + 1), back: 'كتب' } },
    }),
  )
  const geometry = sheetGeometry(defaultPaperSize('en'))
  const rows = sheetRows(cards.length, layout)
  // A face's height on paper, fixed for the fixture: the route measures it instead.
  const heights = rows.map(() => 30)
  const plan = planSheetRows(heights, geometry.bodyHeightMm)
  const sections = sheetSections(plan, layout)
  const header = printHeader({
    deckName: 'Biology',
    filter: null,
    count: cards.length,
    date: '2026-12-04',
  })
  root.render(
    <DeckSheet
      sections={sections}
      rows={rows}
      cards={cards}
      header={header}
      t={t}
      dir="ltr"
      css={sheetCss(geometry)}
    />,
  )
}

// The harness waits for something visible inside #root before the first step.
root.render(<p>ready</p>)
