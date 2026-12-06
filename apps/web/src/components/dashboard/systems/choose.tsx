'use client'

/**
 * "Choose what's next": the page is a question with three answers.
 *
 * Fixed spine: review, focus, continue, always in that order. Nothing below is hidden by that;
 * the sections under "More" are the person's to reorder and hide, and the edit control says so.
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
  availableActions,
  isAction,
  widgetTitle,
} from './blocks'
import type { SystemRenderProps } from './types'
import type { DashboardSystem } from './types'

function ChooseView({ data, order, hidden, edit, move, toggleHidden, pinned }: SystemRenderProps) {
  const cp = useDashCopy()
  const { c } = cp
  const [picked, setPicked] = React.useState<string>('action-review')
  const [touched, setTouched] = React.useState(false)
  const [more, setMore] = React.useState(false)

  const actions = availableActions(data)
  const rest = order.filter((id) => !isAction(id) && !pinned.includes(id))
  const shown = rest.filter((id) => !hidden.includes(id))

  return (
    <div>
      <p className="-mt-1 mb-3 text-[13px] leading-relaxed text-secondary">
        {c('dash.choose.lede', 'Three things you can start now. Everything else is below.')}
      </p>

      <div className="space-y-2.5">
        {actions.map((id) => {
          const facts = actionFacts(id, data, cp)
          if (!facts) return null
          return (
            <ActionSurface
              key={id}
              facts={facts}
              shape="choice"
              picked={picked === id}
              suggested={id === 'action-review' && !touched}
              onPick={() => {
                setPicked(id)
                setTouched(true)
              }}
            />
          )
        })}
      </div>

      <WeekStrip data={data} />

      <section className="mt-5" aria-label={c('dash.more.title', 'More')}>
        <h2 className="px-1 text-[13px] font-medium text-secondary">
          {c('dash.more.title', 'More')}
        </h2>
        <button
          type="button"
          onClick={() => setMore((v) => !v)}
          aria-expanded={more}
          className="panel-inset mt-2 flex w-full items-center justify-between px-3.5 py-3 text-start"
        >
          <span className="text-[13px] text-secondary">
            {c('dash.more.summary', 'Agenda, quote, momentum')}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-tertiary transition-transform ${more ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {(more || edit) && (
          <div className="mt-2 space-y-2">
            {rest.map((id, i) => (
              <Editable
                key={id}
                edit={edit}
                label={widgetTitle(id, c)}
                canUp={i > 0}
                canDown={i < rest.length - 1}
                hidden={hidden.includes(id)}
                canHide
                onUp={() => move(id, -1)}
                onDown={() => move(id, 1)}
                onHide={() => toggleHidden(id)}
              >
                <WidgetBlock id={id} data={data} />
              </Editable>
            ))}
            {shown.length === 0 && !edit && (
              <p className="px-1 text-[12px] text-tertiary">
                {c(
                  'dash.more.empty',
                  'Everything else is hidden. Use the edit control to bring it back.',
                )}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export const CHOOSE: DashboardSystem = {
  id: 'choose',
  kind: 'blocks',
  label: 'Choose what is next',
  blurb: 'Three things you can start, and everything else one tap below.',
  items: [
    'action-review',
    'action-focus',
    'action-continue',
    'quote',
    'agenda',
    'analytics-glimpse',
    'untested',
    'prototype-exemplar',
    'recent-pinned',
    'timeline',
    'insights',
  ],
  pinned: ['action-review', 'action-focus', 'action-continue'],
  edit: {
    controlLabel: 'Edit sections',
    rule: 'The three choices stay in this order. Reorder or hide the sections below.',
    canReorder: true,
    canHide: true,
    usesGrid: false,
  },
  Component: ChooseView,
}
