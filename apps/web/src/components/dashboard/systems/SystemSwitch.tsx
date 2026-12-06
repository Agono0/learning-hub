'use client'

/**
 * "Ways to see today": the control that names the systems in words and switches between them.
 *
 * It states the two things a person needs before they press anything: what each way is for, and
 * that switching keeps each way's own arrangement. Nothing here is a numbered option or a colour
 * swatch; each row is a name, a line, and a check on the one you are using. A choice that could not
 * be kept says so in the panel instead of closing silently, and Escape closes the panel and returns
 * focus to the button that opened it.
 */
import React from 'react'
import { Check, ChevronDown, LayoutTemplate } from 'lucide-react'
import { useDashCopy } from '@/lib/dashboard-copy'
import { DASHBOARD_SYSTEMS } from './registry'
import { systemBlurb, systemLabel } from './copy'

export function SystemSwitch({
  activeId,
  onChoose,
}: {
  activeId: string
  /** Returns true when the choice was kept (saved), false when it could not be. */
  onChoose: (id: string) => boolean
}) {
  const { c } = useDashCopy()
  const [open, setOpen] = React.useState(false)
  const [notSaved, setNotSaved] = React.useState(false)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const active = DASHBOARD_SYSTEMS.find((s) => s.id === activeId) ?? DASHBOARD_SYSTEMS[0]!

  const close = () => {
    setOpen(false)
    setNotSaved(false)
    triggerRef.current?.focus()
  }

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation()
          close()
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setNotSaved(false)
          setOpen((v) => !v)
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="btn-ghost inline-flex h-10 min-w-0 items-center gap-2 px-3 text-12 sm:max-w-[15rem] [@media(pointer:coarse)]:min-h-11"
      >
        <LayoutTemplate className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 truncate">{systemLabel(c, active)}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label={c('dash.system.close', 'Close')}
            className="fixed inset-0 z-40 cursor-default"
            onClick={close}
          />
          <div
            role="listbox"
            aria-label={c('dash.system.title', 'Ways to see today')}
            className="panel absolute end-0 z-50 mt-2 w-[19rem] p-1.5"
          >
            <p className="px-2 py-1.5 text-11 text-tertiary">
              {c('dash.system.title', 'Ways to see today')}
            </p>
            {DASHBOARD_SYSTEMS.map((s) => {
              const current = s.id === active.id
              return (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={current}
                  onClick={() => {
                    if (onChoose(s.id)) {
                      close()
                    } else {
                      setNotSaved(true)
                    }
                  }}
                  className={`flex w-full items-start gap-2 rounded-lg px-2 py-2 text-start transition-colors ${
                    current
                      ? 'bg-[color-mix(in_oklab,var(--ac-mid)_14%,transparent)] ring-1 ring-[var(--ac-mid)]'
                      : 'hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                  }`}
                >
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center">
                    {current ? (
                      <Check className="h-3.5 w-3.5 text-ac-text" aria-hidden />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-neutral-300 dark:bg-(--hub-border-strong)" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-13 font-medium text-strong">
                      {systemLabel(c, s)}
                    </span>
                    <span className="mt-0.5 block text-11 leading-relaxed text-tertiary">
                      {systemBlurb(c, s)}
                    </span>
                  </span>
                </button>
              )
            })}
            {notSaved && (
              <p role="alert" className="text-danger-text px-2 pt-2 text-11 leading-relaxed">
                {c(
                  'dash.system.notSaved',
                  'That choice could not be saved. Your current way is unchanged.',
                )}
              </p>
            )}
            <p className="mt-1 border-t border-neutral-200 dark:border-(--hub-border) px-2 pb-1 pt-2 text-11 leading-relaxed text-tertiary">
              {c(
                'dash.system.keeps',
                'Each way of seeing today keeps its own arrangement. Switching never changes the others.',
              )}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
