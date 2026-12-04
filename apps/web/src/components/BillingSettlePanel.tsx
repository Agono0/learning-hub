'use client'

/**
 * Invoices settled by hand (spec 15.64, MKP-001 to MKP-003), a panel on /billing.
 *
 * The owner says an unpaid invoice was paid outside the provider: the method, the day and a note go
 * on the record. The panel says what that does and what it does not do before the button, because the
 * button changes how the invoice reads everywhere: it ends overdue counting at the day given, and it
 * tells no provider, changes no document and touches no plan. Removing a mark asks why and appends a
 * reversal, so both events stay on the record.
 *
 * Marking and reversing are money state, so both are behind the step-up gate (PRM-351, B3). The panel
 * asks the route whether a fresh proof exists for the action it is about to take; when one does not,
 * it asks for the proof here and then sends the same request, and the route checks again on the
 * server. The proof is never remembered across actions: `billing.settle` and `billing.reverse` are
 * different keys in the store.
 *
 * A control that is switched off says which thing it is waiting for, in the order the form asks.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SETTLEMENT_METHODS,
  type SettlementMethod,
} from '@learning-hub/core/billing/settle-by-hand'
import { Button, Callout, Panel, SelectField, TextField } from '@/ui'
import { MotionSurface } from '@/motion'
import { apiGet, apiSend } from '@/lib/transport'
import { STEP_UP_METHODS, type StepUpMethod } from '@/lib/step-up-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

export interface SettleRow {
  number: string
  invoiceId: string | null
  kind: string
  currency: string | null
  amountMinor: number
  handSettledOn: string | null
  paymentState: { state: 'paid' | 'due' | 'overdue'; daysOverdue: number } | null
}

/** One step-up decision, as `/api/billing/settlements` answers it. */
export interface StepUpDecisionView {
  action: string
  required: boolean
  allowed: boolean
  reason: 'no_proof' | 'stale_proof' | 'locked' | null
  minutesLeft: number | null
  lockedUntil: string | null
  attemptsLeft: number
}

interface StepUpPayload {
  sessionId: string | null
  settle: StepUpDecisionView
  reverse: StepUpDecisionView
}

const STEP_UP_CODE = 'billing.settlements.step_up_required'
const SETTLE_ACTION = 'billing.settle'
const REVERSE_ACTION = 'billing.reverse'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function BillingSettlePanel({
  workspaceId,
  locale,
  rows,
  money,
  onChanged,
}: {
  workspaceId: string
  locale: string
  rows: SettleRow[]
  money: (minor: number, currency: string | null) => string
  onChanged: () => void
}) {
  const { t } = useAppTranslator(locale)
  const open = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.invoiceId &&
          r.kind === 'invoice' &&
          !r.handSettledOn &&
          r.paymentState?.state !== 'paid',
      ),
    [rows],
  )
  const settled = useMemo(() => rows.filter((r) => r.invoiceId && r.handSettledOn), [rows])

  const [pick, setPick] = useState('')
  const [method, setMethod] = useState<SettlementMethod>('bank-transfer')
  const [settledOn, setSettledOn] = useState(today())
  const [note, setNote] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [undoId, setUndoId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null)

  const [stepUp, setStepUp] = useState<StepUpPayload | null>(null)
  const [proofMethod, setProofMethod] = useState<StepUpMethod>('passkey')
  const [proofCode, setProofCode] = useState('')
  const [proofBusy, setProofBusy] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)

  const invoiceId = open.some((r) => r.invoiceId === pick) ? pick : (open[0]?.invoiceId ?? '')

  const loadProof = useCallback(
    async (id: string) => {
      if (!id) {
        setStepUp(null)
        return
      }
      try {
        const payload = await apiGet<{ stepUp?: StepUpPayload }>('/api/billing/settlements', {
          workspaceId,
          invoiceId: id,
        })
        setStepUp(payload.stepUp ?? null)
      } catch {
        // A state that could not be read is not a proof: the server refuses the write on its own, so
        // the panel offers the button and turns the refusal into the proof form.
        setStepUp(null)
      }
    },
    [workspaceId],
  )

  useEffect(() => {
    void loadProof(invoiceId)
  }, [invoiceId, loadProof])

  const needsProof = useCallback(
    (action: string) => {
      if (!stepUp) return false
      const decision = action === SETTLE_ACTION ? stepUp.settle : stepUp.reverse
      return decision ? !decision.allowed : false
    },
    [stepUp],
  )

  const prove = useCallback(
    async (action: string) => {
      if (!stepUp?.sessionId) {
        setProofError(t('bil-integrity.settle.proof.session'))
        return
      }
      if (proofMethod !== 'passkey' && proofCode.trim() === '') {
        setProofError(t('stepup.error.code'))
        return
      }
      setProofBusy(true)
      setProofError(null)
      try {
        await apiSend('/api/auth/step-up', 'POST', {
          sessionId: stepUp.sessionId,
          action,
          method: proofMethod,
          outcome: proofCode.trim() ? 'success' : 'failure',
        })
        setProofCode('')
        await loadProof(invoiceId)
      } catch {
        setProofError(t('stepup.error.server'))
      } finally {
        setProofBusy(false)
      }
    },
    [stepUp, proofMethod, proofCode, loadProof, invoiceId, t],
  )

  const send = useCallback(
    async (body: Record<string, unknown>, done: string) => {
      setBusy(true)
      setResult(null)
      try {
        await apiSend('/api/billing/settlements', 'POST', { workspaceId, ...body })
        setResult({ tone: 'accent', text: done })
        setConfirmed(false)
        setNote('')
        setReason('')
        setUndoId(null)
        await loadProof(invoiceId)
        onChanged()
      } catch (err) {
        const code = (err as { code?: string }).code
        if (code === STEP_UP_CODE) {
          setResult({ tone: 'danger', text: t('bil-integrity.settle.proof.needed') })
          await loadProof(invoiceId)
        } else {
          setResult({ tone: 'danger', text: (err as Error).message })
        }
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, onChanged, loadProof, invoiceId, t],
  )

  const dateInFuture = settledOn > today()
  const dateInvalid = !/^\d{4}-\d{2}-\d{2}$/.test(settledOn)
  const markHint =
    invoiceId === ''
      ? t('billing.settle.need.invoice')
      : dateInvalid || dateInFuture
        ? t('billing.settle.need.date')
        : !confirmed
          ? t('billing.settle.need.confirm')
          : null

  /** The proof form for one action: what it is for, the method, the code and the one button. */
  const proofGate = (action: string, title: string) => (
    <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-neutral-600 dark:text-neutral-300">
        {t('bil-integrity.settle.proof.body')}
      </p>
      {stepUp?.sessionId ? (
        <>
          <SelectField
            label={t('stepup.field.method')}
            value={proofMethod}
            onChange={(e) => {
              const next = STEP_UP_METHODS.find((m) => m === e.target.value)
              if (next) setProofMethod(next)
            }}
          >
            {STEP_UP_METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`stepup.method.${m}`)}
              </option>
            ))}
          </SelectField>
          <TextField
            type={proofMethod === 'password' ? 'password' : 'text'}
            label={t('stepup.field.code')}
            value={proofCode}
            disabled={proofBusy}
            onChange={(e) => setProofCode(e.target.value)}
          />
          {proofError ? <Callout tone="danger">{proofError}</Callout> : null}
          <Button
            variant="secondary"
            disabled={proofBusy}
            onClick={() => {
              setProofError(null)
              void prove(action)
            }}
          >
            {proofBusy ? t('stepup.submit.busy') : t('stepup.submit')}
          </Button>
        </>
      ) : (
        <p className="text-xs text-neutral-600 dark:text-neutral-300">
          {t('bil-integrity.settle.proof.session')}
        </p>
      )}
    </div>
  )

  return (
    <MotionSurface id="settings.form" className="flex flex-col gap-4">
      <Panel className="space-y-3" aria-labelledby="billing-settle-title">
        <div>
          <h2 id="billing-settle-title" className="text-base font-semibold">
            {t('billing.settle.title')}
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {t('billing.settle.body')}
          </p>
        </div>
        <p className="text-xs text-neutral-500">{t('billing.settle.effect')}</p>
        {result ? <Callout tone={result.tone}>{result.text}</Callout> : null}

        {open.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('billing.settle.none')}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('billing.settle.invoice')}
              value={invoiceId}
              onChange={(e) => setPick(e.target.value)}
            >
              {open.map((r) => (
                <option key={r.invoiceId} value={r.invoiceId ?? ''}>
                  {r.number} · {money(r.amountMinor, r.currency)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t('billing.settle.method')}
              value={method}
              onChange={(e) => {
                const next = SETTLEMENT_METHODS.find((m) => m === e.target.value)
                if (next) setMethod(next)
              }}
            >
              {SETTLEMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {t(`billing.settle.method.${m}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              type="date"
              label={t('billing.settle.date')}
              value={settledOn}
              max={today()}
              onChange={(e) => setSettledOn(e.target.value)}
            />
            <TextField
              label={t('billing.settle.note')}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
            />
            <label className="flex items-start gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span>{t('billing.settle.confirm')}</span>
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Button
                disabled={busy || markHint !== null || needsProof(SETTLE_ACTION)}
                onClick={() =>
                  void send(
                    {
                      action: 'mark',
                      invoiceId,
                      method,
                      settledOn,
                      confirmed,
                      ...(note.trim() === '' ? {} : { referenceNote: note.trim() }),
                    },
                    t('billing.settle.marked'),
                  )
                }
              >
                {t('billing.settle.mark')}
              </Button>
              {markHint && !busy ? <p className="text-xs text-neutral-500">{markHint}</p> : null}
            </div>
            {needsProof(SETTLE_ACTION)
              ? proofGate(SETTLE_ACTION, t('bil-integrity.settle.proof.title'))
              : null}
          </div>
        )}

        {settled.length > 0 ? (
          <div className="space-y-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
            <h3 className="text-sm font-medium">{t('billing.settle.settled')}</h3>
            <ul className="space-y-2">
              {settled.map((r) => (
                <li key={r.invoiceId} className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {r.number} · {t('billing.settle.on', { date: r.handSettledOn ?? '' })}
                    </span>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        setUndoId(undoId === r.invoiceId ? null : r.invoiceId)
                        setReason('')
                        if (r.invoiceId) void loadProof(r.invoiceId)
                      }}
                    >
                      {t('billing.settle.undo')}
                    </Button>
                  </div>
                  {undoId === r.invoiceId ? (
                    <div className="space-y-2">
                      <TextField
                        label={t('billing.settle.reason')}
                        hint={t('billing.settle.reason.hint')}
                        value={reason}
                        maxLength={500}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <label className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={confirmed}
                          onChange={(e) => setConfirmed(e.target.checked)}
                        />
                        <span>{t('billing.settle.confirmUndo')}</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="secondary"
                          disabled={
                            busy || reason.trim() === '' || !confirmed || needsProof(REVERSE_ACTION)
                          }
                          onClick={() =>
                            void send(
                              {
                                action: 'reverse',
                                invoiceId: r.invoiceId,
                                reason: reason.trim(),
                                confirmed,
                              },
                              t('billing.settle.reversed'),
                            )
                          }
                        >
                          {t('billing.settle.undoGo')}
                        </Button>
                        {!busy && (reason.trim() === '' || !confirmed) ? (
                          <p className="text-xs text-neutral-500">
                            {reason.trim() === ''
                              ? t('billing.settle.need.reason')
                              : t('billing.settle.need.confirm')}
                          </p>
                        ) : null}
                      </div>
                      {needsProof(REVERSE_ACTION)
                        ? proofGate(REVERSE_ACTION, t('bil-integrity.settle.proof.title'))
                        : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Panel>
    </MotionSurface>
  )
}
