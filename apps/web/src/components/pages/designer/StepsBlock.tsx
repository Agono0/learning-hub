'use client'

/**
 * A block that holds a list of steps (DSG-15100..15104). Steps numbered from one by their place,
 * renumbered as they are added or taken out, with a done mark that never moves or renumbers them.
 * A wrapped step lines up after its number, an empty one keeps its height, and the block never
 * nests, never becomes a task and says nothing about itself.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  STEPS_ADD_KEY,
  STEPS_DONE_KEY,
  STEPS_LABEL_KEY,
  STEPS_REMOVE_KEY,
  insertStep,
  removeStep,
  setStepText,
  stepsView,
  toggleStepDone,
  type Step,
} from '@learning-hub/core/blocks/steps'
import { cx } from '@/ui/cx'

/** A step's own text, wrapping inside the block and never cut at its edge. */
function StepField({
  value,
  label,
  done,
  onChange,
}: {
  value: string
  label: string
  done: boolean
  onChange: (text: string) => void
}) {
  const field = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    const node = field.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${node.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={field}
      value={value}
      rows={1}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
      data-step-text
      className={cx(
        'min-w-0 flex-1 resize-none rounded-lg bg-transparent px-1 py-0.5 text-sm text-body',
        'hover:bg-neutral-900/[0.03] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/[0.04]',
        done && 'text-secondary line-through',
      )}
    />
  )
}

export function StepsBlock({
  steps,
  locale,
  numerals,
  editable = false,
  onChange,
}: {
  steps: readonly Step[]
  /** The page's own language, for the numbers and the direction. */
  locale: string
  numerals?: string | null
  editable?: boolean
  onChange?: (steps: Step[]) => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = stepsView(steps, locale, numerals)

  return (
    <ol dir={dir} aria-label={t(STEPS_LABEL_KEY)} data-steps className="space-y-1">
      {view.steps.map((step, index) => (
        <li
          key={index}
          data-step
          className={cx('group/step flex items-start gap-2', step.keepsHeight && 'min-h-[1.6rem]')}
        >
          {editable && (
            <button
              type="button"
              onClick={() => onChange?.(toggleStepDone(steps, index))}
              aria-pressed={step.done}
              aria-label={t(STEPS_DONE_KEY)}
              data-step-done
              className={cx(
                'mt-0.5 h-4 relative before:absolute before:-inset-y-3 before:-inset-x-0.5 before:content-[''] w-4 shrink-0 rounded-full border text-[9px] leading-none transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
                step.done
                  ? 'border-transparent bg-neutral-900/15 text-body dark:bg-white/20'
                  : 'border-black/15 text-transparent dark:border-white/25',
              )}
            >
              ✓
            </button>
          )}
          <span
            data-step-number
            className="w-5 shrink-0 text-end text-xs tabular-nums text-tertiary"
          >
            {step.number}
          </span>
          {editable ? (
            <StepField
              value={step.text}
              label={`${t(STEPS_LABEL_KEY)} ${step.number}`}
              done={step.done}
              onChange={(text) => onChange?.(setStepText(steps, index, text))}
            />
          ) : (
            <span
              data-step-text
              className={cx(
                'min-w-0 flex-1 whitespace-pre-wrap text-sm text-body',
                step.done && 'text-secondary line-through',
              )}
            >
              {step.text}
            </span>
          )}
          {editable && (
            <button
              type="button"
              onClick={() => onChange?.(removeStep(steps, index))}
              aria-label={t(STEPS_REMOVE_KEY)}
              data-step-remove
              className="mt-0.5 rounded-lg px-1 text-[11px] text-tertiary opacity-0 transition-opacity hover:bg-neutral-900/5 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none group-hover/step:opacity-100 dark:hover:bg-white/5"
            >
              ×
            </button>
          )}
        </li>
      ))}
      {editable && (
        <li>
          <button
            type="button"
            onClick={() => onChange?.(insertStep(steps, steps.length))}
            data-step-add
            className="rounded-lg px-1.5 py-0.5 text-[11px] text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t(STEPS_ADD_KEY)}
          </button>
        </li>
      )}
    </ol>
  )
}
