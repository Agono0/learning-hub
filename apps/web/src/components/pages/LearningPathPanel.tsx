'use client'
import React, { useCallback, useEffect, useState } from 'react'
import type {
  AcceptResult,
  BottleneckReport,
  LearningPathResult,
  PlanItem,
} from '@learning-hub/core/pages/learning-path'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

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
  'path.bottleneck-row': '{title} blocks {blocked} pages',
  'path.bottleneck-split': '{mastered} mastered, {unmastered} open, {unknown} unknown before it',
  'path.bottleneck-depth': 'chain depth {depth}',
  'path.bottleneck-none': 'No page blocks more than {threshold} others.',
  'path.bottleneck-threshold': 'Shown above {threshold} blocked pages',
  'path.bottleneck-structural': 'No mastery recorded yet, so this is the structure only.',
  'path.bottleneck-cycles': 'In a prerequisite cycle: {count}',
  'path.accept': 'Add to my plan',
  'path.accepted': '{added} steps added to the plan',
  'path.accept-nothing': 'Those steps are already in the plan.',
  'path.accept-locked': 'The plan is locked: {reason}',
  'path.accept-failed': 'The path could not be added to the plan.',
  'path.mastered': '{count} pages have a mastery record',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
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
  onPickTarget,
  onAccept,
  t = t0,
}: {
  targets: readonly PathTarget[]
  targetId?: string
  result?: LearningPathResult | null
  bottlenecks?: BottleneckReport | null
  mastered?: number
  accepted?: AcceptResult | null
  onPickTarget?: (id: string) => void
  onAccept?: () => void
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
                      : t('path.effort', { minutes: step.effortMinutes })}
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
            {mastered > 0 ? (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('path.mastered', { count: mastered })}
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

const PLAN_KEY = 'lh.learning.plan'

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
  const [plan, setPlan] = useState<{ items: PlanItem[]; locked: boolean; lockReason?: string }>({
    items: [],
    locked: false,
  })
  const [accepted, setAccepted] = useState<AcceptResult | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    try {
      const raw = globalThis.localStorage?.getItem(PLAN_KEY)
      if (raw) setPlan(JSON.parse(raw) as typeof plan)
    } catch {
      // A stored plan that cannot be read starts empty rather than failing the panel.
    }
  }, [])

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

  const accept = useCallback(async () => {
    if (!workspaceId || !targetId) return
    try {
      const body = await apiSend<{ accepted: AcceptResult }>(
        `/api/pages/learning-path?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { targetId, plan },
      )
      setAccepted(body.accepted)
      if (body.accepted.status === 'created') {
        const next = { ...plan, items: body.accepted.items }
        setPlan(next)
        try {
          globalThis.localStorage?.setItem(PLAN_KEY, JSON.stringify(next))
        } catch {
          // The plan still shows for this session when storage is blocked.
        }
      }
    } catch {
      setFailed(true)
    }
  }, [plan, targetId, workspaceId])

  const pick = useCallback(
    (id: string) => {
      setTargetId(id)
      setResult(null)
      if (!id || !workspaceId) return
      apiGet<{ result: LearningPathResult }>('/api/pages/learning-path', {
        workspaceId,
        targetId: id,
      })
        .then((body) => setResult(body.result))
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
        onPickTarget={pick}
        onAccept={accept}
        t={translate}
      />
    </>
  )
}
