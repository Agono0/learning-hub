'use client'

/**
 * "One thing at a time": the page is one decision, with the rest of today behind it.
 *
 * One card carries the primary button. The named tabs above the week strip are the other cards,
 * so nothing is hidden without a word for it. The review card is pinned first; the rest reorder
 * and hide, and the sections below the deck do too.
 */
import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { GlassPanel } from '@/components/ui/glass-panel'
import { useDashCopy } from '@/lib/dashboard-copy'
import {
  Editable,
  WeekStrip,
  WidgetBlock,
  actionFacts,
  availableActions,
  isAction,
  widgetTitle,
} from './blocks'
import type { DashboardSystem, SystemRenderProps } from './types'

function DeckView({ data, order, hidden, edit, move, toggleHidden, pinned }: SystemRenderProps) {
  const cp = useDashCopy()
  const { c } = cp
  const actions = availableActions(data).filter((id) => !hidden.includes(id))
  const [index, setIndex] = React.useState(0)
  // "Also on today" stays folded: a deck's promise is one thing at a time, so the rest of the page
  // waits behind one labelled row instead of arriving as six more cards.
  const [also, setAlso] = React.useState(false)
  const activeId = actions[Math.min(index, Math.max(0, actions.length - 1))]
  const active = activeId ? actionFacts(activeId, data, cp) : null
  const below = order.filter((id) => !isAction(id) && !pinned.includes(id))

  return (
    <div>
      <p className="-mt-1 mb-3 text-13 leading-relaxed text-secondary">
        {c('dash.deck.lede', 'One thing at a time. Flip when you are done.')}
      </p>

      {active ? (
        <GlassPanel radius={18} className="p-4">
          <div className="flex items-center gap-2 text-ac-text">
            {active.icon}
            <span className="text-12 font-medium">
              {activeId === pinned[0]
                ? c('dash.deck.ready', 'Ready for you')
                : c('dash.deck.also', 'Also waiting')}
            </span>
          </div>
          <h2 className="mt-2.5 text-21 font-semibold leading-tight text-strong">
            {active.title}
          </h2>
          <p className="mt-1.5 text-13 leading-relaxed text-secondary">{active.detail}</p>
          <p className="mt-2.5 text-11 text-tertiary">{active.meta}</p>
          <div className="mt-3.5 flex items-center gap-2">
            <Link href={active.href} className="btn h-11 flex-1 text-sm">
              {active.cta}
              <ArrowRight className="ms-1 h-4 w-4 rtl:-scale-x-100" aria-hidden />
            </Link>
            {actions.length > 1 && (
              <button
                type="button"
                onClick={() => setIndex((index + 1) % actions.length)}
                className="btn-ghost h-11 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 text-sm"
              >
                {c('dash.deck.notNow', 'Not now')}
              </button>
            )}
          </div>
        </GlassPanel>
      ) : (
        <GlassPanel as="p" radius={18} className="p-4 text-13 text-secondary">
          {c('dash.deck.none', 'Everything is hidden. Use the edit control to bring a card back.')}
        </GlassPanel>
      )}

      {actions.length > 1 && (
        <div
          className="mt-3 flex items-center gap-1.5"
          role="tablist"
          aria-label={c('dash.deck.tablist', 'Today')}
        >
          {actions.map((id, i) => {
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={i === Math.min(index, actions.length - 1)}
                onClick={() => setIndex(i)}
                className={`flex-1 rounded-full px-2 py-1.5 text-11 transition-colors ${
                  i === Math.min(index, actions.length - 1)
                    ? 'bg-[color-mix(in_oklab,var(--ac-mid)_18%,transparent)] font-medium text-ac-text ring-1 ring-[var(--ac-mid)]'
                    : 'bg-neutral-100 text-tertiary hover:text-secondary dark:bg-(--hub-panel-2)'
                }`}
              >
                {id === 'action-review'
                  ? c('dash.deck.tab.review', 'Review')
                  : id === 'action-focus'
                    ? c('dash.deck.tab.focus', 'Focus')
                    : c('dash.deck.tab.continue', 'Continue')}
              </button>
            )
          })}
        </div>
      )}

      <WeekStrip data={data} />

      <section className="mt-5" aria-label={c('dash.deck.alsoToday', 'Also on today')}>
        <button
          type="button"
          onClick={() => setAlso((v) => !v)}
          aria-expanded={also}
          className="panel-inset flex w-full items-center justify-between px-3.5 py-3 text-start"
        >
          <span className="text-13 text-secondary">
            {c('dash.deck.alsoToday', 'Also on today')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-tertiary transition-transform ${also ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {/* Editing opens the folded section: the rows inside it are what can be reordered or hidden. */}
        <div className={also || edit ? 'mt-2 space-y-2' : 'hidden'}>
          {below.map((id, i) => (
            <Editable
              key={id}
              edit={edit}
              label={widgetTitle(id, c)}
              canUp={i > 0}
              canDown={i < below.length - 1}
              hidden={hidden.includes(id)}
              canHide
              onUp={() => move(id, -1)}
              onDown={() => move(id, 1)}
              onHide={() => toggleHidden(id)}
            >
              <WidgetBlock id={id} data={data} />
            </Editable>
          ))}
        </div>
      </section>
    </div>
  )
}

export const DECK: DashboardSystem = {
  id: 'deck',
  kind: 'blocks',
  label: 'One thing at a time',
  blurb: 'One card with one button. Flip to the next thing when you are done.',
  items: [
    'action-review',
    'action-focus',
    'action-continue',
    'agenda',
    'quote',
    'analytics-glimpse',
    'recent-pinned',
    'timeline',
    'insights',
  ],
  pinned: ['action-review'],
  edit: {
    controlLabel: 'Edit cards',
    rule: 'The review card stays first. Reorder or hide the rest.',
    canReorder: true,
    canHide: true,
    usesGrid: false,
  },
  Component: DeckView,
}
