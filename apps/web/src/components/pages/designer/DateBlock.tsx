'use client'

/**
 * A date block (DSG-14300..14304): one day, drawn in the page's own language, picked from a small
 * calendar and never typed by hand. The block starts empty and says nothing about being empty; the
 * picker opens on the month the block holds, moves with the arrow keys, Page Up and Page Down, Home
 * and End, and closes on Escape leaving the block exactly as it was. A picked day shows at once and
 * carries no time of day, no repeat and no reminder.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  DATE_LABEL_KEY,
  DATE_NEXT_MONTH_KEY,
  DATE_PICK_KEY,
  DATE_PREV_MONTH_KEY,
  dateBlockView,
  dayLabel,
  dayText,
  monthCells,
  monthLabel,
  monthOf,
  moveDay,
  stepMonth,
  weekStartOf,
  weekdayLabels,
  type DayKey,
  type DayParts,
} from '@learning-hub/core/blocks/date'
import { cx } from '@/ui/cx'

const MOVE_KEYS: DayKey[] = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]

function todayParts(): DayParts {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }
}

export function DateBlock({
  day,
  locale,
  numerals,
  onChange,
}: {
  /** The day the block holds, as the page stores it, or null. */
  day: string | null
  /** The page's own language, which the day and the calendar follow. */
  locale: string
  numerals?: string | null
  onChange: (day: string) => void
}) {
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const view = dateBlockView({ day, locale, numerals })
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => monthOf(day, todayParts()))
  const [cursor, setCursor] = useState<string | null>(null)
  const gridRef = useRef<HTMLDivElement | null>(null)
  const dayRefs = useRef(new Map<string, HTMLButtonElement>())

  const weekStart = weekStartOf(locale)
  const cells = monthCells(month.year, month.month, weekStart)

  function openPicker() {
    const start = monthOf(day, todayParts())
    setMonth(start)
    setCursor(day ?? dayText({ ...start, day: 1 }))
    setOpen(true)
  }

  useEffect(() => {
    if (!open || !cursor) return
    dayRefs.current.get(cursor)?.focus()
  }, [open, cursor, month])

  function move(next: string) {
    setCursor(next)
    const parts = next.split('-')
    const year = Number(parts[0])
    const monthNumber = Number(parts[1])
    if (year !== month.year || monthNumber !== month.month) setMonth({ year, month: monthNumber })
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      return
    }
    if (!cursor) return
    if (MOVE_KEYS.includes(event.key as DayKey)) {
      event.preventDefault()
      move(moveDay(cursor, event.key as DayKey, weekStart, view.dir))
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onChange(cursor)
      setOpen(false)
    }
  }

  function pick(next: string) {
    onChange(next)
    setOpen(false)
  }

  return (
    <div dir={view.dir} className="relative" data-date-block>
      {view.text ? (
        <button
          type="button"
          onClick={openPicker}
          aria-label={`${t(DATE_LABEL_KEY)}: ${view.text}`}
          aria-expanded={open}
          data-date-value
          className="rounded-xl px-1 text-base text-body hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          {view.text}
        </button>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          aria-label={t(DATE_PICK_KEY)}
          aria-expanded={open}
          data-date-empty
          className="rounded-xl border border-dashed border-black/15 px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/20 dark:hover:bg-white/5"
        >
          {t(DATE_PICK_KEY)}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={t(DATE_LABEL_KEY)}
          onKeyDown={onKeyDown}
          data-date-picker
          className="absolute start-0 top-full z-20 mt-2 w-[17.5rem] rounded-2xl border border-black/10 bg-white/85 p-2.5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/85"
        >
          <div className="mb-1.5 flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label={t(DATE_PREV_MONTH_KEY)}
              onClick={() => setMonth(stepMonth(month.year, month.month, -1))}
              className="rounded-lg px-2 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
            >
              ‹
            </button>
            <span className="text-xs font-medium text-body" data-date-month>
              {monthLabel(month.year, month.month, locale, numerals)}
            </span>
            <button
              type="button"
              aria-label={t(DATE_NEXT_MONTH_KEY)}
              onClick={() => setMonth(stepMonth(month.year, month.month, 1))}
              className="rounded-lg px-2 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
            >
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {weekdayLabels(locale, weekStart).map((label, index) => (
              <span
                key={`${label}-${index}`}
                aria-hidden
                className="whitespace-nowrap py-1 text-center text-9 text-tertiary"
              >
                {label}
              </span>
            ))}
          </div>
          <div ref={gridRef} className="grid grid-cols-7 gap-0.5">
            {cells.map((cell, index) => {
              if (!cell) return <span key={`empty-${index}`} aria-hidden />
              const value = dayText(cell)
              const chosen = value === view.day
              const focused = value === cursor
              return (
                <button
                  key={value}
                  ref={(node) => {
                    if (node) dayRefs.current.set(value, node)
                    else dayRefs.current.delete(value)
                  }}
                  type="button"
                  tabIndex={focused ? 0 : -1}
                  aria-pressed={chosen}
                  aria-label={dayLabel(cell.year, cell.month, cell.day, locale, numerals)}
                  onClick={() => pick(value)}
                  data-date-day={value}
                  className={cx(
                    'h-8 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 rounded-lg text-xs transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
                    chosen
                      ? 'bg-neutral-900/10 font-medium text-body dark:bg-white/15'
                      : 'text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5',
                  )}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
