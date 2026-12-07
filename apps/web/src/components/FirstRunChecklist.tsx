'use client'

/**
 * FirstRunChecklist — the welcome list on Today for an account that has just finished set-up.
 *
 * The onboarding wizard ends at set-up; after it a new learner lands on a dashboard of zeros with
 * dozens of surfaces in the sidebar and nothing saying which comes first. This mounts one short
 * list of five steps, each one a real page, each one marked done by the account's own data
 * (`GET /api/first-run` → the rules in `@learning-hub/core/first-run/start-here`).
 *
 * Three honest states, in order:
 * - the read failed → render nothing at all (never a zero that reads as "you have done nothing");
 * - the plan says hide (dismissed, complete, or the account is past its first week) → nothing;
 * - otherwise the list, with the next step marked `aria-current="step"`.
 *
 * The dismissal is per device (localStorage), the same way the wizard's own `lh-onboarding-dismissed`
 * flag works. It is not a server setting, and the PR body says so.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, X } from 'lucide-react'
import type {
  FirstRunPlan,
  FirstRunStep,
  FirstRunStepId,
} from '@learning-hub/core/first-run/start-here'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { IconButton, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l14-first-run'

/** Per-device dismissal, the same pattern as the wizard's own flag. */
export const FIRST_RUN_DISMISSED_KEY = 'lh-first-run-dismissed'

interface FirstRunPayload {
  facts: unknown
  plan: FirstRunPlan
}

/**
 * The list itself. Pure: plan + locale in, markup out, no hooks — so the render test can put both
 * locales through `react-dom/server` and the screenshot script can render the same markup in
 * headless Chrome.
 */
export function StartHerePanel({
  plan,
  locale,
  onHide,
}: {
  plan: FirstRunPlan
  locale?: string | null
  onHide?: () => void
}) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  if (!plan.show || plan.steps.length === 0) return null

  return (
    <Panel
      dir={dir}
      className="first-run-panel"
      title={
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span>{t('firstRun.title')}</span>
          <span className="text-xs font-normal text-tertiary">
            {t('firstRun.progress', { done: plan.done, total: plan.total })}
          </span>
        </span>
      }
      actions={
        onHide ? (
          <IconButton label={t('firstRun.hide')} size="sm" onClick={onHide}>
            <X className="h-4 w-4" aria-hidden />
          </IconButton>
        ) : null
      }
    >
      <p className="text-sm text-secondary">{t('firstRun.hint')}</p>
      <ol className="space-y-1">
        {plan.steps.map((step) => (
          <StepRow key={step.id} step={step} locale={locale} isNext={plan.next?.id === step.id} />
        ))}
      </ol>
    </Panel>
  )
}

function StepRow({
  step,
  locale,
  isNext,
}: {
  step: FirstRunStep
  locale?: string | null
  isNext: boolean
}) {
  const { t } = useAppTranslator(locale ?? undefined)
  const title = t(`firstRun.step.${step.id}.title`, { target: step.target })
  const body = t(`firstRun.step.${step.id}.body`, { have: step.have, target: step.target })

  const marker = step.done ? (
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-status-success-text/15 text-status-success-text">
      <Check className="h-3 w-3" aria-hidden />
    </span>
  ) : (
    <span
      aria-hidden
      className={
        isNext
          ? 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-hub-accent text-11 font-semibold text-hub-accent'
          : 'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-neutral-500/40 text-11 text-tertiary'
      }
    >
      {stepNumber(step.id)}
    </span>
  )

  const content = (
    <span className="min-w-0 flex-1 space-y-0.5">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className={step.done ? 'text-sm text-tertiary line-through' : 'text-sm font-medium'}>
          {title}
        </span>
        {isNext ? (
          <span className="rounded-full bg-hub-accent/10 px-2 py-0.5 text-11 font-medium text-ac-text">
            {t('firstRun.next')}
          </span>
        ) : null}
        {step.done ? <span className="text-11 text-tertiary">{t('firstRun.stepDone')}</span> : null}
      </span>
      <span className="block text-xs text-secondary break-words">{body}</span>
    </span>
  )

  return (
    <li
      aria-current={isNext ? 'step' : undefined}
      className="rounded-md px-1 py-1.5 hover:bg-neutral-500/5"
    >
      {step.done ? (
        <span className="flex items-start gap-2.5">
          {marker}
          {content}
        </span>
      ) : (
        <Link href={step.href} className="flex items-start gap-2.5 rounded-md">
          {marker}
          {content}
          <ChevronRight
            className="mt-1 h-4 w-4 shrink-0 text-tertiary rtl:-scale-x-100"
            aria-hidden
          />
        </Link>
      )}
    </li>
  )
}

/** The step's own number, so a done row and a pending row share one column. */
function stepNumber(id: FirstRunStepId): number {
  const order: FirstRunStepId[] = ['deck', 'cards', 'review', 'session', 'course']
  return order.indexOf(id) + 1
}

/** Reads the plan and mounts the list. Renders nothing while loading, on error, or when hidden. */
export function FirstRunChecklist() {
  const locale = useStoredSetting<string>('language.locale')
  const [dismissed, setDismissed] = useState(false)

  // Hydration-safe: the stored flag is read after mount, so the first render matches the server.
  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(FIRST_RUN_DISMISSED_KEY) === '1')
    } catch {
      // Storage unavailable (private mode): the list simply stays visible.
    }
  }, [])

  const { data, isError } = useQuery<FirstRunPayload>({
    queryKey: ['first-run'],
    queryFn: () => apiGet<FirstRunPayload>('/api/first-run'),
    staleTime: 60_000,
    retry: false,
  })

  const hide = () => {
    setDismissed(true)
    try {
      window.localStorage.setItem(FIRST_RUN_DISMISSED_KEY, '1')
    } catch {
      // ignore — hiding for this render is enough
    }
  }

  if (dismissed || isError || !data?.plan) return null
  return <StartHerePanel plan={data.plan} locale={locale} onHide={hide} />
}
