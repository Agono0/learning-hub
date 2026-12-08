'use client'

/**
 * Dopamine-detox onboarding wizard for /settings — wires the previously-
 * orphaned `/api/onboarding/detox` endpoint: the 10 one-time steps persisted
 * in `user_settings.detoxWizard`. Collapsed by default so the settings page
 * stays calm; the wizard only earns space once the user opens it.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ChevronDown, ChevronRight, Circle } from 'lucide-react'
import { useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import {
  FINISHED_LINE,
  LOAD_ERROR_TEXT,
  retryTarget,
  toggleStatusText,
  TOGGLE_ERROR_TEXT,
  TOGGLE_RETRY_TEXT,
  wizardProgress,
} from '@/lib/detox-status'
import { cx } from '@/ui/cx'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

export interface DetoxWizardProps {
  className?: string
}

interface DetoxStep {
  id: string
  label: string
  detail: string
}

interface DetoxResponse {
  steps: DetoxStep[]
  state: Record<string, boolean>
  done: boolean
}

/** The server's per-step state, or an empty map before it arrives. */
function stateOf(data: DetoxResponse | undefined): Record<string, boolean> {
  return data?.state ?? {}
}

/**
 * Renders the 10 detox steps with per-step completion toggles. Each toggle is
 * one POST (merge into the JSON state); progress = completed/total.
 */
export function DetoxWizard({ className }: DetoxWizardProps) {
  const { t } = useAppTranslator()
  const [open, setOpen] = useState(false)
  // What the last toggle did, and which step failed: the wizard used to say nothing about either.
  const [status, setStatus] = useState('')
  const [lastAttempt, setLastAttempt] = useState<string | null>(null)
  const qc = useQueryClient()

  const q = useQuery({
    queryKey: ['onboarding-detox'],
    queryFn: () => apiGet<DetoxResponse>('/api/onboarding/detox'),
  })

  const toggle = useMutation({
    mutationFn: (step: string) =>
      apiSend<{ ok: boolean; state: Record<string, boolean>; done: boolean }>(
        '/api/onboarding/detox',
        'POST',
        { step, done: !(q.data?.state[step] === true) },
      ),
    onSuccess: (_data, step) => {
      const index = (q.data?.steps ?? []).findIndex((s) => s.id === step)
      const next = wizardProgress(
        { ...(q.data?.state ?? {}), [step]: !(q.data?.state?.[step] === true) },
        q.data?.steps ?? [],
      )
      const nowDone = !(q.data?.state?.[step] === true)
      if (index >= 0) setStatus(toggleStatusText(index, nowDone, next))
      setLastAttempt(null)
      void qc.invalidateQueries({ queryKey: ['onboarding-detox'] })
    },
    // A failed save used to look exactly like a successful one. The step is remembered so the
    // wizard can offer a retry, and the failure is reported in the same place every other write
    // failure is; two onError keys in one object would have dropped the report.
    onError: (err, step) => {
      reportWriteFailure(err, 'failure.what.detoxSetup')
      setLastAttempt(step)
    },
  })

  const progress = wizardProgress(stateOf(q.data), q.data?.steps ?? [])
  const retryStep = retryTarget(lastAttempt, q.data?.steps ?? [])

  const steps = q.data?.steps ?? []
  const state = q.data?.state ?? {}
  /** Step copy by id from the catalog; the server text stays as the fallback for unknown ids. */
  const stepText = (id: string, part: 'label' | 'detail', fallback: string) => {
    const key = `detox.step.${id}.${part}`
    const v = t(key)
    return v === key ? fallback : v
  }

  return (
    <div className={cx('panel', className)} data-testid="detox-wizard">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-start"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
          )}
          {t('detox.title')}
        </span>
        <span
          className={cx(
            'rounded-full border px-2.5 py-0.5 text-xs font-bold',
            q.data?.done
              ? 'border-emerald-500/40 bg-emerald-500/10 text-status-success-text dark:text-status-success-text'
              : 'border-neutral-300 text-tertiary dark:border-(--hub-border) dark:text-faint',
          )}
        >
          <span dir="ltr">
            <bdi dir="ltr">
              {progress.completed}/{progress.total || 10}
            </bdi>
          </span>
        </span>
      </button>

      {open && (
        <div className="mt-3 space-y-2">
          {q.isLoading ? (
            <div className="h-24 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          ) : q.isError ? (
            <div className="flex flex-wrap items-center gap-2">
              <p role="alert" className="text-xs text-danger-text dark:text-danger-text">
                {t('detox.loadError') === 'detox.loadError'
                  ? LOAD_ERROR_TEXT
                  : t('detox.loadError')}
              </p>
              <button
                type="button"
                onClick={() => void q.refetch()}
                className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
              >
                {TOGGLE_RETRY_TEXT}
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs text-tertiary dark:text-faint">{t('detox.intro')}</p>
              {/* One polite line after each toggle, and one when everything is done. */}
              <p role="status" className="text-xs text-tertiary dark:text-faint">
                {progress.done ? FINISHED_LINE : status}
              </p>
              {retryStep && (
                <div className="flex flex-wrap items-center gap-2">
                  <p role="alert" className="text-xs text-danger-text dark:text-danger-text">
                    {TOGGLE_ERROR_TEXT}
                  </p>
                  <button
                    type="button"
                    onClick={() => toggle.mutate(retryStep.id)}
                    className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
                  >
                    {TOGGLE_RETRY_TEXT}
                  </button>
                </div>
              )}
              <ol className="space-y-1.5">
                {steps.map((s, i) => {
                  const isDone = state[s.id] === true
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setLastAttempt(null)
                          toggle.mutate(s.id)
                        }}
                        disabled={toggle.isPending}
                        className={cx(
                          'flex w-full items-start gap-2.5 rounded-xl border p-3 text-start transition-colors',
                          isDone
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-neutral-200 hover:border-indigo-300 dark:border-(--hub-border)',
                        )}
                        aria-pressed={isDone}
                      >
                        {isDone ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
                        )}
                        <span className="min-w-0">
                          <span
                            className={cx(
                              'block text-xs font-semibold',
                              isDone
                                ? 'text-faint line-through dark:text-tertiary'
                                : 'text-neutral-800 dark:text-neutral-100',
                            )}
                          >
                            {i + 1}. {stepText(s.id, 'label', s.label)}
                          </span>
                          <span className="mt-0.5 block text-11 leading-snug text-tertiary dark:text-faint">
                            {stepText(s.id, 'detail', s.detail)}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </>
          )}
        </div>
      )}
    </div>
  )
}
