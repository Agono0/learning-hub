'use client'
/**
 * The public reader (spec 04 PGS-294, with PGS-291 and PGS-293 behind it).
 *
 * What a visitor gets at `/p/<address>`: the page as `buildPublicView` shaped it, a light or dark
 * toggle they keep on their own device, a heading link they can copy, print, and a way to report the
 * page. Nothing here asks for an account and nothing sets a tracking cookie: the only thing stored is
 * the theme, in `localStorage`, because the spec asks for a cookie-less setting.
 *
 * The reader is a client component because the same UI ships in the desktop and mobile builds, which
 * are a static export with no server to read a database. The address is therefore fetched from the
 * public route, and the route sends `X-Robots-Tag` for crawlers that never run this code.
 */
import React from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { motionOK } from '@/lib/motion'
import { GuestBanner, GuestEndedNotice } from './GuestBanner'
import { GUEST_THEME_KEY, useGuestSession } from './use-guest-session'
import { Equation } from '@/ui/Equation'
import { counterProps, linkRowsProps, stepsProps } from '@learning-hub/core/blocks/designer-page'
import { counterView } from '@learning-hub/core/blocks/counter'
import { formatDay } from '@learning-hub/core/blocks/date'
import { linkListView } from '@learning-hub/core/blocks/link-list'
import { stepPrintLines } from '@learning-hub/core/blocks/steps'
import { safeBookmarkUrl, bookmarkHost } from '@learning-hub/core/blocks/bookmark'
import { resolveEmbed } from '@learning-hub/core/blocks/embeds'
import { cleanTabLabel } from '@learning-hub/core/blocks/tabs'
import { normalizeRatios } from '@learning-hub/core/blocks/columns'
import { formatSize } from '@learning-hub/core/i18n/format-options'
import {
  WIDGET_KIND,
  messageFor,
  publicPayloadCheck,
  publicRender,
  type PublicWidgetInput,
} from '@learning-hub/core/pages/index'
import { PageFindPanel } from '@/components/search/PageFindPanel'
import './public-lane-catalogs'

export interface ReaderSpan {
  t: string
  b?: true
  i?: true
  u?: true
  s?: true
  code?: true
  sup?: true
  sub?: true
  lang?: string
  href?: string
}

export interface ReaderBlock {
  id: string
  type: string
  props: Record<string, unknown>
  spans: ReaderSpan[]
  children: ReaderBlock[]
}

export interface ReaderView {
  title: string
  icon: string | null
  coverUrl: string | null
  properties: { key: string; label: string; value: string }[]
  blocks: ReaderBlock[]
  privateBlockCount: number
  empty: boolean
}

export interface ReaderPayload {
  page: ReaderView
  meta: { title: string; description: string; image: string | null; robots: string }
  children: { title: string; address: string }[]
  searchIndex: boolean
  updatedAt: number
  /**
   * Whether this reader is being served a guest session. False for a member: they read with their
   * own seat, so nothing is ephemeral for them and the banner would be a lie.
   */
  guest?: { allows: boolean }
  /** True when the reader holds a seat in the publishing workspace, so this is not a guest. */
  member?: boolean
}

type Theme = 'light' | 'dark'

/** A table block's cells, as stored: rows of plain strings, never a child block. */
function cellsOf(props: Record<string, unknown>): string[][] {
  const raw = props.cells
  if (!Array.isArray(raw)) return []
  return raw
    .filter((row): row is unknown[] => Array.isArray(row))
    .map((row) => row.map((cell) => String(cell ?? '')))
}

/** A flashcard block's cards. An archived card is kept in the page and not shown. */
function cardsOf(
  props: Record<string, unknown>,
): { id: string; front: string; back: string; archived?: boolean }[] {
  const raw = props.cards
  if (!Array.isArray(raw)) return []
  return raw
    .filter((card): card is Record<string, unknown> => typeof card === 'object' && card !== null)
    .map((card) => ({
      id: String(card.id ?? ''),
      front: String(card.front ?? ''),
      back: String(card.back ?? ''),
      archived: card.archived === true,
    }))
}

function blockText(block: ReaderBlock): string {
  return block.spans.map((span) => span.t).join('')
}

/** The heading anchor a visitor copies: the page address plus the block id. */
export function headingAnchor(address: string, blockId: string): string {
  return `${address}#${blockId}`
}

function Span({ span }: { span: ReaderSpan }) {
  let node: React.ReactNode = span.t
  if (span.code) node = <code className="rounded bg-neutral-900/5 px-1 py-0.5">{node}</code>
  if (span.b) node = <strong>{node}</strong>
  if (span.i) node = <em>{node}</em>
  if (span.u) node = <u>{node}</u>
  if (span.s) node = <s>{node}</s>
  if (span.sup) node = <sup>{node}</sup>
  if (span.sub) node = <sub>{node}</sub>
  if (span.href)
    node = (
      <a
        href={span.href}
        className="underline decoration-neutral-400 underline-offset-2"
        rel="noopener noreferrer nofollow"
        target={span.href.startsWith('/') ? undefined : '_blank'}
      >
        {node}
      </a>
    )
  return (
    <span lang={span.lang} dir="auto">
      {node}
    </span>
  )
}

function Heading({
  block,
  address,
  t,
}: {
  block: ReaderBlock
  address: string
  t: (k: string) => string
}) {
  const level = typeof block.props.level === 'number' ? block.props.level : 1
  const size =
    level <= 1 ? 'text-2xl' : level === 2 ? 'text-xl' : level === 3 ? 'text-lg' : 'text-base'
  const Tag = `h${Math.min(Math.max(level, 1), 6)}` as unknown as 'h2'
  return (
    <Tag id={block.id} className={`group mt-6 flex items-baseline gap-2 font-semibold ${size}`}>
      <span dir="auto">{blockText(block)}</span>
      <a
        href={headingAnchor(address, block.id)}
        aria-label={t('publish.reader.copyHeading')}
        className="text-xs opacity-0 transition-opacity group-hover:opacity-60 focus-visible:opacity-100 print:hidden"
        onClick={(event) => {
          event.preventDefault()
          void navigator.clipboard?.writeText(headingAnchor(address, block.id))
        }}
      >
        #
      </a>
    </Tag>
  )
}

/**
 * The page's blocks as a visitor reads them. Exported on its own so a render harness can draw the
 * public body from the same fixture the printed sheet is drawn from, without a route or a database.
 */
export function ReaderBlocks({
  blocks,
  address,
  t,
  locale,
}: {
  blocks: ReaderBlock[]
  address: string
  t: (k: string) => string
  locale: string
}) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === 'widget') {
          // A layout widget is drawn only when the visitor may see it: personal widgets never
          // render for a visitor, and a shared one needs the visitor's own read grant (DSG-806).
          const id = typeof block.props.widget === 'string' ? block.props.widget : block.id
          const input: PublicWidgetInput = {
            id,
            kind: WIDGET_KIND[id],
            readable: block.props.readable === true,
          }
          const view = publicRender([input], 'live')
          if (view.visible.length === 0) return null
          const widget = view.visible[0]!
          return (
            <div
              key={block.id}
              data-public-widget={widget.id}
              data-widget-kind={widget.kind}
              className="my-4 rounded-xl border border-neutral-300/70 p-3 text-sm dark:border-neutral-700/70"
            >
              {t('publish.reader.widget')}
            </div>
          )
        }
        if (block.type === 'heading')
          return <Heading key={block.id} block={block} address={address} t={t} />
        if (block.type === 'divider')
          return (
            <hr
              id={block.id}
              key={block.id}
              className="my-6 border-neutral-300/60 dark:border-neutral-700/60"
            />
          )
        if (block.type === 'image') {
          const src = typeof block.props.src === 'string' ? block.props.src : null
          const alt = typeof block.props.alt === 'string' ? block.props.alt : ''
          if (src)
            return (
              <figure id={block.id} key={block.id} className="my-4">
                <img src={src} alt={alt} className="max-w-full rounded-xl" />
              </figure>
            )
          // A block's file is served only when the file itself is published (PGS-293). The picture is
          // then not drawn, but its own words are: a reader never sees a gap where a picture was.
          return alt.length > 0 ? (
            <figure id={block.id} key={block.id} className="my-4">
              <figcaption dir="auto" className="text-sm italic opacity-70">
                {alt}
              </figcaption>
            </figure>
          ) : null
        }
        if (block.type === 'column_list') {
          // Columns sit side by side from 600 px and stack in reading order below it. The DOM
          // order is the reading order, so right to left mirrors only the visual order.
          const cols = block.children.filter((c) => c.type === 'column')
          const ratios = normalizeRatios(
            cols.map((c) => (typeof c.props.ratio === 'number' ? c.props.ratio : NaN)),
          )
          return (
            <div
              id={block.id}
              key={block.id}
              className="my-3 flex flex-col gap-3 min-[600px]:flex-row min-[600px]:gap-4"
            >
              {cols.map((col, i) => (
                <div
                  key={col.id}
                  className="min-w-0 min-[600px]:flex-[var(--col-grow)_1_0%]"
                  style={{ '--col-grow': (ratios[i] ?? 0.5) * 1000 } as React.CSSProperties}
                >
                  <ReaderBlocks blocks={col.children} address={address} t={t} locale={locale} />
                </div>
              ))}
            </div>
          )
        }
        if (block.type === 'column') {
          // A column outside a column list reads as plain blocks, never as a lost block.
          return (
            <div id={block.id} key={block.id} className="my-2">
              <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
            </div>
          )
        }
        if (block.type === 'embed') {
          // BLK-267 rule 5: a public page never loads a third-party frame. The visitor gets the
          // provider's own address as a link and chooses to leave; nothing phones home on load.
          const raw = typeof block.props.url === 'string' ? block.props.url : ''
          const target = resolveEmbed(raw)
          const url = target ? target.url : safeBookmarkUrl(raw)
          if (!url) return null
          return (
            <a
              id={block.id}
              key={block.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="my-3 block rounded-xl border border-neutral-300 px-3 py-2 no-underline"
            >
              <span className="block text-sm font-semibold">
                {target ? target.provider : bookmarkHost(url)}
              </span>
              <bdi dir="ltr" className="block truncate text-xs opacity-70">
                {bookmarkHost(url)}
              </bdi>
            </a>
          )
        }
        if (block.type === 'tabs') {
          // Every tab reads in order under its label: a visitor never misses a pane that a closed
          // tab would hide. The tab bar itself is an editor control.
          return (
            <div id={block.id} key={block.id} className="my-3">
              {block.children
                .filter((c) => c.type === 'tab')
                .map((tab, i) => (
                  <section key={tab.id} id={tab.id} className="my-2">
                    <h3 dir="auto" className="text-base font-semibold">
                      {cleanTabLabel(tab.props.label) || String(i + 1)}
                    </h3>
                    <ReaderBlocks blocks={tab.children} address={address} t={t} locale={locale} />
                  </section>
                ))}
            </div>
          )
        }
        if (block.type === 'tab') {
          return (
            <div id={block.id} key={block.id} className="my-2">
              <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
            </div>
          )
        }
        if (block.type === 'bookmark') {
          // Only http and https addresses become links; anything else prints as the words it had.
          const url = typeof block.props.url === 'string' ? safeBookmarkUrl(block.props.url) : null
          const title = typeof block.props.title === 'string' ? block.props.title.trim() : ''
          if (!url) return null
          return (
            <a
              id={block.id}
              key={block.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              dir="auto"
              className="my-3 block rounded-xl border border-neutral-300 px-3 py-2 no-underline"
            >
              <span className="block text-sm font-semibold">{title || bookmarkHost(url)}</span>
              <bdi dir="ltr" className="block truncate text-xs opacity-70">
                {bookmarkHost(url)}
              </bdi>
            </a>
          )
        }
        if (
          block.type === 'video' ||
          block.type === 'audio' ||
          block.type === 'pdf' ||
          block.type === 'file'
        ) {
          // A page's own files are served only when the file is published (PGS-293): the public
          // view keeps `src` only when the server resolved it from a published file, so a block
          // with none shows its own words and never a gap or a dead player.
          const src =
            typeof block.props.src === 'string' && block.props.src !== '' ? block.props.src : null
          const name =
            typeof block.props.name === 'string' && block.props.name.trim() !== ''
              ? block.props.name.trim()
              : ''
          const caption = typeof block.props.caption === 'string' ? block.props.caption : ''
          if (!src)
            return caption || name ? (
              <p id={block.id} key={block.id} className="my-2 text-sm" dir="auto">
                {caption || name}
              </p>
            ) : null
          if (block.type === 'video')
            return (
              <figure id={block.id} key={block.id} className="my-4">
                <video src={src} controls preload="metadata" className="max-w-full rounded-xl" />
                {caption ? <figcaption className="text-sm opacity-70">{caption}</figcaption> : null}
              </figure>
            )
          if (block.type === 'audio')
            return (
              <figure id={block.id} key={block.id} className="my-4">
                <audio src={src} controls preload="metadata" className="w-full" />
                {caption ? <figcaption className="text-sm opacity-70">{caption}</figcaption> : null}
              </figure>
            )
          return (
            <a
              id={block.id}
              key={block.id}
              href={src}
              target="_blank"
              rel="noopener noreferrer nofollow"
              dir="auto"
              className="my-2 flex items-center gap-2 rounded-xl border border-neutral-300 px-3 py-2 text-sm no-underline"
            >
              <span className="min-w-0 flex-1 truncate">{name || src.split('/').pop()}</span>
              {typeof block.props.size === 'number' ? (
                <bdi dir="ltr" className="text-xs opacity-70">
                  {formatSize(block.props.size, locale)}
                </bdi>
              ) : null}
            </a>
          )
        }
        const text = blockText(block)
        if (block.type === 'code')
          return (
            <pre
              id={block.id}
              key={block.id}
              className="my-4 overflow-x-auto rounded-xl bg-neutral-900/5 p-3 text-sm dark:bg-white/5"
              dir="ltr"
            >
              <code>{text}</code>
            </pre>
          )
        if (block.type === 'quote')
          return (
            <blockquote id={block.id} key={block.id} className="my-4 border-s-2 ps-3 opacity-80">
              <p dir="auto">
                {block.spans.map((span, i) => (
                  <Span key={i} span={span} />
                ))}
              </p>
              <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
            </blockquote>
          )
        if (block.type === 'callout')
          return (
            <aside
              id={block.id}
              key={block.id}
              className="my-4 rounded-xl border border-neutral-300/70 p-3 dark:border-neutral-700/70"
            >
              <p dir="auto">
                {block.spans.map((span, i) => (
                  <Span key={i} span={span} />
                ))}
              </p>
              <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
            </aside>
          )
        if (block.type === 'bulleted_list_item' || block.type === 'numbered_list_item') {
          const item = (row: ReaderBlock) => (
            <li id={row.id} key={row.id} dir="auto">
              {row.spans.map((span, i) => (
                <Span key={i} span={span} />
              ))}
              <ReaderBlocks blocks={row.children} address={address} t={t} locale={locale} />
            </li>
          )
          if (block.type === 'bulleted_list_item')
            return (
              <ul id={block.id} key={block.id} className="my-2 list-disc ps-6">
                {item(block)}
              </ul>
            )
          // One numbered list is one list. Each item used to be its own <ul>, so the browser restarted
          // its counter on every line and a three step list read 1, 1, 1. A run of consecutive
          // numbered items is drawn as a single <ol>; the first item of a run draws the list and the
          // rest of the run draws nothing of their own.
          if (index > 0 && blocks[index - 1].type === 'numbered_list_item') return null
          const run: ReaderBlock[] = []
          for (let i = index; i < blocks.length && blocks[i].type === 'numbered_list_item'; i += 1)
            run.push(blocks[i])
          return (
            <ol key={block.id} className="my-2 list-decimal ps-6">
              {run.map(item)}
            </ol>
          )
        }
        if (block.type === 'card_embed') {
          // A card embed points at a card, it does not copy it, so a visitor cannot be shown the card
          // itself here. The author's own words are shown when they set them; when they did not, the
          // reading names the block instead of dropping it silently.
          const shown =
            typeof block.props.displayText === 'string' ? block.props.displayText.trim() : ''
          return (
            <p key={block.id} className="my-1 whitespace-pre-wrap" dir="auto">
              {shown || t('publish.reader.cardEmbedMissing')}
            </p>
          )
        }
        if (block.type === 'to_do') {
          const checked = block.props.checked === true
          return (
            <p id={block.id} key={block.id} className="my-1 flex items-start" dir="auto">
              <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input type="checkbox" checked={checked} readOnly aria-hidden className="mt-1" />
              </label>
              <span className={checked ? 'line-through opacity-70' : undefined}>
                {/* A real space, so the box never touches the first letter when no stylesheet says so. */}
                {'\u00A0'}
                {block.spans.map((span, i) => (
                  <Span key={i} span={span} />
                ))}
              </span>
            </p>
          )
        }
        if (block.type === 'checklist')
          return (
            <div key={block.id} className="my-2">
              {text.length > 0 ? (
                <p dir="auto" className="font-medium">
                  {text}
                </p>
              ) : null}
              <ul className="list-none ps-0">
                <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
              </ul>
            </div>
          )
        if (block.type === 'toggle') {
          const open = block.props.open === true
          return (
            <details key={block.id} open={open} className="my-2">
              <summary className="cursor-pointer font-medium" dir="auto">
                {block.spans.map((span, i) => (
                  <Span key={i} span={span} />
                ))}
              </summary>
              <div className="ps-4">
                <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
              </div>
            </details>
          )
        }
        if (block.type === 'table') {
          const rows = cellsOf(block.props)
          const headerRow = block.props.headerRow !== false
          const headerCol = block.props.headerCol === true
          if (rows.length === 0) return null
          return (
            <div key={block.id} className="my-3 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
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
                            className={`border border-neutral-300/70 px-2 py-1 text-start dark:border-neutral-700/70 ${
                              head ? 'font-semibold' : ''
                            }`}
                          >
                            {cell}
                          </Tag>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (block.type === 'equation') {
          const tex = typeof block.props.tex === 'string' ? block.props.tex : ''
          return (
            <div key={block.id} className="my-2">
              <Equation tex={tex} />
            </div>
          )
        }
        if (block.type === 'flashcard') {
          const cards = cardsOf(block.props).filter((card) => card.archived !== true)
          if (cards.length === 0) return null
          return (
            <ul key={block.id} className="my-3 space-y-2">
              {cards.map((card) => (
                <li
                  key={card.id}
                  className="rounded-xl border border-neutral-300/70 p-3 text-sm dark:border-neutral-700/70"
                >
                  <p dir="auto" className="font-medium">
                    {card.front}
                  </p>
                  <p dir="auto" className="mt-1 opacity-80">
                    {card.back}
                  </p>
                </li>
              ))}
            </ul>
          )
        }
        if (block.type === 'card_embed') {
          // A reference to a deck card by id (KNW-320). The block carries no card text of its own, and
          // a public reader has no card store to resolve the id against, so it shows the author's
          // displayText when they set one and nothing when they did not. Rendering the referenced
          // card's front here would publish a workspace card to whoever holds the link.
          const displayText =
            typeof block.props.displayText === 'string' ? block.props.displayText.trim() : ''
          if (displayText === '') return null
          return (
            <p
              key={block.id}
              dir="auto"
              className="my-3 rounded-xl border border-neutral-300/70 p-3 text-sm dark:border-neutral-700/70"
            >
              {displayText}
            </p>
          )
        }
        if (block.type === 'date') {
          // One day, drawn in the page's language; an empty date block shows nothing (DSG-14300).
          const day =
            typeof block.props.day === 'string' ? formatDay(block.props.day, locale) : null
          if (!day) return null
          return (
            <p id={block.id} key={block.id} className="my-2" dir="auto">
              {day}
            </p>
          )
        }
        if (block.type === 'counter') {
          // The visitor reads the number and its label; stepping is the designer's own control.
          const view = counterView(counterProps(block), locale)
          return (
            <p key={block.id} className="my-4 flex items-baseline" dir="auto">
              <span className="text-xl font-semibold tabular-nums">{view.text}</span>
              {/* A real space between the number and its label, with or without a stylesheet. */}
              {view.label ? (
                <span className="text-sm opacity-80">
                  {'\u00A0'}
                  {view.label}
                </span>
              ) : null}
            </p>
          )
        }
        if (block.type === 'steps') {
          const lines = stepPrintLines(stepsProps(block), locale)
          if (lines.length === 0) return null
          return (
            <ol key={block.id} className="my-4 list-decimal space-y-1 ps-6">
              {lines.map((line, i) => (
                <li
                  key={i}
                  dir="auto"
                  className={line.done ? 'line-through opacity-70' : undefined}
                >
                  {line.text}
                </li>
              ))}
            </ol>
          )
        }
        if (block.type === 'links') {
          const rows = linkListView(linkRowsProps(block)).rows.filter(
            (row) => row.label.length > 0 || row.address.length > 0,
          )
          if (rows.length === 0) return null
          return (
            <ul key={block.id} className="my-4 space-y-1 text-sm">
              {rows.map((row, i) => (
                <li key={i}>
                  {row.href ? (
                    <a
                      href={row.href}
                      rel="noopener noreferrer nofollow"
                      target="_blank"
                      dir="auto"
                      className="font-medium underline decoration-neutral-400 underline-offset-2"
                    >
                      {row.label}
                    </a>
                  ) : (
                    <span dir="auto" className="font-medium">
                      {row.label}
                    </span>
                  )}
                  {/* The address keeps its own line, so a row never reads as one long word. */}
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
        return (
          <div id={block.id} key={block.id} className="my-2">
            {text.length > 0 ? (
              <p dir="auto" className="whitespace-pre-wrap">
                {block.spans.map((span, i) => (
                  <Span key={i} span={span} />
                ))}
              </p>
            ) : null}
            <ReaderBlocks blocks={block.children} address={address} t={t} locale={locale} />
          </div>
        )
      })}
    </>
  )
}

const REASONS = ['spam', 'abuse', 'private', 'wrong', 'other'] as const

/**
 * The one neutral answer a visitor gets for a page they may not read: a wrong address, a taken down
 * page, or a workspace that has not opened its pages to guests. It names no reason, because a reason
 * would confirm that the page exists.
 */
export function ReaderRefusal({ t }: { t: (key: string) => string }) {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center" data-public-refusal="true">
      <h1 className="text-xl font-semibold">{t('publish.reader.gone')}</h1>
      {/* A muted token, not 70% opacity: opacity multiplies the text colour toward the page, which
          put this line at 4.23:1 on white and would fall under AA on any palette lighter than calm. */}
      <p className="mt-2 text-sm text-tertiary">{t('publish.reader.goneHint')}</p>
    </div>
  )
}

/**
 * What a failed load means to the visitor. Only a 403 is a refusal and only a missing or
 * withdrawn page is "gone". A 5xx, a 429, a timeout or a device with no network says nothing about
 * the page, so it must not tell the visitor the address was taken down (#2840).
 */
export function refusalFor(failure: unknown): 'denied' | 'gone' | 'unavailable' {
  if (!(failure instanceof HubApiError)) return 'unavailable'
  if (failure.status === 403) return 'denied'
  if (failure.status >= 500 || failure.status === 429 || failure.status === 408)
    return 'unavailable'
  return 'gone'
}

/** The reader. `t` is the translator the public layout provides. */
export function PublicReader({
  token,
  t,
  locale,
}: {
  token: string
  t: (key: string, params?: Record<string, string | number>) => string
  locale: string
}) {
  const [data, setData] = useState<ReaderPayload | null>(null)
  // `refused` keeps the reason: a page the visitor may not open is not the same as a page that is
  // gone, and the refusal names the action, the reason and the next step (PGS-325).
  const [refused, setRefused] = useState<'denied' | 'gone' | 'leak' | 'unavailable' | null>(null)
  // Bumped by "Try again" so the load runs once more without a page reload (#2840).
  const [attempt, setAttempt] = useState(0)
  const [theme, setTheme] = useState<Theme>('light')
  const [finding, setFinding] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState<(typeof REASONS)[number]>('spam')
  const [detail, setDetail] = useState('')
  const [reported, setReported] = useState<'sent' | 'limited' | 'failed' | null>(null)
  const address = `/p/${token}`
  const article = useRef<HTMLElement | null>(null)
  // A shared link opens a guest session only when the payload says the workspace allows it. A
  // missing field reads as "not allowed": a privacy switch that cannot be read never opens a session.
  const guest = useGuestSession(data?.guest?.allows ?? false)
  // A session that has run out does not leave the page readable behind it (PRO-002, rule 5).
  const guestEnded = guest.view?.state === 'expired'

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(GUEST_THEME_KEY)
      if (stored === 'light' || stored === 'dark') setTheme(stored)
      else setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    } catch {
      /* a browser with storage turned off keeps the default */
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setFinding(true)
      } else if (event.key === 'Escape') {
        setFinding(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    try {
      // In the tab only: a guest leaves nothing behind on a device that is not theirs (PRO-002).
      window.sessionStorage.setItem(GUEST_THEME_KEY, theme)
    } catch {
      /* nothing to remember, and nothing breaks */
    }
  }, [theme])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    let cancelled = false
    void (async () => {
      try {
        const payload = await apiGet<ReaderPayload>(
          `/api/public/pages/${encodeURIComponent(token)}`,
        )
        if (cancelled) return
        // DSG-806.7: a payload that carries an id, a source or a count refuses to render rather
        // than leaking what the owner keeps in their own session.
        if (!publicPayloadCheck(payload.page as unknown as Record<string, unknown>).ok) {
          setRefused('leak')
          return
        }
        // The route refuses a guest whose workspace has not allowed guests, so for a guest this is a
        // second lock rather than a state: anything but yes draws the same neutral answer. A member
        // is not a guest, so the lock does not apply to them.
        if (payload.guest?.allows !== true && payload.member !== true) {
          setRefused('gone')
          return
        }
        setData(payload)
        // The meta tag follows the publisher's indexing choice (PGS-293 rules 1 and 7).
        let meta = document.querySelector('meta[name="robots"]')
        if (!meta) {
          meta = document.createElement('meta')
          meta.setAttribute('name', 'robots')
          document.head.appendChild(meta)
        }
        meta.setAttribute('content', payload.meta.robots)
      } catch (failure) {
        if (cancelled) return
        setRefused(refusalFor(failure))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, attempt])

  const submitReport = useCallback(async () => {
    setReported(null)
    try {
      await apiSend(`/api/public/pages/${token}/report`, 'POST', {
        reason,
        detail: detail.trim() || undefined,
      })
      setReported('sent')
      setReporting(false)
      setDetail('')
    } catch (failure) {
      // Any failure other than the rate limit must say so: the form stays open with the text in it,
      // so the visitor knows to send it again rather than believing it went.
      setReported(failure instanceof HubApiError && failure.status === 429 ? 'limited' : 'failed')
    }
  }, [detail, reason, token])

  const themeClass = theme === 'dark' ? 'dark' : ''

  const findBlocks = useMemo(() => {
    const out: { id: string; text: string }[] = []
    const walk = (list: ReaderBlock[]) => {
      for (const block of list) {
        const text = blockText(block)
        if (text.trim().length > 0) out.push({ id: block.id, text })
        if (block.children.length > 0) walk(block.children)
      }
    }
    walk(data?.page.blocks ?? [])
    return out
  }, [data])

  const body = useMemo(() => {
    if (!data) return null
    return (
      <article ref={article} className="mx-auto w-full max-w-2xl px-4 py-10 print:max-w-none">
        {data.page.coverUrl ? (
          <img
            src={data.page.coverUrl}
            alt=""
            className="mb-6 w-full rounded-2xl object-cover"
            role="presentation"
          />
        ) : null}
        <header className="mb-6">
          <h1 className="flex items-baseline gap-2 text-3xl font-semibold" dir="auto">
            {data.page.icon ? <span aria-hidden>{data.page.icon}</span> : null}
            <span dir="auto">{data.page.title}</span>
          </h1>
          {data.page.properties.length > 0 ? (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {data.page.properties.map((property) => (
                <div key={property.key} className="contents">
                  <dt className="opacity-60" dir="auto">
                    {property.label}
                  </dt>
                  <dd dir="auto">{property.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </header>
        {data.page.empty ? (
          <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-sm opacity-70">
            {t('publish.reader.empty')}
          </p>
        ) : (
          <ReaderBlocks blocks={data.page.blocks} address={address} t={t} locale={locale} />
        )}
        {data.children.length > 0 ? (
          <nav className="mt-10 border-t border-neutral-300/60 pt-4 text-sm dark:border-neutral-700/60">
            <h2 className="mb-2 font-medium">{t('publish.reader.children')}</h2>
            <ul className="space-y-1">
              {data.children.map((child) => (
                <li key={child.address}>
                  <a className="underline underline-offset-2" href={child.address} dir="auto">
                    {child.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </article>
    )
  }, [address, data, t])

  if (refused) {
    if (refused === 'gone') return <ReaderRefusal t={t} />
    if (refused === 'unavailable') {
      return (
        <div className="mx-auto max-w-lg px-6 py-24 text-center" data-public-unavailable="true">
          <h1 className="text-xl font-semibold">{t('publish.reader.unavailable')}</h1>
          <p className="mt-2 text-sm text-tertiary">{t('publish.reader.unavailableHint')}</p>
          <button
            type="button"
            className="mt-4 min-h-11 rounded-md border border-current px-4 text-sm"
            onClick={() => {
              setRefused(null)
              setAttempt((n) => n + 1)
            }}
          >
            {t('publish.reader.retry')}
          </button>
        </div>
      )
    }
    // A permission denial and a payload refused by the render-side check are different causes, so
    // they never share copy: the leak notice says what happened and that the owner can be told.
    const denied = messageFor({
      id: 'page.denied.view',
      language: locale === 'ar' ? 'ar' : 'en',
    })
    const message =
      refused === 'leak'
        ? {
            ...denied,
            action: t('publish.reader.leakAction'),
            reason: t('publish.reader.leakReason'),
            nextStep: t('publish.reader.leakNextStep'),
          }
        : denied
    return (
      <div className="mx-auto max-w-lg px-6 py-24" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <h1 className="text-xl font-semibold">{message.action}</h1>
        <p className="mt-2 text-sm">{message.reason}</p>
        <p className="mt-1 text-sm opacity-70">{message.nextStep}</p>
        <p role="status" aria-live={message.announce} className="sr-only">
          {`${message.action}. ${message.reason} ${message.nextStep}`}
        </p>
      </div>
    )
  }

  return (
    <div
      className={themeClass}
      lang={locale}
      data-public-reader="true"
      data-guest-session={guest.view?.state ?? 'none'}
    >
      <div className="min-h-dvh bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
        {guest.view ? (
          <div className="px-4 pt-4">
            <GuestBanner view={guest.view} t={t} />
          </div>
        ) : null}
        {/* At 360 the four labels do not fit on one row, and a bare `flex` breaks each label
            instead of wrapping the row: every button became two lines of text. The row wraps now
            and a label stays whole. */}
        <div
          data-reader-toolbar="true"
          className="flex flex-wrap items-center justify-end gap-2 px-4 pt-4 print:hidden"
        >
          <button
            type="button"
            className="min-h-9 whitespace-nowrap rounded-lg border border-neutral-300/80 px-3 text-sm dark:border-neutral-700/80"
            aria-pressed={finding}
            onClick={() => setFinding((open) => !open)}
          >
            {t('collab.find.label')}
          </button>
          <button
            type="button"
            className="min-h-9 whitespace-nowrap rounded-lg border border-neutral-300/80 px-3 text-sm dark:border-neutral-700/80"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-pressed={theme === 'dark'}
          >
            {theme === 'dark' ? t('publish.reader.themeLight') : t('publish.reader.themeDark')}
          </button>
          <button
            type="button"
            className="min-h-9 whitespace-nowrap rounded-lg border border-neutral-300/80 px-3 text-sm dark:border-neutral-700/80"
            onClick={() => window.print()}
          >
            {t('publish.reader.print')}
          </button>
          <button
            type="button"
            className="min-h-9 whitespace-nowrap rounded-lg border border-neutral-300/80 px-3 text-sm dark:border-neutral-700/80"
            onClick={() => void navigator.clipboard?.writeText(window.location.href)}
          >
            {t('publish.reader.copyLink')}
          </button>
        </div>
        {finding ? (
          <div className="mx-auto w-full max-w-2xl px-4 pt-4 print:hidden">
            <PageFindPanel
              blocks={findBlocks}
              loading={!data}
              t={t}
              onJump={(blockId) => {
                const target = document.getElementById(blockId)
                if (target)
                  target.scrollIntoView({
                    block: 'center',
                    behavior: motionOK() ? 'smooth' : 'auto',
                  })
              }}
              onClose={() => setFinding(false)}
            />
          </div>
        ) : null}
        {guestEnded ? (
          <div className="px-4 pb-10">
            <GuestEndedNotice t={t} onRestart={guest.restart} />
          </div>
        ) : (
          body
        )}
        {guestEnded ? null : (
          <footer className="mx-auto w-full max-w-2xl px-4 pb-10 text-sm print:hidden">
            {reported === 'sent' ? (
              <p className="mb-2 text-tertiary">{t('publish.reader.reportThanks')}</p>
            ) : null}
            {reported === 'limited' ? (
              <p className="mb-2 text-tertiary">{t('publish.reader.reportLimited')}</p>
            ) : null}
            {reported === 'failed' ? (
              <p role="alert" className="mb-2 text-tertiary">
                {t('publish.reader.reportFailed')}
              </p>
            ) : null}
            {reporting ? (
              <form
                className="mt-2 space-y-2 rounded-xl border border-neutral-300/70 p-3 dark:border-neutral-700/70"
                onSubmit={(event) => {
                  event.preventDefault()
                  void submitReport()
                }}
              >
                <label className="block text-sm">
                  {t('publish.reader.reportReason')}
                  <select
                    className="mt-1 w-full rounded-lg border border-neutral-300 px-2 py-1.5 dark:border-neutral-700 dark:bg-neutral-900"
                    value={reason}
                    onChange={(event) => setReason(event.target.value as (typeof REASONS)[number])}
                  >
                    {REASONS.map((value) => (
                      <option key={value} value={value}>
                        {t(`publish.reader.reason.${value}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  {t('publish.reader.reportDetail')}
                  <textarea
                    className="mt-1 w-full rounded-lg border border-neutral-300 px-2 py-1.5 dark:border-neutral-700 dark:bg-neutral-900"
                    rows={3}
                    value={detail}
                    onChange={(event) => setDetail(event.target.value)}
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-9 rounded-lg bg-neutral-900 px-3 text-sm text-white dark:bg-white dark:text-neutral-900"
                  >
                    {t('publish.reader.reportSend')}
                  </button>
                  <button
                    type="button"
                    className="min-h-9 whitespace-nowrap rounded-lg border border-neutral-300/80 px-3 text-sm dark:border-neutral-700/80"
                    onClick={() => setReporting(false)}
                  >
                    {t('publish.reader.reportCancel')}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => setReporting(true)}
              >
                {t('publish.reader.report')}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  )
}
