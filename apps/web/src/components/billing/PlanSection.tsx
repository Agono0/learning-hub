'use client'

/**
 * The plan section (PLC-001..003 spec 15.36, QCT-001 spec 15.109, PSL-001 spec 15.111).
 *
 * Every metered limit with the number it has reached and the one sentence that says what counts toward
 * it. The sentence is `usage/start-line`'s own answer, so the help text and the meter cannot disagree;
 * a limit with no sentence is shown as a gap instead of being quietly left blank. The content-size unit
 * and the sentence a person reads at the cap come from `plans/size-limit`, the module the write path
 * uses, so no screen speaks bytes while another speaks characters.
 *
 * The two-key plan change rides this section too: a member asks with the limit that blocked them, the
 * owner decides with the price in front of them. Both go to `/api/billing/plans`, which delegates to the
 * one implementation of those rules.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Button, Callout, EmptyState, SelectField, Skeleton, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface MeterRow {
  limitKey: string
  unit: string
  countingRule: string
  windowStart: string
  cap: number | null
  used: number | null
  measured: boolean
  remaining: number | null
  atCap: boolean
  startLine: string | null
  limitNote: string | null
}

interface PlanRequestRow {
  id: string
  memberId: string
  limitKey: string
  reason: string
  planTo: string
  state: string
  createdAt: string
  expiresAt: string
  decisionNote: string | null
}

interface PlansPayload {
  plan: { plan: string; source: string; resolvedAt: string; warnings: string[] }
  meters: MeterRow[]
  metersWithoutStartLine: string[]
  apiCountingLines: string[]
  sizeLimit: {
    unit: string
    imageAllowanceChars: number
    indicatorFrom: number
    capCharacters: number | null
    refusalAtCap: string | null
  }
  canDecide: boolean
  requests: PlanRequestRow[]
  plans: string[]
}

export function PlanSection({
  locale: fixedLocale,
  initial,
}: {
  locale?: string
  /** Fixed payload, so a behaviour test mounts the section with the props the page passes. */
  initial?: PlansPayload
}) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId, error: workspaceError } = useBillingWorkspace()

  const [data, setData] = useState<PlansPayload | null>(initial ?? null)
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [limitKey, setLimitKey] = useState('')
  const [planTo, setPlanTo] = useState('paid')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    if (initial || !workspaceId) return
    apiGet<PlansPayload>('/api/billing/plans', {
      workspaceId,
      locale: locale === 'ar' ? 'ar' : 'en',
    })
      .then((body) => {
        setData(body)
        setFailed(null)
        setLimitKey((current) => current || (body.meters[0]?.limitKey ?? ''))
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId, locale])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const act = useCallback(async (key: string, body: unknown, done: string) => {
    setBusy(key)
    setNotice(null)
    try {
      await apiSend('/api/billing/plans', 'POST', body)
      setNotice(done)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
    }
  }, [])

  if (workspaceError || failed) {
    return (
      <section className="card p-4" aria-labelledby="billing-c5b-plan-error">
        <h2 id="billing-c5b-plan-error" className="text-lg font-semibold text-strong">
          {t('billing.c5b.plan.heading')}
        </h2>
        <EmptyState title={t('billing.c5b.plan.heading')}>
          {t('billing.c5b.error.load', { message: workspaceError ?? failed ?? '' })}
        </EmptyState>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </section>
    )
  }

  return (
    <section className="card space-y-4 p-4" aria-labelledby="billing-c5b-plan">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="billing-c5b-plan" className="text-lg font-semibold text-strong">
          {t('billing.c5b.plan.heading')}
        </h2>
        <Badge tone={data.plan.plan === 'free' ? 'neutral' : 'success'}>{data.plan.plan}</Badge>
      </div>
      <p className="text-sm text-secondary">{t('billing.c5b.plan.body')}</p>
      <p className="text-xs text-tertiary">
        {t('billing.c5b.plan.source', { source: data.plan.source, at: data.plan.resolvedAt })}
      </p>

      {notice ? <Callout tone="accent">{notice}</Callout> : null}

      <table className="w-full text-sm">
        <thead>
          <tr className="text-start text-xs text-tertiary">
            <th className="text-start">{t('billing.c5b.plan.limit')}</th>
            <th className="text-start">{t('billing.c5b.plan.used')}</th>
            <th className="text-start">{t('billing.c5b.plan.remaining')}</th>
            <th className="text-start">{t('billing.c5b.plan.startLine')}</th>
          </tr>
        </thead>
        <tbody>
          {data.meters.map((row) => (
            <tr key={row.limitKey} className="border-t border-subtle align-top">
              <td className="py-2 font-medium text-strong">
                {row.limitKey}
                <span className="block text-xs text-tertiary">{row.unit}</span>
              </td>
              <td className="py-2 text-secondary">
                {row.measured && row.used !== null ? row.used : t('billing.c5b.plan.unmeasured')}
                {row.cap !== null ? ` / ${row.cap}` : ''}
              </td>
              <td className="py-2 text-secondary">
                {row.remaining === null ? '—' : row.remaining}
                {row.atCap ? (
                  <Badge tone="warning" className="ms-2">
                    {t('billing.c5b.plan.used')}
                  </Badge>
                ) : null}
              </td>
              <td className="py-2 text-xs text-secondary">
                {row.startLine ?? (
                  <span className="text-tertiary">{t('billing.c5b.plan.unmeasured')}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.metersWithoutStartLine.length > 0 ? (
        <Callout tone="warning">
          {t('billing.c5b.plan.noStartLine', { keys: data.metersWithoutStartLine.join(', ') })}
        </Callout>
      ) : null}

      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-strong">{t('billing.c5b.plan.size.heading')}</h3>
        <p className="text-xs text-secondary">
          {t('billing.c5b.plan.size.body', {
            unit: data.sizeLimit.unit,
            imageChars: data.sizeLimit.imageAllowanceChars.toLocaleString(locale),
          })}
        </p>
        <p className="text-xs text-secondary">
          {data.sizeLimit.refusalAtCap
            ? t('billing.c5b.plan.size.refusal', { message: data.sizeLimit.refusalAtCap })
            : t('billing.c5b.plan.size.noCap')}
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-strong">
          {t('billing.c5b.plan.requests.heading')}
        </h3>
        {data.requests.length === 0 ? (
          <p className="text-xs text-tertiary">{t('billing.c5b.plan.requests.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {data.requests.map((req) => (
              <li key={req.id} className="rounded border border-subtle p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={req.state === 'open' ? 'accent' : 'neutral'}>{req.state}</Badge>
                  <span className="text-xs text-tertiary">
                    {t('billing.c5b.plan.requests.to')}: {req.planTo}
                  </span>
                  <span className="text-xs text-tertiary">
                    {t('billing.c5b.plan.requests.expires', { date: req.expiresAt.slice(0, 10) })}
                  </span>
                </div>
                <p className="mt-1 text-secondary">{req.reason}</p>
                {req.decisionNote ? (
                  <p className="text-xs text-tertiary">{req.decisionNote}</p>
                ) : null}
                {data.canDecide && req.state === 'open' ? (
                  <div className="mt-2 space-y-2">
                    <TextField
                      label={t('billing.c5b.plan.requests.note')}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        disabled={busy !== null}
                        onClick={() =>
                          act(
                            `approve-${req.id}`,
                            {
                              action: 'decide',
                              workspaceId,
                              requestId: req.id,
                              outcome: 'approve',
                              ...(note.trim() === '' ? {} : { note }),
                            },
                            t('billing.c5b.plan.ask.decided'),
                          )
                        }
                      >
                        {t('billing.c5b.plan.requests.approve')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={busy !== null || note.trim() === ''}
                        onClick={() =>
                          act(
                            `decline-${req.id}`,
                            {
                              action: 'decide',
                              workspaceId,
                              requestId: req.id,
                              outcome: 'decline',
                              note,
                            },
                            t('billing.c5b.plan.ask.decided'),
                          )
                        }
                      >
                        {t('billing.c5b.plan.requests.decline')}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!data.canDecide ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-strong">{t('billing.c5b.plan.ask.heading')}</h3>
          <p className="text-xs text-secondary">{t('billing.c5b.plan.ask.body')}</p>
          <SelectField
            label={t('billing.c5b.plan.ask.limit')}
            value={limitKey}
            onChange={(e) => setLimitKey(e.target.value)}
          >
            {data.meters.map((m) => (
              <option key={m.limitKey} value={m.limitKey}>
                {m.limitKey}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('billing.c5b.plan.ask.plan')}
            value={planTo}
            onChange={(e) => setPlanTo(e.target.value)}
          >
            {data.plans.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('billing.c5b.plan.ask.reason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            disabled={busy !== null || limitKey === '' || reason.trim() === ''}
            onClick={() =>
              act(
                'ask',
                { action: 'ask', workspaceId, limitKey, planTo, reason },
                t('billing.c5b.plan.ask.sent'),
              )
            }
          >
            {t('billing.c5b.plan.ask.send')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
