'use client'

/**
 * Direction 1, "One block" (docs/renders/focus-directions.md): the first screen of /focus is a
 * single card that answers the three questions a first-time reader asks — what is this page, what
 * do I do first, and what happens after I press it.
 *
 * The card owns no session state. The length and the task are the page's own draft — the same
 * values the timer, the record and the wrap-up read — and the one button runs the page's own start
 * path, so the card cannot start anything the page would not have started by itself.
 *
 * The order inside the card is the point: the task field sits above the button that consumes it,
 * which is the #2256 defect (a start that could fire before the field it needs was reachable).
 */

import { useAppTranslator } from '@/lib/use-app-translator'
import { ChipPicker } from '@/components/ui/chip-picker'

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
}

export function FocusBlockCard({
  minutes,
  onMinutes,
  task,
  onTask,
  onStart,
  starting,
  locale,
}: FocusBlockCardProps) {
  const { t } = useAppTranslator(locale)
  return (
    <section className="panel space-y-3 rounded-2xl p-4 sm:p-5" aria-labelledby="focus-block-title">
      <div className="space-y-1">
        <h2 id="focus-block-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
          {t('focPhone.block.title')}
        </h2>
        <p className="max-w-[58ch] text-base text-secondary">{t('focPhone.block.subtitle')}</p>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium">{t('focPhone.block.task')}</span>
        <input
          value={task}
          onChange={(e) => onTask(e.target.value)}
          onKeyDown={(e) => {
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

      <ChipPicker
        label={t('focPhone.block.lengths')}
        value={String(minutes)}
        items={LENGTHS.map((v) => ({
          value: v,
          label: t('focPhone.block.minutes', { n: Number(v) }),
        }))}
        onChange={(next) => onMinutes(Number(next))}
      />

      <button
        type="button"
        onClick={onStart}
        disabled={starting}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-hub-accent px-4 text-base font-medium text-white hover:opacity-90 disabled:opacity-60"
      >
        {t('focPhone.block.start', { minutes })}
      </button>

      <p className="max-w-[58ch] text-sm text-secondary">{t('focPhone.block.afterStart')}</p>
    </section>
  )
}
