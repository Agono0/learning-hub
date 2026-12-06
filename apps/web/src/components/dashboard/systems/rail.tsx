'use client'

/**
 * "Today in order": the page is today's plan on one rail.
 *
 * The current stop is open and carries the primary button; every other stop opens in place. The
 * review stop is pinned first (the queue is the thing that decays), everything after it is the
 * person's to reorder and hide.
 */
import React from 'react'
import { ChevronDown } from 'lucide-react'
import { useDashCopy } from '@/lib/dashboard-copy'
import {
  ActionSurface,
  Editable,
  WeekStrip,
  WidgetBlock,
  actionFacts,
  isAction,
  widgetTitle,
} from './blocks'
import type { DashboardSystem, SystemRenderProps } from './types'

function Stop({
  label,
  title,
  detail,
  open,
  onToggle,
  children,
  done,
  quiet,
}: {
  label?: string
  title: string
  detail?: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
  done?: boolean
  /** Context rows sit quieter than the steps of the plan. */
  quiet?: boolean
}) {
  return (
    <li className="relative ps-7">
      <span
        aria-hidden
        className={`absolute start-0 top-3.5 grid h-[17px] w-[17px] place-items-center rounded-full border ${
          open
            ? 'border-[var(--ac-mid)] bg-[var(--ac-mid)] text-white dark:text-[var(--hub-bg)]'
            : done
              ? 'border-neutral-300 dark:border-[var(--hub-border-strong)] bg-neutral-100 text-status-success-text dark:bg-(--hub-panel-2)'
              : 'border-neutral-300 dark:border-(--hub-border-strong) bg-white dark:bg-(--hub-bg) text-tertiary'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      <div
        className={`rounded-xl border transition-colors ${
          open
            ? 'border-[var(--ac-mid)] bg-[color-mix(in_oklab,var(--ac-mid)_10%,transparent)]'
            : 'border-transparent'
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
        >
          <span className="min-w-0 flex-1">
            {label && <span className="block text-[11px] font-medium text-tertiary">{label}</span>}
            <span
              className={
                quiet
                  ? 'mt-0.5 block text-[13px] font-medium leading-snug text-secondary'
                  : 'mt-0.5 block text-[15px] font-semibold leading-snug text-strong'
              }
            >
              {title}
            </span>
            {detail && (
              <span className="mt-0.5 block text-[12px] leading-relaxed text-secondary">
                {detail}
              </span>
            )}
          </span>
          <ChevronDown
            className={`mt-1 h-4 w-4 shrink-0 text-tertiary transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {open && <div className="px-3 pb-3 ps-3">{children}</div>}
      </div>
    </li>
  )
}

function RailView({ data, order, hidden, edit, move, toggleHidden, pinned }: SystemRenderProps) {
  const cp = useDashCopy()
  const { c } = cp
  const [open, setOpen] = React.useState<string>('action-review')
  const stops = order.filter((id) => !pinned.includes(id))
  const shown = stops.filter((id) => !hidden.includes(id))
  // Steps are the plan; everything else is context. One quiet heading keeps them from reading as
  // nine more steps, without hiding anything behind another tap.
  const firstExtra = stops.findIndex((id) => !isAction(id))

  return (
    <div>
      <p className="-mt-1 text-[13px] leading-relaxed text-secondary">
        {c('dash.rail.lede', 'Your day in order. Tap a step to open it.')}
      </p>

      <ol className="relative mt-3 space-y-1">
        <span
          aria-hidden
          style={{
            position: 'absolute',
            insetInlineStart: 8,
            top: 20,
            bottom: 40,
            width: 1,
            background: 'var(--hub-border)',
          }}
        />
        {pinned.map((id) => {
          if (!isAction(id)) return null
          const facts = actionFacts(id, data, cp)
          if (!facts) return null
          return (
            <Stop
              key={id}
              label={c('dash.rail.now', 'Now')}
              title={facts.title}
              detail={facts.meta}
              open={open === id}
              onToggle={() => setOpen(open === id ? '' : id)}
            >
              <ActionSurface facts={facts} shape="stop" open compact onPick={() => undefined} />
            </Stop>
          )
        })}
        {stops.map((id, i) => {
          const facts = isAction(id) ? actionFacts(id, data, cp) : null
          const label = facts ? c('dash.rail.next', 'Next') : undefined
          return (
            <React.Fragment key={id}>
              {i === firstExtra && firstExtra > 0 && (
                <li className="ps-7 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wide text-tertiary">
                  {c('dash.rail.also', 'Also on today')}
                </li>
              )}
              <Editable
                key={id}
                edit={edit}
                label={facts ? facts.title : widgetTitle(id, c)}
                canUp={i > 0}
                canDown={i < stops.length - 1}
                hidden={hidden.includes(id)}
                canHide
                onUp={() => move(id, -1)}
                onDown={() => move(id, 1)}
                onHide={() => toggleHidden(id)}
              >
                {facts ? (
                  <Stop
                    label={label}
                    title={facts.title}
                    detail={facts.meta}
                    open={open === id}
                    onToggle={() => setOpen(open === id ? '' : id)}
                  >
                    <ActionSurface
                      facts={facts}
                      shape="stop"
                      open={open === id}
                      compact
                      onPick={() => undefined}
                    />
                  </Stop>
                ) : (
                  <Stop
                    title={widgetTitle(id, c)}
                    open={open === id}
                    onToggle={() => setOpen(open === id ? '' : id)}
                  >
                    <WidgetBlock id={id} data={data} />
                  </Stop>
                )}
              </Editable>
            </React.Fragment>
          )
        })}
        {shown.length === 0 && !edit && (
          <li className="ps-7 text-[12px] text-tertiary">
            {c('dash.rail.empty', 'Nothing else on today. Use the edit control to add steps back.')}
          </li>
        )}
      </ol>

      <WeekStrip data={data} />

      <p className="mt-5 flex items-center justify-center text-[12px] text-tertiary">
        {c('dash.rail.footnote', 'You can stop any time. Nothing here expires today.')}
      </p>
    </div>
  )
}

export const RAIL: DashboardSystem = {
  id: 'rail',
  kind: 'blocks',
  label: 'Today in order',
  blurb: 'A plan for today: the current step is open, the rest follow in order.',
  items: [
    'action-review',
    'action-focus',
    'action-continue',
    'agenda',
    'quote',
    'analytics-glimpse',
    'untested',
    'prototype-exemplar',
    'recent-pinned',
    'timeline',
    'insights',
  ],
  pinned: ['action-review'],
  edit: {
    controlLabel: 'Edit plan',
    rule: 'The review step stays first. Reorder or hide the steps after it.',
    canReorder: true,
    canHide: true,
    usesGrid: false,
  },
  Component: RailView,
}
