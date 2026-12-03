'use client'

/**
 * A counter block (DSG-13900..13904): one number the person steps up and down, and the short label
 * they typed. It starts at zero, a press is one step, a held key is still one step, and a press at
 * either end does nothing and says nothing. The number is drawn in the page's digits and never
 * shortened. A reset is offered only once there is something to reset, says what it will do, and
 * asks for a second press so a stray tap cannot wipe a count. Nothing here keeps a history.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  COUNTER_DOWN_KEY,
  COUNTER_LABEL_KEY,
  COUNTER_RESET_CONFIRM_KEY,
  COUNTER_RESET_KEY,
  COUNTER_UP_KEY,
  counterView,
  type CounterState,
} from '@learning-hub/core/blocks/counter'
import { cx } from '@/ui/cx'

const ARMED_MS = 4000

export function CounterBlock({
  state,
  locale,
  numerals,
  locked = false,
  onChange,
}: {
  state: CounterState
  /** The page's own language, which the number's digits and direction follow. */
  locale: string
  numerals?: string | null
  /** A locked page takes no step at all (DSG-13901.6). */
  locked?: boolean
  /** Called with the whole counter after each step, so the caller saves at once. */
  onChange: (next: CounterState) => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = counterView(state, locale, numerals)
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!armed) return
    timer.current = setTimeout(() => setArmed(false), ARMED_MS)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [armed])

  function step(delta: 1 | -1) {
    if (locked) return
    if (delta === 1) {
      if (view.atTop) return
      onChange({ ...state, value: state.value + 1 })
      return
    }
    if (view.atFloor) return
    onChange({ ...state, value: state.value - 1 })
  }

  /** A held key repeats keydown; only the first press counts (DSG-13901.2). */
  function onStepKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, delta: 1 | -1) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (event.repeat) return
    step(delta)
  }

  function pressReset() {
    if (locked) return
    if (!armed) {
      setArmed(true)
      return
    }
    setArmed(false)
    onChange({ ...state, value: 0 })
  }

  const stepButton = (delta: 1 | -1) => (
    <button
      type="button"
      aria-label={t(delta === 1 ? COUNTER_UP_KEY : COUNTER_DOWN_KEY)}
      aria-disabled={locked || (delta === 1 ? view.atTop : view.atFloor)}
      onClick={() => step(delta)}
      onKeyDown={(event) => onStepKeyDown(event, delta)}
      data-counter-step={delta === 1 ? 'up' : 'down'}
      className={cx(
        'h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-7 shrink-0 rounded-full border border-black/10 text-sm leading-none text-secondary transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/15',
        locked || (delta === 1 ? view.atTop : view.atFloor)
          ? 'opacity-40'
          : 'hover:bg-neutral-900/5 dark:hover:bg-white/5',
      )}
    >
      {delta === 1 ? '+' : '−'}
    </button>
  )

  return (
    <div
      dir={dir}
      role="group"
      aria-label={t(COUNTER_LABEL_KEY)}
      data-counter
      className="flex items-center gap-2 rounded-2xl border border-black/5 bg-white/70 px-2 py-1.5 backdrop-blur-sm dark:border-white/10 dark:bg-white/5"
    >
      {stepButton(-1)}
      <span
        aria-live="off"
        aria-label={t(COUNTER_LABEL_KEY)}
        data-counter-value
        className="min-w-[2ch] text-center text-base tabular-nums text-body"
      >
        {view.text}
      </span>
      {stepButton(1)}
      <input
        value={state.label}
        aria-label={t(COUNTER_LABEL_KEY)}
        placeholder=""
        onChange={(event) => onChange({ ...state, label: event.target.value })}
        disabled={locked}
        data-counter-label
        className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-0.5 text-xs text-secondary placeholder:text-tertiary focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
      />
      {view.canReset && (
        <button
          type="button"
          onClick={pressReset}
          onBlur={() => setArmed(false)}
          aria-pressed={armed}
          data-counter-reset
          data-armed={armed || undefined}
          className={cx(
            'shrink-0 rounded-lg px-1.5 py-0.5 text-[10px] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
            armed
              ? 'bg-neutral-900/10 text-body dark:bg-white/15'
              : 'text-tertiary hover:bg-neutral-900/5 dark:hover:bg-white/5',
          )}
        >
          {t(armed ? COUNTER_RESET_CONFIRM_KEY : COUNTER_RESET_KEY)}
        </button>
      )}
    </div>
  )
}
