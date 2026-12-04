'use client'

/**
 * Reliability: the budget, outage, nightly and target rules from core, answered for numbers the
 * person types in. Nothing is stored. The words are in `reliability-copy.ts`, English and Arabic.
 *
 *   index    budgetState, budgetAction, isOutage, OUTAGE_DEFINITIONS, RELIABILITY_TARGETS
 *   outages  classifyFailure, CORE_ACTIONS
 *   nightly  recordNightlyRun, nightlyStatus
 *   targets  setTarget, targetReview
 */
import { useMemo, useState } from 'react'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useStoredSetting } from '@/lib/settings-store'
import {
  OUTAGE_DEFINITIONS,
  RELIABILITY_TARGETS,
  budgetAction,
  budgetState,
  isOutage,
  type Surface,
} from '@learning-hub/core/reliability'
import { CORE_ACTIONS, classifyFailure } from '@learning-hub/core/reliability/outages'
import {
  NIGHTLY_ESCALATE_RUNS,
  nightlyStatus,
  recordNightlyRun,
  type NightlyRun,
  type NightlyState,
} from '@learning-hub/core/reliability/nightly'
import {
  RELIABILITY_SURFACES,
  setTarget,
  targetReview,
  type ReliabilityTarget,
  type TargetKind,
} from '@learning-hub/core/reliability/targets'
import { RELIABILITY_COPY, type ReliabilityCopyKey } from './reliability-copy'

const FIELD = 'rounded border px-2 py-1'
const DAY_MS = 86_400_000

function num(value: string): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function ReliabilityPanel() {
  const stored = useStoredSetting<string>('language.locale')
  const lang: 'en' | 'ar' = stored === 'ar' ? 'ar' : 'en'
  const t = (key: ReliabilityCopyKey) => RELIABILITY_COPY[lang][key]

  const [surface, setSurface] = useState<Surface>('web')
  const [total, setTotal] = useState('100000')
  const [failed, setFailed] = useState('40')
  const [minutes, setMinutes] = useState('20')
  const [affected, setAffected] = useState('0')
  const [coreFailed, setCoreFailed] = useState(false)
  const [runs, setRuns] = useState<NightlyState[]>(['failed', 'passed'])
  const [targets, setTargets] = useState<readonly ReliabilityTarget[]>([])
  const [tSurface, setTSurface] = useState<string>(RELIABILITY_SURFACES[0])
  const [tMinutes, setTMinutes] = useState('43')
  const [tSource, setTSource] = useState('')
  const [tReason, setTReason] = useState('')
  const [tMessage, setTMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(
    null,
  )

  const budget = useMemo(
    () => budgetState({ surface, total: num(total), failed: num(failed) }),
    [surface, total, failed],
  )
  const decision = useMemo(() => budgetAction(budget), [budget])
  const outage = useMemo(
    () => isOutage({ surface, total: num(total), failed: num(failed), minutes: num(minutes) }),
    [surface, total, failed, minutes],
  )
  const definition = OUTAGE_DEFINITIONS.find((entry) => entry.surface === surface)
  const classified = useMemo(
    () =>
      classifyFailure({
        surface,
        startedAt: new Date().toISOString(),
        affectedRequests: num(affected),
        totalRequests: num(total),
        coreActionFailed: coreFailed,
      }),
    [surface, affected, total, coreFailed],
  )
  const nightly = useMemo(() => {
    const now = Date.now()
    const list: NightlyRun[] = runs.map((state, index) =>
      recordNightlyRun({
        surface,
        state,
        ranAt: state === 'missing' ? null : new Date(now - index * DAY_MS).toISOString(),
      }),
    )
    return nightlyStatus(list, { now: new Date(now).toISOString() })
  }, [runs, surface])
  const review = useMemo(() => targetReview(targets), [targets])

  const saveTarget = () => {
    const kind: TargetKind = 'availability'
    const result = setTarget(targets, {
      surface: tSurface as ReliabilityTarget['surface'],
      kind,
      allowedFailureMinutes: Number(tMinutes),
      source: tSource,
      setAt: new Date().toISOString(),
      changedReason: tReason || undefined,
    })
    if (!result.ok) {
      setTMessage({ tone: 'warning', text: t(`refusal.${result.reason}` as ReliabilityCopyKey) })
      return
    }
    setTargets(result.targets)
    setTMessage(result.loosened ? { tone: 'warning', text: t('loosened') } : null)
  }

  return (
    <Panel title={t('title')} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <p className="text-sm text-tertiary">{t('intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-4">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('surface')}</span>
          <select
            className={FIELD}
            value={surface}
            onChange={(e) => setSurface(e.target.value as Surface)}
          >
            {RELIABILITY_TARGETS.map((entry) => (
              <option key={entry.surface} value={entry.surface}>
                {entry.surface}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('total')}</span>
          <input className={FIELD} type="number" min={0} dir="ltr" value={total} onChange={(e) => setTotal(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('failed')}</span>
          <input className={FIELD} type="number" min={0} dir="ltr" value={failed} onChange={(e) => setFailed(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('minutes')}</span>
          <input className={FIELD} type="number" min={0} dir="ltr" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
      </div>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('budgetHeading')}
        </h3>
        <p>
          {t('target')}: <bdi dir="ltr">{(budget.target * 100).toFixed(1)}%</bdi>. {t('allowance')}:{' '}
          <bdi dir="ltr">{budget.allowance}</bdi>. {t('spent')}:{' '}
          <bdi dir="ltr">{Math.round(budget.spent * 100)}%</bdi>.
        </p>
        <Callout tone={decision.action === 'ship' ? 'success' : 'warning'}>
          {t(decision.messageKey as ReliabilityCopyKey)}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('outageHeading')}
        </h3>
        <Callout tone={outage.outage ? 'warning' : 'neutral'}>
          {outage.outage
            ? t('outageYes')
            : `${t('outageNo')}: ${t(`reason.${outage.reason}` as ReliabilityCopyKey)}.`}
          {definition ? (
            <span className="block text-xs text-tertiary">
              <bdi dir="ltr">
                {definition.minFailed} / {Math.round(definition.minShare * 100)}% /{' '}
                {definition.forMinutes} min
              </bdi>
            </span>
          ) : null}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('classifyHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('affected')}</span>
            <input className={FIELD} type="number" min={0} dir="ltr" value={affected} onChange={(e) => setAffected(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 self-end">
            <input type="checkbox" checked={coreFailed} onChange={(e) => setCoreFailed(e.target.checked)} />
            {t('coreFailed')}
          </label>
        </div>
        <p className="text-xs text-tertiary">
          {t('coreActions')}: <bdi dir="ltr">{CORE_ACTIONS.join(', ')}</bdi>
        </p>
        <Callout tone={classified.verdict === 'outage' ? 'warning' : 'neutral'}>
          {t(`verdict.${classified.verdict}` as ReliabilityCopyKey)} {t('reliability.share')}:{' '}
          <bdi dir="ltr">{(classified.affectedShare * 100).toFixed(1)}%</bdi>.
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('nightlyHeading')}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {runs.map((state, index) => (
            <span key={index} className="rounded border px-2 py-0.5">
              {t(state === 'passed' ? 'nightlyPassed' : state === 'failed' ? 'nightlyFailed' : 'nightlyMissing')}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['passed', 'failed', 'missing'] as const).map((state) => (
            <Button key={state} variant="secondary" onClick={() => setRuns((r) => [state, ...r])}>
              {t('nightlyAdd')}: {t(state === 'passed' ? 'nightlyPassed' : state === 'failed' ? 'nightlyFailed' : 'nightlyMissing')}
            </Button>
          ))}
          <Button variant="secondary" onClick={() => setRuns([])}>
            {t('nightlyClear')}
          </Button>
        </div>
        <p>
          {t('nightlyFailures')}: <bdi dir="ltr">{nightly.consecutiveFailures}</bdi> /{' '}
          <bdi dir="ltr">{NIGHTLY_ESCALATE_RUNS}</bdi>. {t('nightlyMissingCount')}:{' '}
          <bdi dir="ltr">{nightly.missing}</bdi>.
        </p>
        <Callout tone={nightly.escalate ? 'warning' : 'success'}>
          {nightly.escalate ? t('nightlyEscalate') : t('nightlyOk')}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('targetsHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('surface')}</span>
            <select className={FIELD} value={tSurface} onChange={(e) => setTSurface(e.target.value)}>
              {RELIABILITY_SURFACES.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('minutesBudget')}</span>
            <input className={FIELD} type="number" min={0} dir="ltr" value={tMinutes} onChange={(e) => setTMinutes(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('source')}</span>
            <input className={FIELD} value={tSource} onChange={(e) => setTSource(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reason')}</span>
            <input className={FIELD} value={tReason} onChange={(e) => setTReason(e.target.value)} />
          </label>
        </div>
        <Button variant="secondary" onClick={saveTarget}>
          {t('addTarget')}
        </Button>
        {tMessage ? <Callout tone={tMessage.tone}>{tMessage.text}</Callout> : null}
        <ul className="text-xs text-tertiary">
          {targets.map((target) => (
            <li key={`${target.surface}-${target.kind}`}>
              <bdi dir="ltr">
                {target.surface}: {target.allowedFailureMinutes} min, {target.source}
              </bdi>
            </li>
          ))}
        </ul>
        <p className="text-xs text-tertiary">
          {t('untargeted')}:{' '}
          <bdi dir="ltr">{review.untargeted.length ? review.untargeted.join(', ') : t('none')}</bdi>
        </p>
      </section>
    </Panel>
  )
}
