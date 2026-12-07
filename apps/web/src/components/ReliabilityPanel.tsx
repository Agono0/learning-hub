'use client'

/**
 * Reliability: the budget, outage, nightly and target rules from core, answered for numbers the
 * person types in. Nothing is stored. The words are in the `reliability-panel` lane catalog and every
 * quantity goes through the app formatters, so it is written in the reader's numerals and isolated in
 * an Arabic sentence instead of being pasted into the markup as Latin digits inside a forced-LTR
 * island.
 *
 *   index    budgetState, budgetAction, isOutage, OUTAGE_DEFINITIONS, RELIABILITY_TARGETS
 *   outages  classifyFailure, CORE_ACTIONS
 *   nightly  recordNightlyRun, nightlyStatus
 *   targets  setTarget, targetReview
 */
import { useMemo, useState } from 'react'
import { tKnown } from '@/lib/t-known'
import {
  BUDGET_ACTION_KEYS,
  OUTAGE_REASON_KEYS,
  OUTAGE_VERDICT_KEYS,
  TARGET_REFUSAL_KEYS,
} from './diagnostic-copy-keys'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppFormatters } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--reliability-panel'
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
import type { ReliabilityPanelKey } from '@learning-hub/core/i18n/catalogs/lanes/reliability-panel'

const FIELD = 'rounded border px-2 py-1'
const DAY_MS = 86_400_000

function num(value: string): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function ReliabilityPanel() {
  const translator = useAppTranslator()
  const t = (key: ReliabilityPanelKey, params?: Record<string, string | number>) =>
    translator.t(key, params)
  const dir = translator.dir
  const fmt = useAppFormatters()
  /** The panel has always shown the target and the affected share to one decimal place. */
  const oneDecimal = (fraction: number) =>
    fmt.number(fraction * 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  /** A share of the budget, or a threshold, as a whole percent. */
  const percent = (fraction: number) => fmt.number(Math.round(fraction * 100))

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
      setTMessage({
        tone: 'warning',
        text: tKnown(t, TARGET_REFUSAL_KEYS, result.reason, 'reliability.reason'),
      })
      return
    }
    setTargets(result.targets)
    setTMessage(result.loosened ? { tone: 'warning', text: t('reliability.loosened') } : null)
  }

  return (
    <Panel title={t('reliability.title')} dir={dir}>
      <p className="text-sm text-tertiary">{t('reliability.intro')}</p>

      <div className="grid gap-3 text-sm sm:grid-cols-4">
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('reliability.surface')}</span>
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
          <span className="text-tertiary">{t('reliability.total')}</span>
          <input
            className={FIELD}
            type="number"
            min={0}
            dir="ltr"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('reliability.failed')}</span>
          <input
            className={FIELD}
            type="number"
            min={0}
            dir="ltr"
            value={failed}
            onChange={(e) => setFailed(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-tertiary">{t('reliability.minutes')}</span>
          <input
            className={FIELD}
            type="number"
            min={0}
            dir="ltr"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
      </div>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('reliability.budgetHeading')}
        </h3>
        <p>
          {t('reliability.targetLine', { target: oneDecimal(budget.target) })}{' '}
          {t('reliability.allowanceLine', { allowance: fmt.number(budget.allowance) })}{' '}
          {t('reliability.spentLine', { spent: percent(budget.spent) })}
        </p>
        <Callout tone={decision.action === 'ship' ? 'success' : 'warning'}>
          {tKnown(t, BUDGET_ACTION_KEYS, decision.action, 'reliability.budgetHeading')}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('reliability.outageHeading')}
        </h3>
        <Callout tone={outage.outage ? 'warning' : 'neutral'}>
          {outage.outage
            ? t('reliability.outageYes')
            : `${t('reliability.outageNo')}: ${tKnown(t, OUTAGE_REASON_KEYS, outage.reason, 'reliability.outageNo')}.`}
          {definition ? (
            <span className="block text-xs text-tertiary">
              <bdi dir="ltr">
                {fmt.number(definition.minFailed)} / {percent(definition.minShare)}% /{' '}
                {fmt.number(definition.forMinutes)} min
              </bdi>
            </span>
          ) : null}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('reliability.classifyHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reliability.affected')}</span>
            <input
              className={FIELD}
              type="number"
              min={0}
              dir="ltr"
              value={affected}
              onChange={(e) => setAffected(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 self-end py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={coreFailed}
              onChange={(e) => setCoreFailed(e.target.checked)}
            />
            {t('reliability.coreFailed')}
          </label>
        </div>
        <p className="text-xs text-tertiary">
          {t('reliability.coreActions')}: <bdi dir="ltr">{CORE_ACTIONS.join(', ')}</bdi>
        </p>
        <Callout tone={classified.verdict === 'outage' ? 'warning' : 'neutral'}>
          {tKnown(t, OUTAGE_VERDICT_KEYS, classified.verdict, 'reliability.classifyHeading')}{' '}
          {t('reliability.shareLine', { share: oneDecimal(classified.affectedShare) })}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('reliability.nightlyHeading')}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {runs.map((state, index) => (
            <span key={index} className="rounded border px-2 py-0.5">
              {t(
                state === 'passed'
                  ? 'reliability.nightlyPassed'
                  : state === 'failed'
                    ? 'reliability.nightlyFailed'
                    : 'reliability.nightlyMissing',
              )}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['passed', 'failed', 'missing'] as const).map((state) => (
            <Button key={state} variant="secondary" onClick={() => setRuns((r) => [state, ...r])}>
              {t('reliability.nightlyAdd')}:{' '}
              {t(
                state === 'passed'
                  ? 'reliability.nightlyPassed'
                  : state === 'failed'
                    ? 'reliability.nightlyFailed'
                    : 'reliability.nightlyMissing',
              )}
            </Button>
          ))}
          <Button variant="secondary" onClick={() => setRuns([])}>
            {t('reliability.nightlyClear')}
          </Button>
        </div>
        <p>
          {t('reliability.nightlyLine', {
            failures: fmt.number(nightly.consecutiveFailures),
            escalate: fmt.number(NIGHTLY_ESCALATE_RUNS),
            missing: fmt.number(nightly.missing),
          })}
        </p>
        <Callout tone={nightly.escalate ? 'warning' : 'success'}>
          {nightly.escalate ? t('reliability.nightlyEscalate') : t('reliability.nightlyOk')}
        </Callout>
      </section>

      <section className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('reliability.targetsHeading')}
        </h3>
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reliability.surface')}</span>
            <select
              className={FIELD}
              value={tSurface}
              onChange={(e) => setTSurface(e.target.value)}
            >
              {RELIABILITY_SURFACES.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reliability.minutesBudget', { days: 30 })}</span>
            <input
              className={FIELD}
              type="number"
              min={0}
              dir="ltr"
              value={tMinutes}
              onChange={(e) => setTMinutes(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reliability.source')}</span>
            <input className={FIELD} value={tSource} onChange={(e) => setTSource(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-tertiary">{t('reliability.reason')}</span>
            <input className={FIELD} value={tReason} onChange={(e) => setTReason(e.target.value)} />
          </label>
        </div>
        <Button variant="secondary" onClick={saveTarget}>
          {t('reliability.addTarget')}
        </Button>
        {tMessage ? <Callout tone={tMessage.tone}>{tMessage.text}</Callout> : null}
        <ul className="text-xs text-tertiary">
          {targets.map((target) => (
            <li key={`${target.surface}-${target.kind}`}>
              <bdi dir="ltr">
                {target.surface}: {fmt.number(target.allowedFailureMinutes)} min, {target.source}
              </bdi>
            </li>
          ))}
        </ul>
        <p className="text-xs text-tertiary">
          {t('reliability.untargeted')}:{' '}
          <bdi dir="ltr">
            {review.untargeted.length ? review.untargeted.join(', ') : t('reliability.none')}
          </bdi>
        </p>
      </section>
    </Panel>
  )
}
