'use client'

/**
 * The deck sheet (spec 10.104 PRK-001, spec 25 PLAT-250/PLAT-253/PLAT-637): a deck's cards as a
 * sheet of paper, front and back, with a quiet header line and a page number, and nothing else. No
 * navigation, no account chrome, no tracking: paper has no use for any of them.
 *
 * It is one of the two sheets `/print` draws. The route reads the URL once
 * (`@learning-hub/core/print-route`) and hands the request down, so the address that asks for this
 * sheet is parsed in one place and the switch beside it builds the same href the route reads.
 *
 * The sheet is paginated before it is drawn. Every card face is measured once at the width it will
 * print at, `@learning-hub/core/cards/print-sheet` packs those heights into pages of the chosen
 * paper, and this page draws exactly those pages. That is what gives a printed deck its repeated
 * header line, its page numbers and its intact cards: a browser laying out one long grid can do
 * none of those, and in the duplex layout it also let the backs drift away from the fronts after
 * the first page, so a flipped stack stopped matching.
 *
 * Paper follows the interface language (A4 outside the countries that print Letter, PLAT-637 rule
 * 3), the page mirrors for Arabic (PLAT-250), print is always a light surface (PLAT-253 rule 4),
 * and a card too tall for one page prints on a page of its own rather than being cut in half.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  isPrintLayout,
  printCard,
  printHeader,
  type PrintLayout,
} from '@learning-hub/core/cards/print'
import {
  planSheetRows,
  sheetCoverage,
  sheetCss,
  sheetGeometry,
  sheetRowHeights,
  sheetRows,
  sheetSections,
  mmFromPx,
} from '@learning-hub/core/cards/print-sheet'
import type { PrintRouteRequest } from '@learning-hub/core/print-route'
import { defaultPaperSize } from '@learning-hub/core/platform-print/layout'
import { planSheetExport } from '@learning-hub/core/cards/print-export'
import { DeckSheet, SheetFace } from '@/components/decks/DeckSheet'
import { SheetExportRange } from '@/components/decks/SheetExportRange'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { createAppTranslator } from '@/lib/app-translator'

interface CardRow {
  id: number
  type: string
  content: unknown
}

/** Cards read per request; the route caps a single read at 500 rows. */
const CARD_PAGE_SIZE = 500

/**
 * A deck larger than this is not read in full: the sheet stops at `SHEET_MAX_CARDS` and its header
 * says so, which is the one place a learner can still find out that the deck holds more.
 */
const CARD_READ_CEILING = 5000

/** How long to wait for a face's image before measuring it as it stands. */
const IMAGE_SETTLE_MS = 2000

const toolButton =
  'min-h-9 rounded border border-neutral-300 px-2 py-1 text-sm dark:border-neutral-600'
const toolButtonOn = 'border-neutral-900 dark:border-neutral-100'

export function PrintDeckSheet({ request }: { request: PrintRouteRequest }) {
  const locale = useStoredSetting<string>('language.locale')
  // The sheet's numbers go through the app's number formatter with the reader's numeral preference
  // (DSG-2803 rule 4), so the sheet follows the digit convention instead of deciding one.
  const numerals = useStoredSetting<string>('language.numerals')
  const t = useMemo(
    () => createAppTranslator(locale, numerals, { grouping: true }),
    [locale, numerals],
  )
  const [cards, setCards] = useState<CardRow[] | null>(null)
  const [deckName, setDeckName] = useState<string | null>(null)
  const [layout, setLayout] = useState<PrintLayout>(() =>
    isPrintLayout(request.layout) ? request.layout : 'pairs',
  )
  // Empty fields mean the whole document, so a sheet nobody narrowed prints as it always did.
  const [rangeFrom, setRangeFrom] = useState('')
  const [rangeTo, setRangeTo] = useState('')
  const [error, setError] = useState<string | null>(null)
  // PRK-002: a deck that came from a channel which forbids re-export does not print as a sheet
  // either, because the sheet is the same deck leaving as paper.
  const [refused, setRefused] = useState(false)
  // Bumped by the retry control so the load effect runs again.
  const [attempt, setAttempt] = useState(0)
  const [rowHeights, setRowHeights] = useState<number[] | null>(null)
  const measureRef = useRef<HTMLDivElement | null>(null)

  const { deckId, tags, state } = request

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    const load = async () => {
      try {
        const query: Record<string, string> = {}
        if (deckId) query.deckId = deckId
        if (tags) query.tags = tags
        if (state) query.state = state
        // Every card of the selection, not just the first page: the route stops at 500 rows a
        // read, and a deck printed short of its last cards is worse than one that will not print.
        const all: CardRow[] = []
        for (let offset = 0; offset < CARD_READ_CEILING; offset += CARD_PAGE_SIZE) {
          const res = await apiGet<{ cards: CardRow[] }>('/api/cards', {
            ...query,
            limit: CARD_PAGE_SIZE,
            offset,
          })
          all.push(...res.cards)
          if (res.cards.length < CARD_PAGE_SIZE) break
        }
        setCards(all)
        if (deckId) {
          const decksRes = await apiGet<{
            decks: { id: number; name: string; exportable?: boolean | null }[]
          }>('/api/decks')
          const found = decksRes.decks.find((deck) => String(deck.id) === deckId)
          setDeckName(found?.name ?? null)
          // PRK-002: the flag is the deck's, not this sheet's, so both the export API and the print
          // view read one answer. A null flag is an older row and prints as it always did.
          setRefused(found?.exportable === false)
        }
      } catch {
        setError(t.t('l11b.print.err'))
      }
    }
    void load()
  }, [deckId, tags, state, t, attempt])

  const paper = useMemo(() => defaultPaperSize(locale), [locale])
  const geometry = useMemo(() => sheetGeometry(paper), [paper])
  const coverage = useMemo(() => sheetCoverage(cards?.length ?? 0), [cards])
  const printed = useMemo(
    () => (cards ?? []).slice(0, coverage.printedCards).map(printCard),
    [cards, coverage.printedCards],
  )
  const rows = useMemo(() => sheetRows(printed.length, layout), [printed.length, layout])

  // Measure each face at the width it will print at, then pack the rows into pages. An image is
  // part of a face's height, so measuring waits for the images to load or fail first.
  useEffect(() => {
    const container = measureRef.current
    if (!container || printed.length === 0) {
      setRowHeights([])
      return
    }
    let alive = true
    const measure = () => {
      if (!alive || !measureRef.current) return
      const cells = Array.from(measureRef.current.children) as HTMLElement[]
      const heightOf = (index: number) =>
        mmFromPx(cells[index]?.getBoundingClientRect().height ?? 0)
      const fronts = printed.map((_, index) => heightOf(index * 2))
      const backs = printed.map((_, index) => heightOf(index * 2 + 1))
      setRowHeights(sheetRowHeights(fronts, backs, layout))
    }
    const images = Array.from(container.querySelectorAll('img'))
    const settled = images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) resolve()
          image.addEventListener('load', () => resolve(), { once: true })
          image.addEventListener('error', () => resolve(), { once: true })
        }),
    )
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, IMAGE_SETTLE_MS))
    void Promise.race([Promise.all(settled), timeout]).then(() => {
      if (alive) requestAnimationFrame(measure)
    })
    return () => {
      alive = false
    }
  }, [printed, layout, geometry.cellWidthMm])

  const plan = useMemo(
    () => (rowHeights ? planSheetRows(rowHeights, geometry.bodyHeightMm) : null),
    [rowHeights, geometry.bodyHeightMm],
  )
  const sections = useMemo(() => (plan ? sheetSections(plan, layout) : []), [plan, layout])
  // The sheets this export carries: the whole document unless the reader narrowed it, and none
  // while the range they typed is not on the document (PLAT-640 rule 2).
  const exportPlan = useMemo(
    () => planSheetExport(sections.length, rangeFrom, rangeTo),
    [sections.length, rangeFrom, rangeTo],
  )
  const exportedSections = useMemo(
    () => (exportPlan.valid ? sections.slice(exportPlan.from - 1, exportPlan.to) : sections),
    [sections, exportPlan],
  )

  const header = useMemo(() => {
    const parts = printHeader({
      deckName,
      filter: tags ?? (state ? `state ${state}` : null),
      count: printed.length,
      date: new Date().toISOString().slice(0, 10),
    })
    if (coverage.notice) parts.splice(parts.length - 1, 0, coverage.notice)
    if (plan && plan.tallRows.length > 0) {
      parts.splice(parts.length - 1, 0, {
        key: 'l11b.print.longcard',
        values: { count: plan.tallRows.length },
      })
    }
    return parts
  }, [deckName, tags, state, printed.length, coverage.notice, plan])

  // A saved PDF takes its name from the document title, so the file is named after the deck
  // instead of after the route. Both Ctrl+P and the button below go through beforeprint.
  useEffect(() => {
    const narrowed =
      exportPlan.valid && exportPlan.sheets !== sections.length
        ? ` · ${exportPlan.from}-${exportPlan.to}`
        : ''
    const next = deckName ? `${deckName} · ${printed.length}${narrowed}` : t.t('l11b.print.menu')
    let previous = ''
    const apply = () => {
      previous = document.title
      document.title = next
    }
    const restore = () => {
      if (previous) document.title = previous
    }
    window.addEventListener('beforeprint', apply)
    window.addEventListener('afterprint', restore)
    return () => {
      window.removeEventListener('beforeprint', apply)
      window.removeEventListener('afterprint', restore)
    }
  }, [deckName, printed.length, exportPlan, sections.length, t])

  const recoveryControls = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="btn-ghost border border-neutral-700 px-3 py-2 text-sm rounded-lg"
        onClick={() => {
          setError(null)
          setAttempt((n) => n + 1)
        }}
      >
        {t.t('a11.weakness.retry')}
      </button>
      <button
        type="button"
        className="btn-ghost border border-neutral-700 px-3 py-2 text-sm rounded-lg"
        onClick={() => window.history.back()}
      >
        {t.t('nav.history.back')}
      </button>
    </div>
  )
  if (error) {
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-neutral-700 dark:text-neutral-200">{error}</p>
        {recoveryControls}
      </div>
    )
  }
  if (refused) {
    return (
      <div className="mx-auto max-w-2xl space-y-3 p-6 print:hidden">
        <p className="text-sm text-neutral-700 dark:text-neutral-200">
          {t.t('l11b.print.refused')}
        </p>
        {recoveryControls}
      </div>
    )
  }
  if (!cards) return null

  return (
    <div className="mx-auto max-w-[240mm] p-4 print:max-w-none print:p-0">
      {/* The controls are the only thing on the screen that is not paper. */}
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <h1 className="w-full text-2xl font-semibold">{t.t('l11b.print.menu')}</h1>
        <button
          type="button"
          aria-pressed={layout === 'pairs'}
          className={`${toolButton} ${layout === 'pairs' ? toolButtonOn : ''}`}
          onClick={() => setLayout('pairs')}
        >
          {t.t('l11b.print.layout.pairs')}
        </button>
        <button
          type="button"
          aria-pressed={layout === 'duplex'}
          className={`${toolButton} ${layout === 'duplex' ? toolButtonOn : ''}`}
          onClick={() => setLayout('duplex')}
        >
          {t.t('l11b.print.layout.duplex')}
        </button>
        <SheetExportRange
          total={sections.length}
          from={rangeFrom}
          to={rangeTo}
          plan={exportPlan}
          onFrom={setRangeFrom}
          onTo={setRangeTo}
          onPrint={() => window.print()}
          t={t.t}
        />
        {exportedSections.length > 0 ? (
          <span className="text-xs text-neutral-600 dark:text-neutral-300">
            {t.t('l11b.print.sheet', {
              pages: exportedSections.length,
              paper: paper === 'a4' ? 'A4' : 'Letter',
            })}
          </span>
        ) : null}
      </div>

      {printed.length === 0 ? (
        <p className="text-sm text-neutral-700 dark:text-neutral-200">{t.t('l11b.print.empty')}</p>
      ) : sections.length === 0 ? null : (
        <DeckSheet
          sections={exportedSections}
          rows={rows}
          cards={printed}
          header={header}
          t={t.t}
          dir={t.dir}
          css={sheetCss(geometry)}
        />
      )}

      {/* Measuring box: the same cells, at the print width, off the screen and off the paper. */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="lh-sheet-measure print:hidden"
        style={{
          position: 'absolute',
          insetInlineStart: '-10000px',
          top: 0,
          width: `${geometry.cellWidthMm}mm`,
        }}
      >
        {printed.map((card) => (
          <React.Fragment key={card.id}>
            <SheetFace face={card.front} alt={card.front.text} t={t.t} />
            <SheetFace face={card.back} alt={card.back.text} t={t.t} />
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}
