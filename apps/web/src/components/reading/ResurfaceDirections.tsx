'use client'

/**
 * The three resurface directions under review, rendered on the real page.
 *
 * `/resurface?direction=a|b|c` swaps the body; with no parameter the page renders exactly as it
 * ships. The page's one job is a decision about one excerpt, and all three directions put that
 * decision first, keep the day's shape on screen when the queue is empty, and refuse to print a
 * number that nothing measured: the old `strength 0.44` line is replaced by what the row actually
 * records (when it was last kept, or that this is the first time it is shown).
 */
import React, { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Button, PageHeader, Scroller, Tabs } from '@/ui'
import { MotionSurface } from '@/motion'
import {
  RESURFACE_DIRECTION_COPY,
  directionCopy,
  type DirectionLang,
} from './reading-direction-copy'

export type ResurfaceDirectionVariant = 'a' | 'b' | 'c'

export interface DirectionExcerpt {
  id: number
  text: string
  lastReviewedAt?: string | null
}

export interface ResurfaceDirectionsProps {
  variant: ResurfaceDirectionVariant
  lang: DirectionLang
  /** Today's queue, in order. */
  items: DirectionExcerpt[]
  /** How many of today's items are already decided. */
  decided: number
  onDecide: (result: 'keep' | 'discard') => void
  onAdd: (text: string) => void
  /** How many excerpts the library holds; the add line states it. */
  libraryCount: number
  suggestions: string[]
}

function seenLine(
  item: DirectionExcerpt,
  c: (key: string, params?: Record<string, string | number>) => string,
  lang: DirectionLang,
): string {
  if (!item.lastReviewedAt) return c('a.firstTime')
  const date = new Date(item.lastReviewedAt)
  if (Number.isNaN(date.getTime())) return c('a.firstTime')
  return c('a.lastSeen', {
    date: new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      day: 'numeric',
      month: 'short',
    }).format(date),
  })
}

/** The day's shape: one mark per queued item, the current one filled. Structure, not decoration. */
function QueueMarks({ total, decided, label }: { total: number; decided: number; label: string }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={label} role="img">
      {Array.from({ length: Math.max(total, 1) }, (_, index) => (
        <span
          key={index}
          className={`h-1.5 rounded-full transition-[width,background-color] duration-(--duration-base) ${
            index < decided
              ? 'w-1.5 bg-ac-text/60'
              : index === decided
                ? 'w-5 bg-ac-text'
                : 'w-1.5 bg-neutral-300 dark:bg-(--hub-border)'
          }`}
        />
      ))}
    </div>
  )
}

export function ResurfaceDirections(props: ResurfaceDirectionsProps) {
  const { variant, lang, items, decided, onDecide, onAdd, libraryCount, suggestions } = props
  const c = directionCopy(RESURFACE_DIRECTION_COPY, lang)
  const [draft, setDraft] = useState('')
  const [toolsOpen, setToolsOpen] = useState(false)
  const [toolTab, setToolTab] = useState<'suggest' | 'cloze'>('suggest')
  const current = items[0] ?? null
  const total = items.length + decided

  const addLine = (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className="input min-w-0 flex-1 basis-40"
        placeholder={c('a.addLine')}
        value={draft}
        maxLength={10_000}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button
        variant="secondary"
        onClick={() => {
          const text = draft.trim()
          if (!text) return
          onAdd(text)
          setDraft('')
        }}
      >
        {c('a.add')}
      </Button>
      <span className="w-full text-xs text-tertiary">
        {c('a.library', { count: libraryCount })}
      </span>
    </div>
  )

  if (variant === 'a') {
    return (
      <MotionSurface id="resurface.queue" as="div" className="mx-auto w-full max-w-3xl space-y-4">
        <PageHeader title={c('a.title')} subtitle={c('a.subtitle')} />

        {current ? (
          <div className="panel p-4">
            <div className="flex items-center justify-between gap-3">
              <QueueMarks total={total} decided={decided} label={c('a.queueShape')} />
              <span className="text-xs text-tertiary">
                {c('a.position', { index: decided + 1, total })}
              </span>
            </div>
            <blockquote className="mt-3 border-s-2 border-ac-text/40 ps-3 text-base leading-7 text-strong">
              {current.text}
            </blockquote>
            <p className="mt-2 text-xs text-tertiary">{seenLine(current, c, lang)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => onDecide('keep')}>
                <Check className="h-4 w-4" aria-hidden /> {c('a.keep')}
              </Button>
              <Button variant="secondary" onClick={() => onDecide('discard')}>
                <X className="h-4 w-4" aria-hidden /> {c('a.discard')}
              </Button>
              <Button variant="ghost" onClick={() => setToolsOpen((open) => !open)}>
                {toolsOpen ? c('a.less') : c('a.more')}
              </Button>
            </div>
            {toolsOpen && (
              <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <p className="text-xs font-semibold text-secondary">{c('c.sentences')}</p>
                <ul className="mt-1 space-y-1">
                  {suggestions.map((sentence) => (
                    <li key={sentence} className="flex items-start gap-2 text-xs text-secondary">
                      <input
                        type="checkbox"
                        aria-label={sentence}
                        className="mt-0.5 h-6 w-6 shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                      />
                      <span>{sentence}</span>
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" size="sm" className="mt-2">
                  {c('c.cloze')}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="panel p-4">
            <QueueMarks total={0} decided={0} label={c('a.queueShape')} />
            <h2 className="mt-3 text-base font-semibold text-strong">{c('c.emptyTitle')}</h2>
            <p className="mt-1 text-sm text-secondary">{c('c.emptyBody')}</p>
          </div>
        )}

        <div className="panel p-3">{addLine}</div>
      </MotionSurface>
    )
  }

  if (variant === 'b') {
    const strip = items.map((item, index) => ({ item, state: index === 0 ? 'now' : 'waiting' }))
    return (
      <MotionSurface id="resurface.queue" as="div" className="mx-auto w-full max-w-3xl space-y-4">
        <PageHeader title={c('b.title')} subtitle={c('b.subtitle')} />

        {/* The queue strip runs past a phone width, so it scrolls with the cue instead of cutting
            the next item at the edge. */}
        <Scroller>
          <nav aria-label={c('b.stripLabel')} className="flex w-max items-center gap-2">
            {decided > 0 &&
              Array.from({ length: decided }, (_, index) => (
                <span
                  key={`done-${index}`}
                  className="flex h-11 shrink-0 items-center gap-1 rounded-xl border border-neutral-200 px-3 text-xs text-tertiary dark:border-(--hub-border)"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden /> {c('b.done')}
                </span>
              ))}
            {strip.map(({ item, state }) => (
              <span
                key={item.id}
                className={`flex h-11 max-w-[200px] shrink-0 items-center rounded-xl border px-3 text-xs ${
                  state === 'now'
                    ? 'border-indigo-500 bg-indigo-500/10 text-body'
                    : 'border-neutral-200 text-secondary dark:border-(--hub-border)'
                }`}
              >
                <span className="truncate">{item.text.slice(0, 40)}…</span>
              </span>
            ))}
            {items.length === 0 && (
              <span className="flex h-11 items-center rounded-xl border border-dashed border-neutral-300 px-3 text-xs text-secondary dark:border-(--hub-border)">
                {c('b.emptyTitle')}
              </span>
            )}
          </nav>
        </Scroller>

        {current ? (
          <div className="panel p-4">
            <blockquote className="text-base leading-7 text-strong">{current.text}</blockquote>
            <p className="mt-2 text-xs text-tertiary">{seenLine(current, c, lang)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => onDecide('keep')}>
                <Check className="h-4 w-4" aria-hidden /> {c('b.keep')}
              </Button>
              <Button variant="secondary" onClick={() => onDecide('discard')}>
                <X className="h-4 w-4" aria-hidden /> {c('b.discard')}
              </Button>
            </div>
            <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
              <Tabs
                label={c('b.tools')}
                value={toolTab}
                onChange={setToolTab}
                items={[
                  { key: 'suggest', label: c('b.suggest') },
                  { key: 'cloze', label: c('b.cloze') },
                ]}
              />
              {toolTab === 'suggest' ? (
                <ul className="mt-2 space-y-1">
                  {suggestions.map((sentence) => (
                    <li key={sentence} className="flex items-start gap-2 text-xs text-secondary">
                      <input
                        type="checkbox"
                        aria-label={sentence}
                        className="mt-0.5 h-6 w-6 shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                      />
                      <span>{sentence}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-tertiary">{c('c.cloze')}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="panel p-4">
            <h2 className="text-base font-semibold text-strong">{c('b.emptyTitle')}</h2>
            <p className="mt-1 text-sm text-secondary">{c('b.emptyBody')}</p>
          </div>
        )}

        <div className="panel p-3">{addLine}</div>
      </MotionSurface>
    )
  }

  // Direction C: the excerpt as a page, the decision in the margin.
  return (
    <MotionSurface id="resurface.queue" as="div" className="mx-auto w-full max-w-3xl space-y-4">
      <PageHeader
        title={c('c.title')}
        subtitle={c('c.subtitle')}
        actions={
          <span className="text-xs text-tertiary">
            {c('c.queue', { left: Math.max(total - decided, 0) })}
          </span>
        }
      />
      {current ? (
        <div className="panel p-5">
          <p
            className={`text-lg leading-8 text-strong ${
              lang === 'ar' ? 'font-[var(--font-arabic-naskh)]' : 'font-serif'
            }`}
          >
            {current.text}
          </p>
          <p className="mt-3 text-xs text-tertiary">{seenLine(current, c, lang)}</p>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
            <span className="text-xs uppercase tracking-wide text-tertiary">{c('c.margin')}</span>
            <div className="flex gap-2">
              <Button variant="primary" onClick={() => onDecide('keep')}>
                <Check className="h-4 w-4" aria-hidden /> {c('c.keep')}
              </Button>
              <Button variant="ghost" onClick={() => onDecide('discard')}>
                <X className="h-4 w-4" aria-hidden /> {c('c.discard')}
              </Button>
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
            <p className="text-xs font-semibold text-secondary">{c('c.sentences')}</p>
            {suggestions.map((sentence) => (
              <label key={sentence} className="flex items-start gap-2 text-xs text-secondary py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input type="checkbox" />
                <span>{sentence}</span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="panel p-5">
          <h2 className="text-base font-semibold text-strong">{c('c.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-secondary">{c('c.emptyBody')}</p>
        </div>
      )}
      <div className="panel p-3">{addLine}</div>
    </MotionSurface>
  )
}
