'use client'

/**
 * Inactive (drawn) rendering of one editor segment. The core draws headings,
 * lists, tasks, quotes, code, rules and paragraphs. Callout, math, footnote and
 * mermaid go to a plugged `BlockRenderers` entry when present; otherwise a plain
 * fallback shows the content so nothing is hidden.
 */

import React, { useContext } from 'react'
import {
  markdownToRuns,
  parseCallout,
  parseFence,
  parseFootnote,
  parseMath,
  type Run,
  type Segment,
} from '@learning-hub/core/blocks/index'
import type { BlockMeta, BlockRenderers } from './contract'
import { RefHandlersContext } from './RefHandlersContext'
import { findRefSpans } from './refLinks'

function InlineRuns({ text }: { text: string }) {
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
    at = span.end
  })
  if (at < text.length) out.push(<PlainRuns key="tail" text={text.slice(at)} />)
  return <>{out}</>
}

function PlainRuns({ text }: { text: string }) {
  const runs: Run[] = markdownToRuns(text)
  return (
    <>
      {runs.map((r, i) => {
        let node: React.ReactNode = r.ref
          ? r.ref.kind === 'page'
            ? (r.ref.alias ?? r.ref.title ?? r.t)
            : r.t
          : r.t
        const m = r.m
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
  renderers?: BlockRenderers
  readOnly: boolean
  placeholder: string
  taskLabel: string
  activate: () => void
  /** Replace this segment's raw text (used by the task checkbox). */
  setText: (next: string) => void
}

export function SegmentView(p: SegmentViewProps) {
  const { segment: s, dir } = p
  const base = 'min-h-[1.6em] whitespace-pre-wrap break-words'
  const plugged = (kind: 'callout' | 'math' | 'footnote' | 'mermaid', meta: BlockMeta) => {
    const R = p.renderers?.[kind]
    return R ? (
      <R source={s.text} dir={dir} meta={meta} activate={p.activate} readOnly={p.readOnly} />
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
          <InlineRuns text={s.text.replace(/^#+\s+/, '')} />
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
        <div className={`${base} flex gap-2`} style={{ paddingInlineStart: `${indent * 0.5}rem` }}>
          {s.kind === 'task' ? (
            <input
              type="checkbox"
              className="mt-1"
              checked={checked}
              disabled={p.readOnly}
              aria-label={p.taskLabel}
              onClick={(e) => e.stopPropagation()}
              onChange={() => p.setText(s.text.replace(/\[[ xX]\]/, checked ? '[ ]' : '[x]'))}
            />
          ) : (
            <span aria-hidden="true">{/^\d/.test(m[2]!) ? m[2] : '\u2022'}</span>
          )}
          <span className={checked ? 'line-through opacity-60' : undefined}>
            <InlineRuns text={m[4]!} />
          </span>
        </div>
      )
    }
    case 'quote':
      return (
        <blockquote
          className={`${base} border-s-4 border-neutral-300 ps-3 text-neutral-600 dark:border-neutral-600 dark:text-neutral-300`}
        >
          <InlineRuns text={s.text.replace(/^>\s?/gm, '')} />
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
              <InlineRuns text={c.body} />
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
            <sup>{f.label}</sup> <InlineRuns text={f.body} />
          </div>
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
          <InlineRuns text={s.text} />
        </div>
      )
  }
}
