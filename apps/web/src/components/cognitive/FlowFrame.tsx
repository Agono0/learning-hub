'use client'

/**
 * The shared frame for a multi step flow and the place of its actions (SET-3, spec 16.67 OBS-002 and
 * OBS-003). One component, so a screen does not choose its own step wording or put Save where it likes.
 *
 * - `useStepFlow(total)` holds only the position. Answers live in the caller, which is what makes
 *   going back lossless (`goBack` never clears anything).
 * - `FlowProgress` says "Step n of m" from `stepText` and draws one mark per step.
 * - `ActionBar` puts each action in the slot `placement.ts` gives it: back at the start, cancel and
 *   save at the end, the primary action last. Logical start and end, so a right to left language
 *   mirrors it without a second layout.
 * - `StepGroup` is the three together for a flow that has steps.
 */
import { useCallback, useState, type ReactNode } from 'react'
import {
  canGoBack,
  canGoForward,
  goBack,
  goForward,
  stepText,
  type FlowStep,
} from '@learning-hub/core/cognitive/steps'
import { slotFor, type ActionSlot } from '@learning-hub/core/cognitive/placement'
import { useStoredSetting } from '@/lib/settings-store'
import { STEP_HINT_ID, stepHint } from '@learning-hub/core/cognitive/preferences-S6-U'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui'

/** Position in a flow: starts on step 1, never past the last. */
export function useStepFlow(total: number, initial = 1) {
  const [flow, setFlow] = useState<FlowStep>({ step: Math.min(Math.max(1, initial), total), total })
  const back = useCallback(() => setFlow((f) => goBack(f)), [])
  const forward = useCallback(() => setFlow((f) => goForward(f)), [])
  const reset = useCallback(() => setFlow({ step: 1, total }), [total])
  return {
    flow,
    back,
    forward,
    reset,
    canGoBack: canGoBack(flow),
    canGoForward: canGoForward(flow),
    isLast: !canGoForward(flow),
  }
}

export function FlowProgress({
  flow,
  testId,
  taskId,
}: {
  flow: FlowStep
  testId?: string
  /** A budgeted core task (`core/cognitive/budget`). With the step hint on, the flow says how many steps it is meant to take. */
  taskId?: string
}) {
  const t = useAppTranslator()
  const hint = stepHint(taskId, flow.total, useStoredSetting<boolean>(STEP_HINT_ID) === true)
  return (
    <div className="flex items-center gap-2">
      <p className="text-xs font-semibold text-secondary" data-testid={testId ?? 'flow-step-text'}>
        {stepText(flow, t)}
      </p>
      {hint ? (
        <p className="text-xs text-tertiary" data-testid="flow-step-hint">
          {t.t(hint.met ? 'cognitive.prefs.steps.hintMet' : 'cognitive.prefs.steps.hintOver', {
            budget: hint.budget,
          })}
        </p>
      ) : null}
      {/*
        One mark per step, so there is no continuous fill for a percentage to describe: the number
        is a position in a range that starts at 1, and a screen reader that reads only "1" says
        nothing a reader can use. `aria-valuetext` carries the same sentence the line above prints
        ("Step 2 of 5"), so what is announced and what is drawn are the same fact.
      */}
      <div
        className="flex gap-1"
        role="progressbar"
        aria-label={t.t('cognitive.flow.progress')}
        aria-valuemin={1}
        aria-valuemax={flow.total}
        aria-valuenow={flow.step}
        aria-valuetext={stepText(flow, t)}
      >
        {Array.from({ length: flow.total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-4 rounded-full ${
              i + 1 === flow.step ? 'bg-indigo-500' : 'bg-neutral-200 dark:bg-(--hub-border)'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export type PlacedActionId = 'back' | 'cancel' | 'save' | 'primary'

export interface FlowAction {
  id: PlacedActionId
  label: string
  onClick: () => void
  disabled?: boolean
  testId?: string
}

const SLOT_ORDER: Record<PlacedActionId, number> = { back: 0, cancel: 1, save: 2, primary: 3 }

/**
 * Places each action. The slot comes from `slotFor`, the table in core, never from the caller; an
 * action in the table's `leading` slot sits at the start, everything else at the end in a fixed order.
 */
export function ActionBar({ actions }: { actions: readonly FlowAction[] }) {
  const slotOf = (id: PlacedActionId): ActionSlot => slotFor(id) ?? 'trailing'
  const ordered = [...actions].sort((a, b) => SLOT_ORDER[a.id] - SLOT_ORDER[b.id])
  const render = (action: FlowAction) => (
    <Button
      key={action.id}
      variant={action.id === 'primary' || action.id === 'save' ? 'primary' : 'ghost'}
      onClick={action.onClick}
      disabled={action.disabled}
      data-testid={action.testId}
      data-slot={slotOf(action.id)}
    >
      {action.label}
    </Button>
  )
  return (
    <div className="flex items-center justify-between gap-2" data-testid="action-bar">
      <div className="flex gap-2">
        {ordered.filter((a) => slotOf(a.id) === 'leading').map(render)}
      </div>
      <div className="flex gap-2">
        {ordered.filter((a) => slotOf(a.id) !== 'leading').map(render)}
      </div>
    </div>
  )
}

/** Progress, the body, then back and next in their places. `onFinish` runs on the last step. */
export function StepGroup({
  flow,
  onBack,
  onNext,
  onFinish,
  finishLabel,
  extra,
  taskId,
  children,
}: {
  taskId?: string
  flow: FlowStep
  onBack: () => void
  onNext: () => void
  onFinish: () => void
  finishLabel: string
  /** Optional action rendered before the primary one (for example a skip control). */
  extra?: FlowAction
  children: ReactNode
}) {
  const t = useAppTranslator()
  const last = !canGoForward(flow)
  const actions: FlowAction[] = []
  if (canGoBack(flow)) {
    actions.push({
      id: 'back',
      label: t.t('cognitive.flow.back'),
      onClick: onBack,
      testId: 'flow-back',
    })
  }
  if (extra && !last) actions.push(extra)
  actions.push({
    id: 'primary',
    label: last ? finishLabel : t.t('cognitive.flow.next'),
    onClick: last ? onFinish : onNext,
    testId: last ? 'flow-finish' : 'flow-next',
  })
  return (
    <div className="space-y-3">
      <FlowProgress flow={flow} taskId={taskId} />
      {children}
      <ActionBar actions={actions} />
    </div>
  )
}
