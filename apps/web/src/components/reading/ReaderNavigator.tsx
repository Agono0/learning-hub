'use client'

/**
 * Moving through a document: the annotation map and the scrubber (18/30 PRG-007, 18/42 PTN-003).
 *
 * The strip on the trailing side is a map of where the marks are dense, not a list of marks: ten
 * thousand marks cannot be drawn one per pixel, so positions are binned into slots and each slot
 * carries its count and its dominant kind. Kinds differ by pattern as well as by colour, so the
 * strip still reads for someone who cannot separate the hues, and the keyboard walks it one slot at
 * a time and stops at the ends.
 *
 * The scrubber shows where it would land, with the page and its heading, and nothing is stored until
 * the thumb is released: a scrub that is taken back leaves the reading position exactly where it
 * was. The go-to field does the same from the keyboard, and a page that is not in the document is
 * named with the range rather than refused silently.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  buildMinimap,
  jumpTargetFor,
  stepSlot,
  visibleOn,
  type Mark,
} from '@learning-hub/core/reading/minimap'
import {
  cancelScrub,
  pageFromInput,
  pageOutOfRangeKey,
  pageOutOfRangeParams,
  releaseScrub,
  scrubLabel,
  scrubTo,
  startScrub,
  type ScrubState,
} from '@learning-hub/core/reading/scrubber'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export interface ReaderNavigatorProps {
  /** How many units the document has: chapters in a reflowed book, pages in a fixed one. */
  count: number
  ordinal: number
  /** The heading of each unit, for the label under the thumb. */
  headings: readonly string[]
  marks: readonly Mark[]
  direction: 'ltr' | 'rtl'
  compact?: boolean
  onJump: (unit: number) => void
  className?: string
}

export function ReaderNavigator({
  count,
  ordinal,
  headings,
  marks,
  direction,
  compact = false,
  onJump,
  className,
}: ReaderNavigatorProps) {
  const { t } = useReadingTranslator()
  const [scrub, setScrub] = useState<ScrubState>(() => startScrub(ordinal + 1, count))
  const [goTo, setGoTo] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [focusedSlot, setFocusedSlot] = useState<number | null>(null)
  const slotRefs = useRef<Array<HTMLButtonElement | null>>([])

  // The reader turning a page is the position moving; the thumb follows it without being a scrub.
  useEffect(() => {
    setScrub(startScrub(ordinal + 1, count))
  }, [ordinal, count])

  const minimap = buildMinimap(marks, { direction, compact })

  const jumpToSlot = useCallback(
    (index: number) => {
      const target = jumpTargetFor(minimap, index)
      if (target === null) return
      onJump(Math.min(count - 1, Math.max(0, Math.floor(target * count))))
    },
    [minimap, count, onJump],
  )

  const onSlotKey = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      event.preventDefault()
      const next = stepSlot(index, event.key, minimap.slots.length)
      setFocusedSlot(next)
      slotRefs.current[next]?.focus()
    },
    [minimap.slots.length],
  )

  const commit = useCallback(
    (state: ScrubState) => {
      const released = releaseScrub(state)
      onJump(Math.min(count - 1, Math.max(0, released.page - 1)))
    },
    [count, onJump],
  )

  const cancel = useCallback(() => {
    const back = cancelScrub(scrub)
    setScrub(startScrub(back.page, count))
  }, [scrub, count])

  const submitGoTo = useCallback(() => {
    const page = pageFromInput(goTo, count)
    if (page === null) {
      const params = pageOutOfRangeParams(count)
      setProblem(t(pageOutOfRangeKey(), { first: params.first, n: params.n }))
      return
    }
    setProblem(null)
    setGoTo('')
    onJump(page - 1)
  }, [goTo, count, onJump, t])

  if (count <= 0) return null

  return (
    <div className={className} data-reader-navigator>
      <div className="flex items-stretch gap-3">
        {visibleOn(compact) ? (
          <div
            role="group"
            aria-label={t('l6b.nav.marksLabel')}
            className="flex w-6 flex-col-reverse gap-px rounded-lg border border-neutral-200 p-1 dark:border-(--hub-border)"
          >
            {minimap.slots.map((slot) => (
              <button
                key={slot.index}
                ref={(element) => {
                  slotRefs.current[slot.index] = element
                }}
                type="button"
                tabIndex={focusedSlot === slot.index ? 0 : -1}
                aria-label={
                  slot.count === 0
                    ? t('l6b.nav.slot.none', { n: slot.index + 1 })
                    : t('l6b.nav.slot.marks', {
                        n: slot.index + 1,
                        count: slot.count,
                        kind: String(slot.dominant ?? ''),
                      })
                }
                onClick={() => jumpToSlot(slot.index)}
                onKeyDown={(event) => onSlotKey(event, slot.index)}
                className="min-h-[2px] flex-1 rounded-[1px]"
                style={{
                  backgroundColor:
                    slot.count === 0
                      ? 'transparent'
                      : 'color-mix(in srgb, currentColor 55%, transparent)',
                  borderStyle: slot.dominant ? minimap.patterns[slot.dominant] : undefined,
                  borderWidth: slot.dominant ? 1 : 0,
                  borderColor: 'currentColor',
                }}
              />
            ))}
          </div>
        ) : null}

        <div className="flex-1">
          <label className="block text-xs text-secondary" htmlFor="reader-scrubber">
            {t('l6b.nav.of', {
              label: scrubLabel(scrub.page, headings[scrub.page - 1] ?? null),
              count,
            })}
          </label>
          <input
            id="reader-scrubber"
            type="range"
            className="w-full"
            min={1}
            max={count}
            step={1}
            value={scrub.page}
            onChange={(event) => setScrub(scrubTo(scrub, Number(event.target.value)))}
            onPointerUp={() => commit(scrub)}
            onKeyUp={(event) => {
              if (event.key === 'Escape') cancel()
              else if (event.key === 'Enter') commit(scrub)
            }}
            aria-label={t('l6b.nav.position')}
            aria-valuetext={scrubLabel(scrub.page, headings[scrub.page - 1] ?? null)}
          />
          <div className="mt-2 flex items-center gap-2">
            <label className="text-xs text-secondary" htmlFor="reader-go-to">
              {t('l6b.nav.pageNumber')}
            </label>
            <input
              id="reader-go-to"
              className="input w-32 text-sm"
              inputMode="numeric"
              placeholder={t('l6b.nav.pageNumber')}
              value={goTo}
              onChange={(event) => setGoTo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitGoTo()
              }}
            />
            <button
              type="button"
              className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
              onClick={submitGoTo}
            >
              {t('l6b.nav.go')}
            </button>
            {problem ? (
              <span className="text-xs text-danger-text" role="alert">
                {problem}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
