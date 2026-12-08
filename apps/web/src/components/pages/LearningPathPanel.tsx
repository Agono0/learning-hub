'use client'
import React, { useCallback, useEffect, useState } from 'react'
import type {
  AcceptResult,
  BottleneckReport,
  LearningPathResult,
  PlanState,
} from '@learning-hub/core/pages/learning-path'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const FALLBACK: Record<string, string> = {
  'path.title': 'Learning path',
  'path.target': 'Page to reach',
  'path.choose': 'Choose a page',
  'path.steps': '{count} steps',
  'path.none': 'No prerequisite path to this page yet.',
  'path.none-recorded': 'No prerequisites are recorded for this page.',
  'path.skipped': '{count} already mastered, left out',
  'path.prereq-unsatisfied': 'a prerequisite is still open',
  'path.effort-unknown': 'effort unknown',
  'path.effort': '{minutes} min',
  'path.cycle': 'These pages require each other: {titles}',
  'path.forbidden': 'That page is not in this workspace.',
  'path.failed': 'The learning path could not be read.',
  'path.bottlenecks': 'Bottlenecks',
  'path.bottleneck-row': '{title} blocks {blocked, plural, one {# page} other {# pages}}',
  'path.bottleneck-split': '{mastered} mastered, {unmastered} open, {unknown} unknown before it',
  'path.bottleneck-depth': 'chain depth {depth}',
  'path.bottleneck-none': 'No page blocks more than {threshold} others.',
  'path.bottleneck-threshold': 'Shown above {threshold} blocked pages',
  'path.bottleneck-structural': 'No mastery recorded yet, so this is the structure only.',
  'path.bottleneck-cycles': 'In a prerequisite cycle: {count}',
  'path.accept': 'Add to my plan',
  'path.accepted': '{added, plural, one {# step} other {# steps}} added to the plan',
  'path.accept-nothing': 'Those steps are already in the plan.',
  'path.accept-locked': 'The plan is locked: {reason}',
  'path.accept-failed': 'The path could not be added to the plan.',
  'path.mastered': '{count} pages have a mastery record',
  'path.plan-count': '{count} steps in the plan',
  'path.lock': 'Lock plan',
  'path.unlock': 'Unlock plan',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

export interface PathTarget {
  id: string
  title: string
}

/**
 * The learning path and bottleneck panels (spec 05 KNW-204 to KNW-206). The path is a proposal:
 * steps in prerequisite order with the skipped ones collapsed, and the bottlenecks are the pages
 * that block more downstream pages than the threshold. Both read the core results unchanged.
 */
export function LearningPathPanelView({
  targets,
  targetId = '',
  result = null,
  bottlenecks = null,
  mastered = 0,
  accepted = null,
  plan = null,
  onPickTarget,
  onAccept,
  onToggleLock,
  t = t0,
}: {
  targets: readonly PathTarget[]
  targetId?: string
  result?: LearningPathResult | null
  bottlenecks?: BottleneckReport | null
  mastered?: number
  accepted?: AcceptResult | null
  plan?: PlanState | null
  onPickTarget?: (id: string) => void
  onAccept?: () => void
  onToggleLock?: () => void
  t?: Translate
}) {
  return (
    <section
      data-testid="learning-path-panel"
      aria-label={t('path.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('path.title')}
      </h2>
      <label
        htmlFor="path-target"
        className="mt-3 block text-xs text-neutral-500 dark:text-neutral-400"
      >
        {t('path.target')}
      </label>
      <select
        id="path-target"
        value={targetId}
        onChange={(event) => onPickTarget?.(event.target.value)}
        className="mt-1 min-h-11 w-full rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
      >
        <option value="">{t('path.choose')}</option>
        {targets.map((target) => (
          <option key={target.id} value={target.id}>
            {target.title}
          </option>
        ))}
      </select>

      {result === null ? null : result.status === 'forbidden' ? (
        <p role="alert" className="mt-3 text-xs text-rose-600 dark:text-rose-400">
          {t('path.forbidden')}
        </p>
      ) : result.status === 'cycle' ? (
        <p role="alert" className="mt-3 text-xs text-rose-600 dark:text-rose-400">
          {t('path.cycle', { titles: result.cycle.join(' > ') })}
        </p>
      ) : (
        <div className="mt-3" data-testid="learning-path-result">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('path.steps', { count: result.steps.length })}
          </p>
          {result.steps.length === 0 ? (
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">{t('path.none')}</p>
          ) : (
            <ol className="mt-2 space-y-1">
              {result.steps.map((step) => (
                <li key={step.conceptId} className="text-sm text-neutral-800 dark:text-neutral-200">
                  {step.position}. {step.title}
                  <span className="ms-2 text-xs text-neutral-500 dark:text-neutral-400">
                    {step.effortMinutes === null
                      ? t('path.effort-unknown')
                      : t('path.effort', { minutes: step.effortMinutes ?? 0 })}
                  </span>
                  {step.prerequisitesSatisfied ? null : (
                    <span className="ms-2 text-xs text-amber-700 dark:text-amber-400">
                      {t('path.prereq-unsatisfied')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
          {result.skipped.length > 0 ? (
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              {t('path.skipped', { count: result.skipped.length })}
            </p>
          ) : null}
          {result.note ? (
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {t(result.note.key)}
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAccept}
              disabled={result.steps.length === 0}
              className="min-h-9 rounded-lg bg-neutral-900 px-3 text-xs text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
            >
              {t('path.accept')}
            </button>
            {plan ? (
              <button
                type="button"
                onClick={onToggleLock}
                className="min-h-9 rounded-lg border border-neutral-200/80 px-3 text-xs text-neutral-700 dark:border-neutral-700/70 dark:text-neutral-200"
              >
                {plan.locked ? t('path.unlock') : t('path.lock')}
              </button>
            ) : null}
            {mastered > 0 ? (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('path.mastered', { count: mastered })}
              </span>
            ) : null}
            {plan && plan.items.length > 0 ? (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('path.plan-count', { count: plan.items.length })}
              </span>
            ) : null}
          </div>
          {accepted === null ? null : accepted.status === 'created' ? (
            <p role="status" className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
              {t('path.accepted', { added: accepted.added })}
            </p>
          ) : accepted.status === 'locked' ? (
            <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
              {t('path.accept-locked', { reason: accepted.params.reason })}
            </p>
          ) : (
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              {t('path.accept-nothing')}
            </p>
          )}
        </div>
      )}

      <h3 className="mt-5 text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('path.bottlenecks')}
      </h3>
      {bottlenecks === null ? null : (
        <div data-testid="bottleneck-result" className="mt-2">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('path.bottleneck-threshold', { threshold: bottlenecks.threshold })}
          </p>
          {bottlenecks.rows.length === 0 ? (
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">
              {t('path.bottleneck-none', { threshold: bottlenecks.threshold })}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {bottlenecks.rows.map((row) => (
                <li
                  key={row.conceptId}
                  className="rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5"
                >
                  <p className="text-sm text-neutral-800 dark:text-neutral-200">
                    {t('path.bottleneck-row', { title: row.title, blocked: row.blockedCount })}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    {t('path.bottleneck-split', {
                      mastered: row.masteredPrereqs,
                      unmastered: row.unmasteredPrereqs,
                      unknown: row.unknownPrereqs,
                    })}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    {t('path.bottleneck-depth', { depth: row.chainDepth })}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {bottlenecks.note ? (
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              {t(bottlenecks.note.key)}
            </p>
          ) : null}
          {bottlenecks.cycleConcepts.length > 0 ? (
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {t('path.bottleneck-cycles', { count: bottlenecks.cycleConcepts.length })}
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}

/** The panel as the app mounts it: targets and bottlenecks on load, the path once a page is picked. */
export function LearningPathPanel({
  workspaceId = '',
  t,
}: {
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [targets, setTargets] = useState<PathTarget[]>([])
  const [targetId, setTargetId] = useState('')
  const [result, setResult] = useState<LearningPathResult | null>(null)
  const [bottlenecks, setBottlenecks] = useState<BottleneckReport | null>(null)
  const [mastered, setMastered] = useState(0)
  const [plan, setPlan] = useState<PlanState | null>(null)
  const [accepted, setAccepted] = useState<AcceptResult | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!workspaceId) return
    let live = true
    apiGet<{ targets: PathTarget[]; mastered: number }>('/api/pages/learning-path', {
      workspaceId,
    })
      .then((body) => {
        if (!live) return
        setTargets(body.targets)
        setMastered(body.mastered)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    apiGet<{ report: BottleneckReport }>('/api/pages/learning-path/bottlenecks', { workspaceId })
      .then((body) => {
        if (live) setBottlenecks(body.report)
      })
      .catch(() => {
        if (live) setFailed(true)
      })
    return () => {
      live = false
    }
  }, [workspaceId])

  const send = useCallback(
    async (action: 'accept' | 'lock' | 'unlock') => {
      if (!workspaceId || !targetId) return
      try {
        const body = await apiSend<{ plan: PlanState; accepted: AcceptResult | null }>(
          `/api/pages/learning-path?workspaceId=${encodeURIComponent(workspaceId)}`,
          'POST',
          { targetId, action },
        )
        setPlan(body.plan)
        setAccepted(body.accepted)
      } catch {
        setFailed(true)
      }
    },
    [targetId, workspaceId],
  )

  const accept = useCallback(() => send('accept'), [send])
  const toggleLock = useCallback(() => {
    send(plan?.locked ? 'unlock' : 'lock')
  }, [plan?.locked, send])

  const pick = useCallback(
    (id: string) => {
      setTargetId(id)
      setResult(null)
      if (!id || !workspaceId) return
      apiGet<{ result: LearningPathResult; plan: PlanState }>('/api/pages/learning-path', {
        workspaceId,
        targetId: id,
      })
        .then((body) => {
          setResult(body.result)
          setPlan(body.plan)
          setAccepted(null)
        })
        .catch(() => setFailed(true))
    },
    [workspaceId],
  )

  return (
    <>
      {failed ? (
        <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
          {translate('path.failed')}
        </p>
      ) : null}
      <LearningPathPanelView
        targets={targets}
        targetId={targetId}
        result={result}
        bottlenecks={bottlenecks}
        mastered={mastered}
        accepted={accepted}
        plan={plan}
        onPickTarget={pick}
        onAccept={accept}
        onToggleLock={toggleLock}
        t={translate}
      />
    </>
  )
}
