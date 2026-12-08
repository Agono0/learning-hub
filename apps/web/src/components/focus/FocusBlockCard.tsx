'use client'

/**
 * Direction 1, "One block" (docs/renders/focus-directions.md): the first screen of /focus is a
 * single card that answers the three questions a first-time reader asks — what is this page, what
 * do I do first, and what happens after I press it.
 *
 * The card owns no session state and writes none. The length and the task are the page's own draft
 * — the same values the timer, the record and the wrap-up read — and the one button runs the page's
 * own start path, so the card cannot start anything the page would not have started by itself.
 *
 * Once a block runs, the card is still the page's one surface: the locked screen renders inside it
 * (`FocusLockPanel` owns the five elements, the exit question and the announcements), so the clock
 * never leaves the page and there is no second card to hand over to. Everything about the session
 * still goes through the page's global timer — start, tick, settle, and the queue that holds a
 * settlement the network could not take. This component renders and asks; it never sends.
 *
 * The order inside the card is the point: the task field sits above the button that consumes it,
 * which is the #2256 defect (a start that could fire before the field it needs was reachable).
 */

import { useAppTranslator } from '@/lib/use-app-translator'
import { ChipPicker } from '@/components/ui/chip-picker'
import { FocusLockPanel, type FocusLockPanelProps } from '@/components/focus/FocusLockPanel'

/** The four lengths the page already starts sessions at. */
const LENGTHS = ['15', '25', '45', '60'] as const

export interface FocusBlockCardProps {
  /** Draft length in minutes, owned by the page. */
  minutes: number
  onMinutes(next: number): void
  /** Draft task, owned by the page. */
  task: string
  onTask(next: string): void
  /** Runs the page's own start path with the draft's length and task. */
  onStart(): void
  /** The start request is in flight. */
  starting: boolean
  locale?: string
  /**
   * The block that is running, or null when the page is a draft. Its shape is the locked screen's
   * own props, so the card hands them straight through instead of restating them.
   */
  running?: FocusLockPanelProps | null
  /**
   * The length of the block waiting to start, when there is one. A block already decided the
   * length, so the card stops offering a second answer: no chips, and the button says the
   * block's own minutes.
   */
  blockMinutes?: number | null
  /**
   * When the block the button starts ends, already formatted. Only a planned block has an honest
   * end time: with nothing planned the length is the person's to pick, so there is nothing to say.
   */
  endsAt?: string | null
}

/** A draft card never ends a session; the panel can only reach this while one runs. */
const noEnd = () => {}

export function FocusBlockCard({
  minutes,
  onMinutes,
  task,
  onTask,
  onStart,
  starting,
  locale,
  running = null,
  blockMinutes = null,
  endsAt = null,
}: FocusBlockCardProps) {
  const { t } = useAppTranslator(locale)
  const isRunning = running !== null
  return (
    <section
      className="panel space-y-3 rounded-2xl p-4 sm:p-5"
      aria-labelledby="focus-block-title"
      data-focus-block={isRunning ? 'running' : 'draft'}
    >
      {/* The page header already says what this page is and what pressing Start does, so the card
          carries the field and the button rather than saying it a second time. The heading stays
          for the landmark's name, not for the eye. */}
      <h2 id="focus-block-title" className="sr-only">
        {t('focPhone.block.title')}
      </h2>

      {/* The locked screen renders inside the block in both states: while a block
          runs it is the clock, and after one ends it is the line that says how it
          ended. One mount keeps the "session ended" announcement in a live node. */}
      <FocusLockPanel
        session={running?.session ?? null}
        secondsLeft={running?.secondsLeft ?? 0}
        phase={running?.phase}
        room={running?.room}
        onEnd={running?.onEnd ?? noEnd}
      />

      {!isRunning && (
        <>
          <label className="block space-y-2">
            <span className="text-sm font-medium">{t('focPhone.block.task')}</span>
            <input
              value={task}
              onChange={(e) => onTask(e.target.value)}
              onKeyDown={(e) => {
                // Escape is the exit key while a block runs. Before one, it does the
                // only thing it can here: it leaves the field.
                if (e.key === 'Escape') {
                  e.currentTarget.blur()
                  return
                }
                if (e.key === 'Enter') {
                  e.preventDefault()
                  onStart()
                }
              }}
              placeholder={t('focPhone.block.taskPlaceholder')}
              enterKeyHint="done"
              autoComplete="off"
              className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-3 text-base outline-none focus:ring-2 focus:ring-indigo-400 dark:border-(--hub-border) dark:bg-(--hub-panel)"
            />
          </label>

          {/* With a planned block waiting, the block's length is the answer and the chips would be
              a third choice nobody needs. They come back when nothing is planned. */}
          {blockMinutes === null && (
            <ChipPicker
              label={t('focPhone.block.lengths')}
              value={String(minutes)}
              items={LENGTHS.map((v) => ({
                value: v,
                label: t('focPhone.block.minutes', { n: Number(v) }),
              }))}
              onChange={(next) => onMinutes(Number(next))}
            />
          )}

          {/* The page's one start control (F1): it runs the lifecycle's own begin through the page,
              so the record, the wrap-up and the block mark all happen on this press. */}
          <button
            type="button"
            data-testid="focus-start"
            onClick={onStart}
            disabled={starting}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-hub-accent px-4 text-base font-medium text-white hover:opacity-90 disabled:opacity-60"
          >
            {t('focPhone.block.start', { minutes })}
          </button>

          {endsAt !== null && (
            <p className="text-sm text-secondary" data-testid="focus-block-ends">
              {t('focPhone.block.endsAt', { time: endsAt })}
            </p>
          )}

          <p className="max-w-[58ch] text-sm text-secondary">{t('focPhone.block.afterStart')}</p>
        </>
      )}
    </section>
  )
}
