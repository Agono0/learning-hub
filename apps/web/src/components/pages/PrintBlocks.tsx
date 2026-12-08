'use client'
// Motion: print-only renderer, nothing on a sheet animates, so it registers no @/motion surface.
/**
 * A page on paper, built from its blocks (DSG-9500..DSG-9504).
 *
 * The sheet is the same block tree the canvas shows, not a second rendering of the Markdown: a
 * block hidden from the page is hidden from paper, a block keeps its own order and its children
 * stay under it, and a short block is marked so a break never splits it. `print-sheet` decides all
 * of that; this file only draws what it returns, with `print:` classes so the browser's own dialog
 * is still the only export step.
 */
import React from 'react'
import { toPlainText, type Block } from '@learning-hub/core/blocks/index'
import { counterProps, linkRowsProps, stepsProps } from '@learning-hub/core/blocks/designer-page'
import { counterView } from '@learning-hub/core/blocks/counter'
import { formatDay } from '@learning-hub/core/blocks/date'
import { linkListView } from '@learning-hub/core/blocks/link-list'
import { stepPrintLines } from '@learning-hub/core/blocks/steps'
import { printSheetBlocks, type PrintSheetBlock } from '@learning-hub/core/pages/index'
import { safeBookmarkUrl, bookmarkHost } from '@learning-hub/core/blocks/bookmark'
import { resolveEmbed } from '@learning-hub/core/blocks/embeds'
import { cleanTabLabel } from '@learning-hub/core/blocks/tabs'
import { safeMediaSrc } from '@learning-hub/core/blocks/media'
import { formatSize } from '@learning-hub/core/i18n/format-options'
import { Equation } from '@/ui/Equation'

function words(block: Block): string {
  return toPlainText(block.text)
}

function BlockBody({
  block,
  locale,
  place,
  t,
}: {
  block: Block
  locale: string
  place: number
  t: (key: string) => string
}) {
  const text = words(block)
  const level =
    typeof block.props.level === 'number' ? Math.min(Math.max(block.props.level, 1), 6) : 1
  switch (block.type) {
    case 'heading': {
      const Tag = `h${level}` as unknown as 'h2'
      return (
        <Tag className="mt-4 mb-1 font-semibold" dir="auto">
          {text}
        </Tag>
      )
    }
    case 'divider':
      return <hr className="my-3 border-neutral-400" />
    case 'code':
      return (
        <pre
          className="my-2 overflow-x-auto whitespace-pre-wrap rounded border border-neutral-300 p-2 text-xs"
          dir="ltr"
        >
          <code>{text}</code>
        </pre>
      )
    case 'quote':
      return (
        <blockquote className="my-2 border-s-2 ps-3 italic" dir="auto">
          {text}
        </blockquote>
      )
    case 'callout':
      return (
        <aside className="my-2 rounded border border-neutral-400 p-2" dir="auto">
          {text}
        </aside>
      )
    case 'bulleted_list_item':
      // The bullet is drawn here rather than left to `list-style-type` on a paragraph: a CSS marker
      // on a `p` is placed by the element's own direction, so a `dir="auto"` item whose first
      // strong character is Latin put its bullet at the left end of an Arabic sheet, and current
      // Chrome paints no outside marker for a non-list element at all. An element at the row's
      // inline start follows the sheet's direction (RTL puts it on the right) and always paints;
      // the words keep `dir="auto"` so a mixed item still reads in its own direction.
      return (
        <p className="my-0.5 flex items-start gap-2 ps-6">
          <span aria-hidden="true" className="shrink-0">
            {'\u2022'}
          </span>
          <span dir="auto">{text}</span>
        </p>
      )
    case 'numbered_list_item':
      // The number is the item's place in its run of numbered items: each block is its own
      // paragraph on the sheet, so a CSS counter would number every item 1.
      return (
        <p className="my-0.5 flex items-start gap-2 ps-6">
          <span aria-hidden="true" className="shrink-0 tabular-nums">
            {`${place > 0 ? place : 1}.`}
          </span>
          <span dir="auto">{text}</span>
        </p>
      )
    case 'to_do':
      return (
        <p className="my-0.5 flex items-start gap-2">
          <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              className="mt-1 shrink-0"
              checked={block.props.checked === true}
              readOnly
              aria-hidden
            />
          </label>
          {/* A real space, so the box never touches the first letter when no stylesheet says so. */}
          <span dir="auto">
            {'\u00A0'}
            {text}
          </span>
        </p>
      )
    case 'checklist':
      // The list's own line is a label, not an item: its items are the children under it.
      return text.length > 0 ? (
        <p className="my-1 font-medium" dir="auto">
          {text}
        </p>
      ) : null
    case 'image': {
      const src = typeof block.props.src === 'string' ? block.props.src : null
      if (!src) return null
      const alt = typeof block.props.alt === 'string' ? block.props.alt : ''
      return <img src={src} alt={alt} className="my-2 max-w-full" />
    }
    case 'table': {
      const raw = block.props.cells
      const rows = Array.isArray(raw)
        ? raw.filter((row): row is unknown[] => Array.isArray(row))
        : []
      if (rows.length === 0) return null
      const headerRow = block.props.headerRow !== false
      const headerCol = block.props.headerCol === true
      return (
        <table className="my-2 w-full border-collapse text-xs">
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => {
                  const head = (headerRow && r === 0) || (headerCol && c === 0)
                  const Tag = (head ? 'th' : 'td') as 'td'
                  return (
                    <Tag
                      key={c}
                      dir="auto"
                      className={`border border-neutral-400 px-1 py-0.5 text-start ${
                        head ? 'font-semibold' : ''
                      }`}
                    >
                      {String(cell ?? '')}
                    </Tag>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )
    }
    case 'equation':
      return (
        <div className="my-2">
          <Equation tex={typeof block.props.tex === 'string' ? block.props.tex : ''} />
        </div>
      )
    case 'toggle':
      return (
        <p className="my-1 font-medium" dir="auto">
          {text}
        </p>
      )
    case 'flashcard': {
      const raw = block.props.cards
      const cards = Array.isArray(raw)
        ? raw.filter(
            (card): card is Record<string, unknown> =>
              typeof card === 'object' && card !== null && card.archived !== true,
          )
        : []
      if (cards.length === 0) return null
      return (
        <ul className="my-1 space-y-1 text-sm">
          {cards.map((card, i) => (
            <li
              key={String(card.id ?? i)}
              className="rounded border border-dashed border-neutral-400 p-1"
            >
              <p dir="auto" className="font-medium">
                {String(card.front ?? '')}
              </p>
              <p dir="auto">{String(card.back ?? '')}</p>
            </li>
          ))}
        </ul>
      )
    }
    case 'counter': {
      // One number the person steps themselves, and its own label, on paper (DSG-13900..13904).
      const view = counterView(counterProps(block), locale)
      return (
        <p className="my-2 flex items-baseline" dir="auto">
          <span className="text-lg font-semibold tabular-nums">{view.text}</span>
          {/* A real space between the number and its label, with or without a stylesheet. */}
          {view.label ? (
            <span className="text-sm">
              {'\u00A0'}
              {view.label}
            </span>
          ) : null}
        </p>
      )
    }
    case 'date': {
      // One day in the page's language, no time of day (DSG-14300); an empty block prints nothing.
      const day = typeof block.props.day === 'string' ? formatDay(block.props.day, locale) : null
      if (!day) return null
      return (
        <p className="my-1" dir="auto">
          {day}
        </p>
      )
    }
    case 'steps': {
      // Numbered by place, done marks kept, an empty step left out (DSG-15103).
      const lines = stepPrintLines(stepsProps(block), locale)
      if (lines.length === 0) return null
      return (
        <ol className="my-2 list-decimal space-y-1 ps-6">
          {lines.map((line, i) => (
            <li key={i} dir="auto" className={line.done ? 'line-through opacity-70' : undefined}>
              {line.text}
            </li>
          ))}
        </ol>
      )
    }
    case 'links': {
      // Each row keeps its name and its address; paper opens nothing (DSG-14003).
      const rows = linkListView(linkRowsProps(block)).rows.filter(
        (row) => row.label.length > 0 || row.address.length > 0,
      )
      if (rows.length === 0) return null
      return (
        <ul className="my-2 space-y-1 text-sm">
          {rows.map((row, i) => (
            <li key={i}>
              <span dir="auto" className="font-medium">
                {row.label}
              </span>
              {/* The address keeps its own line, so a printed row never reads as one long word. */}
              {row.address.trim() !== row.label.trim() ? (
                <div dir="ltr" className="text-xs opacity-70">
                  {row.address}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )
    }
    case 'column_list':
    case 'column':
      // Columns print stacked in reading order: the sheet draws their children under them.
      return null
    case 'tabs':
      // Print shows every tab expanded (BLK-270): each tab prints its label, then its blocks.
      return null
    case 'tab': {
      const label = cleanTabLabel(block.props.label)
      return label ? (
        <h3 className="mt-2 text-base font-semibold" dir="auto">
          {label}
        </h3>
      ) : null
    }
    case 'embed': {
      // Paper cannot play a frame: it prints the provider and the address.
      const raw = typeof block.props.url === 'string' ? block.props.url : ''
      const target = resolveEmbed(raw)
      const url = target ? target.url : safeBookmarkUrl(raw)
      if (!url) return null
      return (
        <p className="my-1" dir="auto">
          {target ? target.provider : bookmarkHost(url)}
          {'\u00A0'}
          <bdi dir="ltr" className="text-xs">
            {url}
          </bdi>
        </p>
      )
    }
    case 'bookmark': {
      const url = typeof block.props.url === 'string' ? safeBookmarkUrl(block.props.url) : null
      if (!url) return null
      const title = typeof block.props.title === 'string' ? block.props.title.trim() : ''
      return (
        <p className="my-1" dir="auto">
          {title || bookmarkHost(url)}
          {'\u00A0'}
          <bdi dir="ltr" className="text-xs">
            {url}
          </bdi>
        </p>
      )
    }
    case 'video':
    case 'audio':
    case 'pdf':
    case 'file': {
      // Paper cannot play or open anything: it prints what the block is called, its size and,
      // for a web address, the address, so a reader can find it again.
      const src = typeof block.props.src === 'string' ? safeMediaSrc(block.props.src) : null
      if (!src) return null
      const name =
        typeof block.props.name === 'string' && block.props.name.trim() !== ''
          ? block.props.name.trim()
          : (src.split('/').pop() ?? src)
      const caption = typeof block.props.caption === 'string' ? block.props.caption.trim() : ''
      return (
        <p className="my-1" dir="auto">
          {caption || name}
          {typeof block.props.size === 'number' ? ` (${formatSize(block.props.size, locale)})` : ''}
          {/^https?:/i.test(src) ? (
            <>
              {'\u00A0'}
              <bdi dir="ltr" className="text-xs">
                {src}
              </bdi>
            </>
          ) : null}
        </p>
      )
    }
    case 'card_embed': {
      // The block points at a card by id and holds no text of its own, so a printed sheet cannot
      // resolve the id: the author's own words win when they exist, and when they do not the sheet
      // says a card belongs here instead of printing a gap (the same line the public reader uses).
      const shown =
        typeof block.props.displayText === 'string' ? block.props.displayText.trim() : ''
      // The author's words keep the small dashed box they printed in before (KNW-320); only the
      // empty case reads as the plain missing-card line.
      if (shown !== '') {
        return (
          <p
            dir="auto"
            className="my-1 rounded border border-dashed border-neutral-400 p-1 text-sm"
          >
            {shown}
          </p>
        )
      }
      return (
        <p className="my-1 whitespace-pre-wrap" dir="auto">
          {t('publish.reader.cardEmbedMissing')}
        </p>
      )
    }
    default:
      return (
        <p className="my-1 whitespace-pre-wrap" dir="auto">
          {text}
        </p>
      )
  }
}

function SheetBlocks({
  sheet,
  locale,
  t,
}: {
  sheet: readonly PrintSheetBlock[]
  locale: string
  t: (key: string) => string
}) {
  // A numbered item's number counts the run it belongs to, not the block's place among all its
  // siblings: a list that follows a paragraph starts at 1, the way it reads on the canvas.
  let run = 0
  const places = sheet.map((entry) => {
    run = entry.block.type === 'numbered_list_item' ? run + 1 : 0
    return run
  })
  return (
    <>
      {sheet.map((entry, index) => (
        <div
          key={entry.block.id}
          data-print-block={entry.block.id}
          data-print-surface={entry.surface}
          // A block up to the short line count is kept whole across a sheet break (DSG-9501.1).
          className={entry.short ? 'break-inside-avoid' : undefined}
        >
          <BlockBody block={entry.block} locale={locale} place={places[index] ?? 0} t={t} />
          {entry.children.length > 0 ? (
            <div className="ps-4">
              <SheetBlocks sheet={entry.children} locale={locale} t={t} />
            </div>
          ) : null}
        </div>
      ))}
    </>
  )
}

/** One page's printed body: visible blocks in their own order, nothing invented. */
export function PrintBlocks({
  blocks,
  locale,
  t,
}: {
  blocks: readonly Block[]
  locale: string
  /** The page's own translator, passed down rather than built here: one translator per tree. */
  t: (key: string) => string
}) {
  const sheet = printSheetBlocks(blocks)
  if (sheet.length === 0) return null
  return (
    <div data-testid="print-blocks">
      <SheetBlocks sheet={sheet} locale={locale} t={t} />
    </div>
  )
}
