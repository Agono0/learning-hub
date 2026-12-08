'use client'

/**
 * The three reading directions under review, rendered on the real page.
 *
 * `/reading?direction=a|b|c` swaps the page body for one of these; with no parameter the page renders
 * exactly as it ships today, so a direction is a proposal a reader can look at and nothing else. Every
 * direction answers the same three questions at a glance: what this page is for, where you are in it,
 * and the one next action. Each one uses the kit (`PageHeader`, `Panel`, `Button`, `Tabs`, `Slider`,
 * `Markdown`), the repo's motion surface (framer-motion through `@/motion`), and the tokens in
 * `app/globals.css`; none of them hand-rolls a control the kit already has.
 *
 * Rules carried into all three:
 *  - a number is only printed when something measured it. Reading position comes from the stored
 *    `position`; the word count comes from the fragment that is on screen. There is no pace, streak or
 *    percentage invented here, and where a figure has no signal the direction says so in words.
 *  - the structure stays on screen when the data is empty: the shelf keeps its rows and its sort, the
 *    queue keeps its shape, and the empty line sits inside that structure instead of replacing it.
 */
import React, { useState } from 'react'
import { BookOpen, ChevronDown, ListChecks, Plus, Sparkles, ArrowRight } from 'lucide-react'
import { Button, PageHeader, ProgressBar, Scroller } from '@/ui'
import { Tabs } from '@/ui/Tabs'
// The barrel does not re-export Markdown on purpose (src/ui/index.ts:119); it is imported directly.
import { Markdown } from '@/ui/Markdown'
import { formatPercent, withNumberingSystem } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { GlassPanel } from '@/components/ui/glass-panel'
import { READING_DIRECTION_COPY, directionCopy, type DirectionLang } from './reading-direction-copy'

export type ReadingDirectionVariant = 'a' | 'b' | 'c'

export interface DirectionSource {
  id: number
  kind: string
  title: string
  position: number
  status: string
  lastReadAt?: string | null
}

export interface DirectionDetail {
  source: DirectionSource
  fragment: { text: string; nextPosition: number; done: boolean; words: number }
}

export interface ReadingDirectionsProps {
  variant: ReadingDirectionVariant
  lang: DirectionLang
  sources: DirectionSource[]
  activeId: number | null
  detail?: DirectionDetail
  mode: 'incremental' | 'sq3r' | 'exposure'
  onSelect: (id: number) => void
  onMode: (mode: 'incremental' | 'sq3r' | 'exposure') => void
  onContinue: () => void
  onAddSource: () => void
  /** The app's translator, for keys the shipped page already owns (the mode tabs). */
  t: (key: string, params?: Record<string, string | number>) => string
}

/** The library's own kind words, so a row never prints a raw enum (`markdown`, `epub`). */
function kindLabel(kind: string, t: (key: string) => string): string {
  const key = `l6x.kind.${kind}`
  const label = t(key)
  return label === key ? kind : label
}

/**
 * A percentage on this page takes its digits from the stored `language.numerals` preference, like
 * every other number in the app, so a reader who chose Arabic-Indic digits reads ٤١٪ rather than a
 * Latin 41% inside Arabic. Unset ('auto') renders Latin, which is the app's shipped default.
 */
const pct = (value: number, lang: DirectionLang, numerals: string | null) => {
  const formatted = formatPercent(
    Math.max(0, Math.min(100, value)) / 100,
    lang === 'ar' ? 'ar' : 'en',
    { fractionDigits: 0 },
    numerals,
  )
  // A number and its sign are one unit. With Latin digits inside Arabic the bidi algorithm lifts
  // the % out of the number and sets it at the start of the line, so the label reads "% 41" with
  // the sign on the wrong side of the word; the unit is isolated as one left-to-right run, the same
  // rule the app applies to a number in Arabic text (`exam-rules/numerals.ts` isolateNumbers).
  // Arabic-Indic digits carry their own mark and already stay together, so they are left as they are.
  return lang === 'ar' && numerals !== 'arab' ? `\u2066${formatted}\u2069` : formatted
}

function lastOpened(
  value: string | null | undefined,
  never: string,
  lang: DirectionLang,
  numerals: string | null,
): string {
  if (!value) return never
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return never
  // The day number is a number too: it takes the stored digits, through the same numbering-system
  // extension every core formatter uses. The month stays short and the year stays off, so a shelf
  // row reads "1 Dec" rather than a date that has to wrap.
  return new Intl.DateTimeFormat(withNumberingSystem(lang === 'ar' ? 'ar-EG' : 'en-GB', numerals), {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

/**
 * The shelf: every source, how far you got, and when you last opened it. This is the whole of
 * direction C, and direction A opens the same list beside the passage from "Shelf - n sources",
 * so the code has one list and the page has one meaning for it.
 */
function ShelfList({
  sources,
  activeId,
  onSelect,
  onAddSource,
  c,
  lang,
  numerals,
  t,
}: {
  sources: DirectionSource[]
  activeId: number | null
  onSelect: (id: number) => void
  onAddSource: () => void
  c: (key: string, params?: Record<string, string | number>) => string
  lang: DirectionLang
  numerals: string | null
  t: (key: string) => string
}) {
  return (
    <GlassPanel as="div" radius={18} className="p-0">
      <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2 dark:border-(--hub-border)">
        <span className="text-xs uppercase tracking-wide text-tertiary">
          {c('c.sort')}: {c('c.progress')}
        </span>
        <span className="text-xs text-tertiary">{c('a.sources', { count: sources.length })}</span>
      </div>
      {sources.length === 0 ? (
        <div className="px-4 py-6">
          <h2 className="text-base font-semibold text-strong">{c('c.emptyTitle')}</h2>
          <p className="mt-1 text-sm text-secondary">{c('c.emptyBody')}</p>
          <Button variant="primary" className="mt-3" onClick={onAddSource}>
            <Plus className="h-4 w-4" aria-hidden /> {c('c.add')}
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
          {sources.map((source) => (
            <li key={source.id}>
              <button
                type="button"
                onClick={() => onSelect(source.id)}
                aria-pressed={source.id === activeId}
                className="block min-h-11 w-full px-4 py-3 text-start"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span dir="auto" className="min-w-0 truncate text-sm font-medium text-body">
                    {source.title}
                  </span>
                  <span className="shrink-0 text-xs text-tertiary">
                    {pct(source.position, lang, numerals)}
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar
                    percent={source.position}
                    label={c('a.progress', { percent: pct(source.position, lang, numerals) })}
                    className="h-1"
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-tertiary">
                  <span>{kindLabel(source.kind, t)}</span>
                  <span>
                    {c('c.lastOpened')}:{' '}
                    {lastOpened(source.lastReadAt, c('c.never'), lang, numerals)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  )
}

export function ReadingDirections(props: ReadingDirectionsProps) {
  const { variant, lang, sources, detail, onSelect, onContinue, onAddSource, t } = props
  const numerals = useStoredSetting<string>('language.numerals')
  const c = directionCopy(READING_DIRECTION_COPY, lang, numerals)
  const [shelfOpen, setShelfOpen] = useState(false)
  // Direction A opens the study modes from the action row; a permanent strip above the passage
  // would compete with the passage for the top of the page, which is the thing A must not do.
  const [modesOpen, setModesOpen] = useState(false)

  if (variant === 'a') {
    const source = detail?.source
    const modes = [
      {
        key: 'incremental',
        label: t('l6rs.studyTab.incremental'),
        icon: <BookOpen className="h-3.5 w-3.5" aria-hidden />,
      },
      {
        key: 'sq3r',
        label: t('l6rs.studyTab.sq3r'),
        icon: <ListChecks className="h-3.5 w-3.5" aria-hidden />,
      },
      {
        key: 'exposure',
        label: t('l6rs.studyTab.ledger'),
        icon: <Sparkles className="h-3.5 w-3.5" aria-hidden />,
      },
    ]
    const currentMode = modes.find((mode) => mode.key === props.mode) ?? modes[0]
    return (
      <MotionSurface id="reading.page" as="div" className="space-y-4">
        <PageHeader
          title={c('a.title')}
          subtitle={c('a.subtitle')}
          actions={
            // One action means one. With nothing on the shelf the card's button is the action, and a
            // second identical button in the header makes the page look unsure of its own first
            // sentence. Once a source is open the card carries Continue, Shelf and the modes, so the
            // header is where adding lives again.
            detail && source ? (
              <Button variant="ghost" onClick={onAddSource}>
                <Plus className="h-4 w-4" aria-hidden /> {c('a.add')}
              </Button>
            ) : undefined
          }
        />

        <div className={shelfOpen ? 'flex flex-col gap-4 md:flex-row md:items-start' : 'contents'}>
          {detail && source ? (
            <GlassPanel as="div" radius={18} className="w-fit max-w-full p-4">
              {/* Title, progress and passage are the source's own content, so they take their
                direction from it: an English book inside an Arabic app reads as one English
                block, and an Arabic book inside an English app flips the same way. The action
                row below stays with the UI locale because it is the app's chrome. */}
              <div dir="auto">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  {/* No dir on the title: an element with its own dir is treated as an object
                  replacement character when an ancestor resolves dir="auto", so the block would
                  take its direction from the Arabic progress label instead of the title. */}
                  <h2 className="min-w-0 truncate text-lg font-semibold text-strong">
                    {source.title}
                  </h2>
                  <span className="text-xs text-tertiary">
                    {c('a.progress', { percent: pct(source.position, lang, numerals) })}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar
                    percent={source.position}
                    label={c('a.progress', { percent: pct(source.position, lang, numerals) })}
                    className="h-1"
                  />
                </div>
                <div className="mt-3 max-h-[52vh] max-w-[62ch] overflow-y-auto text-sm leading-relaxed">
                  <Markdown>{detail.fragment.text}</Markdown>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <Button variant="primary" onClick={onContinue}>
                  {detail.fragment.done ? c('a.atEnd') : c('a.continue')}
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                </Button>
                <Button variant="ghost" onClick={() => setShelfOpen((open) => !open)}>
                  <BookOpen className="h-4 w-4" aria-hidden /> {c('a.shelf')} ·{' '}
                  {c('a.sources', { count: sources.length })}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setModesOpen((open) => !open)}
                  aria-expanded={modesOpen}
                  aria-controls="reading-modes"
                >
                  {currentMode.icon} {currentMode.label}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${modesOpen ? 'rotate-180' : ''}`}
                    aria-hidden
                  />
                </Button>
              </div>
              {modesOpen && (
                <div id="reading-modes" className="mt-2 flex flex-wrap gap-2">
                  {modes.map((mode) => (
                    <button
                      key={mode.key}
                      type="button"
                      aria-pressed={props.mode === mode.key}
                      onClick={() => {
                        props.onMode(mode.key as typeof props.mode)
                        setModesOpen(false)
                      }}
                      className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs ${
                        props.mode === mode.key
                          ? 'border-indigo-500 bg-indigo-500/10 text-body'
                          : 'border-neutral-200 text-secondary dark:border-(--hub-border)'
                      }`}
                    >
                      {mode.icon}
                      {mode.label}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-xs text-tertiary">
                {c('a.words', { count: detail.fragment.words })}
              </p>
            </GlassPanel>
          ) : (
            <GlassPanel as="div" radius={18} className="w-fit max-w-full p-4">
              <h2 className="text-base font-semibold text-strong">{c('a.emptyTitle')}</h2>
              <p className="mt-1 text-sm text-secondary">{c('a.emptyBody')}</p>
              <Button variant="primary" className="mt-3" onClick={onAddSource}>
                <Plus className="h-4 w-4" aria-hidden /> {c('a.add')}
              </Button>
            </GlassPanel>
          )}

          {shelfOpen && (
            <div className="md:w-72 md:shrink-0">
              <ShelfList
                sources={sources}
                activeId={props.activeId}
                onSelect={onSelect}
                onAddSource={onAddSource}
                c={c}
                lang={lang}
                numerals={numerals}
                t={t}
              />
            </div>
          )}
        </div>

        <p className="text-xs text-tertiary">{c('a.toolsLine')}</p>
      </MotionSurface>
    )
  }

  if (variant === 'b') {
    return (
      <MotionSurface id="reading.page" as="div" className="space-y-3">
        <PageHeader
          title={c('b.title')}
          subtitle={c('b.subtitle')}
          actions={
            <Button variant="ghost" onClick={onAddSource}>
              <Plus className="h-4 w-4" aria-hidden /> {c('a.add')}
            </Button>
          }
        />
        <div className="[&_button]:min-h-11">
          <Tabs
            label={c('b.mode')}
            value={props.mode}
            onChange={props.onMode}
            items={[
              {
                key: 'incremental',
                label: t('l6rs.studyTab.incremental'),
                icon: <BookOpen className="h-3.5 w-3.5" />,
              },
              {
                key: 'sq3r',
                label: t('l6rs.studyTab.sq3r'),
                icon: <ListChecks className="h-3.5 w-3.5" />,
              },
              {
                key: 'exposure',
                label: t('l6rs.studyTab.ledger'),
                icon: <Sparkles className="h-3.5 w-3.5" />,
              },
            ]}
          />
        </div>
        {detail ? (
          <GlassPanel as="div" radius={18} className="p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 dir="auto" className="min-w-0 truncate text-base font-semibold text-strong">
                {detail.source.title}
              </h2>
              <span className="shrink-0 text-xs text-tertiary">
                {c('a.progress', { percent: pct(detail.source.position, lang, numerals) })}
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar
                percent={detail.source.position}
                label={c('a.progress', { percent: pct(detail.source.position, lang, numerals) })}
                className="h-1"
              />
            </div>
            <div className="mt-3 max-h-[54vh] max-w-[68ch] overflow-y-auto text-[0.9375rem] leading-7">
              <Markdown>{detail.fragment.text}</Markdown>
            </div>
            <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
              <Button variant="primary" onClick={onContinue}>
                {detail.fragment.done ? c('a.atEnd') : c('a.continue')}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
              </Button>
              {/* No pace line: this fixture has no reading sessions, so the direction says so
                  instead of printing a default minutes-left. */}
              <p className="mt-2 text-xs text-tertiary">{c('b.noSignal')}</p>
            </div>
          </GlassPanel>
        ) : (
          <GlassPanel as="div" radius={18} className="p-4">
            <h2 className="text-base font-semibold text-strong">{c('a.emptyTitle')}</h2>
            <p className="mt-1 text-sm text-secondary">{c('a.emptyBody')}</p>
          </GlassPanel>
        )}

        {/* The shelf as one rail: it keeps its place and its structure whether or not there is a source. */}
        <nav
          aria-label={c('b.shelfRail')}
          className="mt-3 -mx-4 border-t border-neutral-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/95"
        >
          {/* The shelf rail can outgrow a 360 card, so it carries the fade cue rather than cutting a
              source at the edge with no sign that more of them exist. */}
          <Scroller className="pb-1 [scrollbar-width:none]">
            <ul className="flex w-max gap-2">
              {sources.map((source) => {
                const active = source.id === props.activeId
                return (
                  <li key={source.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelect(source.id)}
                      aria-pressed={active}
                      className={`flex h-11 max-w-[190px] items-center gap-2 rounded-xl border px-3 text-xs ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/10 text-body'
                          : 'border-neutral-200 text-secondary dark:border-(--hub-border)'
                      }`}
                    >
                      <span dir="auto" className="truncate">
                        {source.title}
                      </span>
                      <span className="shrink-0 text-tertiary">
                        {pct(source.position, lang, numerals)}
                      </span>
                    </button>
                  </li>
                )
              })}
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={onAddSource}
                  className="flex h-11 items-center gap-1 rounded-xl border border-dashed border-neutral-300 px-3 text-xs text-secondary dark:border-(--hub-border) [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                >
                  <Plus className="h-4 w-4" aria-hidden /> {c('b.add')}
                </button>
              </li>
            </ul>
          </Scroller>
        </nav>
      </MotionSurface>
    )
  }

  // Direction C: the shelf is the page, and opening a source is a navigation, not a second column.
  const recent = sources.find((source) => source.lastReadAt) ?? null
  return (
    <MotionSurface id="reading.page" as="div" className="space-y-4">
      <PageHeader
        title={c('c.title')}
        subtitle={c('c.subtitle')}
        actions={
          <Button variant="primary" onClick={onAddSource}>
            <Plus className="h-4 w-4" aria-hidden /> {c('c.add')}
          </Button>
        }
      />

      {recent && (
        <GlassPanel as="div" radius={18} className="p-4">
          <p className="text-xs uppercase tracking-wide text-tertiary">{c('c.continueCard')}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 dir="auto" className="min-w-0 truncate text-lg font-semibold text-strong">
              {recent.title}
            </h2>
            <span className="text-xs text-tertiary">
              {c('a.progress', { percent: pct(recent.position, lang, numerals) })}
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar
              percent={recent.position}
              label={c('a.progress', { percent: pct(recent.position, lang, numerals) })}
              className="h-1"
            />
          </div>
          <Button variant="primary" className="mt-3" onClick={() => onSelect(recent.id)}>
            {c('c.continue')}
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </Button>
        </GlassPanel>
      )}

      <ShelfList
        sources={sources}
        activeId={props.activeId}
        onSelect={onSelect}
        onAddSource={onAddSource}
        c={c}
        lang={lang}
        numerals={numerals}
        t={t}
      />

      <p className="text-xs text-tertiary">{c('c.toolsLine')}</p>
    </MotionSurface>
  )
}
