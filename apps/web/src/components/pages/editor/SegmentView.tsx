'use client'

/**
 * Inactive (drawn) rendering of one editor segment. The core draws headings,
 * lists, tasks, quotes, code, rules and paragraphs. Callout, math, footnote and
 * mermaid go to a plugged `BlockRenderers` entry when present; otherwise a plain
 * fallback shows the content so nothing is hidden.
 */

import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  markdownToRuns,
  parseCallout,
  parseFence,
  parseFootnote,
  parseMath,
  parseBookmark,
  parseColumns,
  parseDateLine,
  parseMedia,
  emptyMediaKind,
  isBookmarkLine,
  parseTable,
  parseTabs,
  parseToggle,
  toggleViewKey,
  splitSegments,
  type Run,
  type Segment,
} from '@learning-hub/core/blocks/index'
import { parseEmbed } from '@learning-hub/core/blocks/embeds'
import { resolveDirection } from '@learning-hub/core/editor/direction'
import { shownDigits } from '@learning-hub/core/editor/surface'
import { DigitDisplayContext } from './RefHandlersContext'
import type { BlockMeta, BlockRenderers } from './contract'
import { RefHandlersContext } from './RefHandlersContext'
import { findRefSpans, type RefSpan } from './refLinks'

/** How many embeds deep we are. An embed inside an embed draws once; past that it is only a link. */
const EmbedDepthContext = createContext(0)
const MAX_EMBED_DEPTH = 2

/**
 * The body of `![[Page]]`: the target read-only inside a bordered box, drawn with the same blocks as
 * the page. A click on the box opens the target like the link does. While it loads, or when there
 * is nothing to show, nothing extra is drawn and the link above stays the way in.
 */
function EmbedView({
  span,
  renderers,
}: {
  span: RefSpan
  renderers: BlockRenderers | null
}) {
  const refs = useContext(RefHandlersContext)
  const depth = useContext(EmbedDepthContext)
  const [excerpt, setExcerpt] = useState<{ markdown: string; truncated: boolean } | null>(null)
  useEffect(() => {
    let live = true
    if (!refs?.embed || depth >= MAX_EMBED_DEPTH) return
    refs
      .embed(span)
      .then((r) => live && setExcerpt(r))
      .catch(() => live && setExcerpt(null))
    return () => {
      live = false
    }
    // Re-runs when the host renders again: its embed reader is cached, so this only re-reads text.
  }, [span.raw, depth, refs?.embed])
  if (!excerpt || !excerpt.markdown) return null
  return (
    <EmbedDepthContext.Provider value={depth + 1}>
      <div
        role="group"
        aria-label={span.label}
        data-testid="embed"
        dir="auto"
        className="my-2 rounded-lg border border-neutral-300 border-s-4 p-3 dark:border-neutral-600"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {splitSegments(excerpt.markdown).map((seg) => (
          <SegmentView
            key={seg.index}
            segment={seg}
            dir={resolveDirection('auto', excerpt.markdown)}
            readOnly
            renderers={renderers}
            placeholder=""
            taskLabel=""
            activate={() => {}}
            setText={() => {}}
          />
        ))}
        {excerpt.truncated && <p className="mt-1 text-xs opacity-60">&hellip;</p>}
      </div>
    </EmbedDepthContext.Provider>
  )
}

function InlineRuns({ text, renderers }: { text: string; renderers: BlockRenderers | null }) {
  const refs = useContext(RefHandlersContext)
  const spans = refs ? findRefSpans(text) : []
  if (!refs || spans.length === 0) return <PlainRuns text={text} />
  const out: React.ReactNode[] = []
  let at = 0
  spans.forEach((span, i) => {
    if (span.start > at) out.push(<PlainRuns key={`t${i}`} text={text.slice(at, span.start)} />)
    const status = refs.status(span)
    out.push(
      <a
        key={`r${i}`}
        role="link"
        tabIndex={0}
        data-ref-status={status}
        dir="auto"
        className={
          status === 'resolved'
            ? 'cursor-pointer text-blue-700 underline dark:text-blue-300'
            : 'cursor-pointer text-neutral-500 underline decoration-dotted dark:text-neutral-400'
        }
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          refs.open(span)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            e.stopPropagation()
            refs.open(span)
          }
        }}
      >
        {span.embed ? '!' : ''}
        {span.label}
      </a>,
    )
    if (span.embed && status === 'resolved') out.push(<EmbedView key={`e${i}`} span={span} renderers={renderers} />)
    at = span.end
  })
  if (at < text.length) out.push(<PlainRuns key="tail" text={text.slice(at)} />)
  return <>{out}</>
}

/**
 * An inline footnote reference (`[^1]`) as the superscript the note's own definition uses. The
 * markers are core's (FTR-001), so the preview and the export agree on what counts as one; the
 * brackets are Markdown syntax, not words a reader should see.
 */
const FOOTNOTE_REF = /\[\^([^\]\s]{1,16})\]/g

function FootnoteRefs({ text }: { text: string }) {
  const out: React.ReactNode[] = []
  let at = 0
  for (const match of text.matchAll(FOOTNOTE_REF)) {
    const start = match.index ?? 0
    if (start > at) out.push(text.slice(at, start))
    out.push(
      <sup key={start} className="text-[0.7em] text-blue-600 dark:text-blue-400">
        {match[1]}
      </sup>,
    )
    at = start + match[0].length
  }
  if (out.length === 0) return <>{text}</>
  if (at < text.length) out.push(text.slice(at))
  return <>{out}</>
}

function PlainRuns({ text }: { text: string }) {
  const digits = useContext(DigitDisplayContext)
  const runs: Run[] = markdownToRuns(text)
  return (
    <>
      {runs.map((r, i) => {
        const shown = r.ref
          ? r.ref.kind === 'page'
            ? (r.ref.alias ?? r.ref.title ?? r.t)
            : r.t
          : r.t
        // COL-1213: digits are drawn in the member's chosen style; the stored text is untouched.
        let node: React.ReactNode = typeof shown === 'string' ? shownDigits(shown, digits) : shown
        const m = r.m
        // Inside a code span a `[^1]` is the code, not a reference.
        if (typeof node === 'string' && !m?.code) node = <FootnoteRefs text={node} />
        if (m?.code)
          node = (
            <code className="rounded bg-neutral-100 px-1 font-mono text-[0.9em] dark:bg-neutral-800">
              {node}
            </code>
          )
        if (m?.b) node = <strong>{node}</strong>
        if (m?.i) node = <em>{node}</em>
        if (m?.s) node = <s>{node}</s>
        if (m?.u) node = <u>{node}</u>
        if (m?.href)
          node = <span className="text-blue-600 underline dark:text-blue-400">{node}</span>
        return <React.Fragment key={i}>{node}</React.Fragment>
      })}
    </>
  )
}

export interface SegmentViewProps {
  segment: Segment
  dir: 'ltr' | 'rtl'
  /**
   * The renderer map, or null where there is none. Required so a caller states which it is: an
   * optional map would let a caller forget and silently draw a nested block as a preview.
   */
  renderers: BlockRenderers | null
  readOnly: boolean
  placeholder: string
  taskLabel: string
  activate: () => void
  /** Replace this segment's raw text (used by the task checkbox). */
  setText: (next: string) => void
  /**
   * Let the task checkbox toggle even though this segment is drawn rather than edited. A block
   * nested in a column or a tab is drawn inactive, but its checkbox still writes through the
   * parent's body; every other control in it stays off. Callers pass this only when the page is
   * editable and `setText` really writes somewhere.
   */
  taskCheckboxEditable?: boolean
  /** How many toggles with the same title come earlier on the page (per-user view key). */
  toggleOrdinal?: number
}

export function SegmentView(p: SegmentViewProps) {
  const { segment: s, dir } = p
  const base = 'min-h-[1.6em] whitespace-pre-wrap break-words'
  const plugged = (
    kind:
      | 'callout'
      | 'math'
      | 'footnote'
      | 'mermaid'
      | 'toggle'
      | 'columns'
      | 'bookmark'
      | 'embed'
      | 'tabs'
      | 'date'
      | 'media'
      | 'table',
    meta: BlockMeta,
  ) => {
    const R = p.renderers?.[kind]
    return R ? (
      <R
        source={s.text}
        dir={dir}
        meta={meta}
        activate={p.activate}
        readOnly={p.readOnly}
        setSource={p.setText}
        renderers={p.renderers}
      />
    ) : null
  }
  switch (s.kind) {
    case 'blank':
      return (
        <div className={base} aria-hidden="true">
          {'\u200B'}
        </div>
      )
    case 'heading': {
      const level = Math.min(6, /^#+/.exec(s.text)![0].length)
      const size = ['text-2xl', 'text-xl', 'text-lg', 'text-base', 'text-base', 'text-sm'][
        level - 1
      ]
      return (
        <div role="heading" aria-level={level} className={`${base} ${size} font-semibold`}>
          <InlineRuns renderers={p.renderers} text={s.text.replace(/^#+\s+/, '')} />
        </div>
      )
    }
    case 'hr':
      return <hr className="my-3 border-neutral-300 dark:border-neutral-700" />
    case 'list':
    case 'task': {
      const m = /^(\s*)([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/.exec(s.text)!
      const indent = m[1]!.length
      const checked = m[3] ? /x/i.test(m[3]) : false
      return (
        <div
          dir={dir}
          className={`${base} flex gap-2`}
          style={{ paddingInlineStart: `${indent * 0.5}rem` }}
        >
          {s.kind === 'task' ? (
            <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="mt-1"
                checked={checked}
                disabled={p.readOnly && !p.taskCheckboxEditable}
                aria-label={p.taskLabel}
                onClick={(e) => e.stopPropagation()}
                onChange={() => p.setText(s.text.replace(/\[[ xX]\]/, checked ? '[ ]' : '[x]'))}
              />
            </label>
          ) : (
            <span aria-hidden="true">{/^\d/.test(m[2]!) ? m[2] : '\u2022'}</span>
          )}
          <span className={checked ? 'line-through opacity-60' : undefined}>
            <InlineRuns renderers={p.renderers} text={m[4]!} />
          </span>
        </div>
      )
    }
    case 'quote':
      return (
        <blockquote
          dir={dir}
          className={`${base} border-s-4 border-neutral-300 ps-3 text-neutral-600 dark:border-neutral-600 dark:text-neutral-300`}
        >
          <InlineRuns renderers={p.renderers} text={s.text.replace(/^>\s?/gm, '')} />
        </blockquote>
      )
    case 'callout': {
      const c = parseCallout(s.text)
      if (!c) return <div className={base}>{s.text}</div>
      const meta: BlockMeta = { kind: 'callout', ...c }
      return (
        plugged('callout', meta) ?? (
          <div
            className={`${base} rounded-lg border border-neutral-300 p-3 dark:border-neutral-600`}
          >
            <div className="text-sm font-semibold uppercase">{c.title || c.calloutKind}</div>
            <div>
              <InlineRuns renderers={p.renderers} text={c.body} />
            </div>
          </div>
        )
      )
    }
    case 'math': {
      const mm = parseMath(s.text)
      return (
        plugged('math', { kind: 'math', ...mm }) ?? (
          <pre dir="ltr" className={`${base} font-mono text-sm`}>
            {mm.tex}
          </pre>
        )
      )
    }
    case 'footnote': {
      const f = parseFootnote(s.text)
      if (!f) return <div className={base}>{s.text}</div>
      return (
        plugged('footnote', { kind: 'footnote', ...f }) ?? (
          <div className={`${base} text-sm`}>
            <sup>{f.label}</sup> <InlineRuns renderers={p.renderers} text={f.body} />
          </div>
        )
      )
    }
    case 'media': {
      const { kind: mediaKind, ...card } = parseMedia(s.text) ?? { kind: null }
      if (mediaKind === null) {
        // A video, audio, PDF or file block a slash item just wrote has no address yet: the
        // renderer shows a field for it, not the carrier line.
        const empty = emptyMediaKind(s.text)
        if (empty === null) return <div className={base}>{s.text}</div>
        return (
          plugged('media', {
            kind: 'media',
            mediaKind: empty,
            src: '',
            external: false,
            host: '',
            alt: '',
            caption: '',
            width: null,
            align: 'center',
            href: null,
            startAt: null,
            page: null,
            name: '',
            size: null,
          }) ?? <div className={base}>{s.text}</div>
        )
      }
      return (
        plugged('media', { kind: 'media', mediaKind, ...(card as object) } as BlockMeta) ?? (
          <div className={base}>{s.text}</div>
        )
      )
    }
    case 'date': {
      const d = parseDateLine(s.text)
      if (!d) return <div className={base}>{s.text}</div>
      return (
        plugged('date', { kind: 'date', day: d.day }) ?? <div className={base}>{d.day ?? ''}</div>
      )
    }
    case 'bookmark': {
      const b = parseBookmark(s.text)
      if (!b) {
        // A bookmark a slash item just wrote has no address yet: show a field for it.
        if (!isBookmarkLine(s.text.split('\n')[0] ?? ''))
          return <div className={base}>{s.text}</div>
        return (
          plugged('bookmark', {
            kind: 'bookmark',
            url: '',
            host: '',
            title: '',
            description: '',
            fetched: false,
          }) ?? <div className={base}>{s.text}</div>
        )
      }
      return (
        plugged('bookmark', { kind: 'bookmark', ...b }) ?? (
          <a href={b.url} rel="noopener noreferrer nofollow" className={base}>
            {b.title}
          </a>
        )
      )
    }
    case 'embed': {
      const e = parseEmbed(s.text)
      if (!e) return <div className={base}>{s.text}</div>
      return (
        plugged('embed', { kind: 'embed', ...e }) ?? (
          <a href={e.url} rel="noopener noreferrer nofollow" className={base}>
            {e.url}
          </a>
        )
      )
    }
    case 'tabs': {
      const tb = parseTabs(s.text)
      if (!tb) return <div className={base}>{s.text}</div>
      return (
        plugged('tabs', { kind: 'tabs', tabs: tb.tabs }) ?? (
          <div dir={dir} className={base}>
            {tb.tabs.map((t, i) => (
              <section key={i}>
                <h4>{t.label}</h4>
                <InlineRuns renderers={p.renderers} text={t.body} />
              </section>
            ))}
          </div>
        )
      )
    }
    case 'columns': {
      const cols = parseColumns(s.text)
      if (!cols) return <div className={base}>{s.text}</div>
      return (
        plugged('columns', { kind: 'columns', columns: cols.columns }) ?? (
          <div dir={dir} className={`${base} flex gap-3`}>
            {cols.columns.map((c, i) => (
              <div key={i} className="min-w-0" style={{ flex: `${c.ratio * 1000} 1 0%` }}>
                <InlineRuns renderers={p.renderers} text={c.body} />
              </div>
            ))}
          </div>
        )
      )
    }
    case 'toggle': {
      const tg = parseToggle(s.text)
      if (!tg) return <div className={base}>{s.text}</div>
      const meta: BlockMeta = {
        kind: 'toggle',
        ...tg,
        viewKey: toggleViewKey(tg.title, p.toggleOrdinal ?? 0),
      }
      return (
        plugged('toggle', meta) ?? (
          <details open={tg.open} dir={dir} className={base}>
            <summary>{tg.title}</summary>
            <InlineRuns renderers={p.renderers} text={tg.body} />
          </details>
        )
      )
    }
    case 'mermaid': {
      const { code } = parseFence(s.text)
      return (
        plugged('mermaid', { kind: 'mermaid', code }) ?? (
          <pre
            dir="ltr"
            className={`${base} rounded-lg bg-neutral-100 p-3 font-mono text-sm dark:bg-neutral-800`}
          >
            {code}
          </pre>
        )
      )
    }
    case 'table': {
      const table = parseTable(s.text)
      if (!table) return <div className={base}>{s.text}</div>
      if (!p.readOnly) {
        const editable = plugged('table', { kind: 'table' })
        if (editable) return editable
      }
      const cellClass = 'border border-neutral-300 px-2 py-1 align-top dark:border-neutral-600'
      const alignClass = (a: (typeof table.align)[number]) =>
        a === 'center'
          ? 'text-center'
          : a === 'end'
            ? 'text-end'
            : a === 'start'
              ? 'text-start'
              : ''
      return (
        <div className="my-2 overflow-x-auto">
          <table className={`${base} w-full border-collapse text-sm`} dir="auto">
            <thead>
              <tr>
                {table.header.map((h, i) => (
                  <th
                    key={i}
                    scope="col"
                    className={`${cellClass} bg-neutral-100 font-semibold dark:bg-neutral-800 ${alignClass(table.align[i] ?? null)}`}
                  >
                    <InlineRuns renderers={p.renderers} text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className={`${cellClass} ${alignClass(table.align[ci] ?? null)}`}>
                      <InlineRuns renderers={p.renderers} text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    case 'code': {
      const { code } = parseFence(s.text)
      return (
        <pre
          dir="ltr"
          className={`${base} rounded-lg bg-neutral-100 p-3 font-mono text-sm dark:bg-neutral-800`}
        >
          {code}
        </pre>
      )
    }
    default:
      return (
        <div className={base}>
          <InlineRuns renderers={p.renderers} text={s.text} />
        </div>
      )
  }
}
