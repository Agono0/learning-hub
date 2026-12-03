/**
 * /api/billing/profile — the billing facts a person changes on /settings/billing (unit C5).
 *
 * One route, five acts, each answered by the core module that owns its rules:
 *
 *   payment-method  record the method the provider now reports (PMT-001). The card itself lives with
 *                   the provider; we store the description and never a number, a CVC or a history.
 *                   A half-finished change leaves the previous method in place, stated (rule 4).
 *   period          switch between monthly and annual (BPR-001). The credit and the charge are the
 *                   provider's own figures, typed in as quoted: this app does not compute proration
 *                   and says so on the panel. Both lines are shown before the confirm, never merged.
 *   pause           pause until a date the provider allows (BIL-004). The provider's maximum is read
 *                   from the provider, never hard-coded; a provider without pausing gets the honest
 *                   "not offered" note instead of a dead control.
 *   resume          end a pause early.
 *   currency        change the billing currency (BIL-005). One change per window, from the price book
 *                   in the new currency, never a conversion, and it never rewrites an issued invoice.
 *   retention       choose how long billing records are kept, with the note that names the rule it
 *                   follows (RET-001). Below the legal minimum is refused by the core gate.
 */
import { z } from 'zod'
import { getBillingProfile, saveBillingProfile } from '@learning-hub/db'
import {
  abandonMethodChange,
  completeMethodChange,
  expiryState,
  type MethodDisplay,
} from '@learning-hub/core/billing/payment-method'
import { decidePeriodSwitch, type BillingPeriod } from '@learning-hub/core/billing/billing-period'
import { decidePause, decideResume } from '@learning-hub/core/billing/pause-subscription'
import { decideCurrencyChange } from '@learning-hub/core/billing/currency-change'
import { decideRetentionPeriodChange } from '@learning-hub/core/billing/billing-retention'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }
const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)

const method = z.object({
  providerName: z.string().trim().min(1).max(80),
  brand: z.string().trim().min(1).max(40),
  last4: z
    .string()
    .trim()
    .regex(/^\d{4}$/),
  expMonth: z.number().int().min(1).max(12),
  expYear: z.number().int().min(2000).max(2100),
})

const body = z.discriminatedUnion('action', [
  z.object({
    workspaceId: idPart,
    action: z.literal('payment-method'),
    /** False when the provider's flow was closed without completing; the old method stays. */
    completed: z.boolean(),
    method: method.optional(),
  }),
  z.object({
    workspaceId: idPart,
    action: z.literal('period'),
    to: z.enum(['monthly', 'annual']),
    newAmountMinor: z.number().int().positive().max(100_000_000),
    currency: z.string().trim().min(3).max(3),
    newPeriodStartsOn: dayKey,
    /** The provider's own proration figures, as quoted. */
    creditMinor: z.number().int().min(0),
    chargeMinor: z.number().int().min(0),
    annualRemainderNote: z.string().trim().max(500).nullable(),
    actorIsBillingContact: z.boolean(),
  }),
  z.object({
    workspaceId: idPart,
    action: z.literal('pause'),
    today: dayKey,
    resumeOn: dayKey,
    providerSupportsPause: z.boolean(),
    providerMaxPauseDays: z.number().int().positive().max(3650),
    resumesAmountMinor: z.number().int().min(0),
  }),
  z.object({ workspaceId: idPart, action: z.literal('resume'), today: dayKey }),
  z.object({
    workspaceId: idPart,
    action: z.literal('currency'),
    nextCurrency: z.string().trim().min(3).max(3),
    supportedCurrencies: z.array(z.string().trim().min(3).max(3)).min(1).max(20),
    priceInNewCurrencyMinor: z.number().int().positive().nullable(),
    today: dayKey,
    nextRenewalOn: dayKey,
  }),
  z.object({
    workspaceId: idPart,
    action: z.literal('retention'),
    nextYears: z.number().int().min(0).max(50),
    sourceNote: z.string().trim().min(1).max(300),
  }),
])

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const parsed = await readJson(req, body)
  const principal = requirePrincipal(req, {
    workspaceId: parsed.workspaceId,
    capability: 'billing.manage',
  })
  const now = new Date().toISOString()
  const profile = getBillingProfile(parsed.workspaceId)
  const refused = (reason: string) => {
    throw new ApiError(400, reason, undefined, 'billing_refused')
  }

  if (parsed.action === 'payment-method') {
    if (!parsed.completed) {
      const abandoned = abandonMethodChange({ previous: profile.payment, at: now })
      return Response.json(
        { ok: true, method: abandoned.method, note: abandoned.note },
        { headers: noStore },
      )
    }
    const decision = completeMethodChange({
      previous: profile.payment,
      next: parsed.method as MethodDisplay,
      actorId: principal.actorId,
      at: now,
    })
    if (!decision.ok) refused(decision.reason)
    const next = saveBillingProfile({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      patch: { payment: decision.method },
    })
    return Response.json(
      {
        ok: true,
        method: next.payment,
        expiry: expiryState(next.payment, now),
        confirmation: decision.confirmationMail,
      },
      { headers: noStore },
    )
  }

  if (parsed.action === 'period') {
    const decision = decidePeriodSwitch({
      actorRole: principal.isOwner ? 'owner' : 'admin',
      actorId: principal.actorId,
      actorIsBillingContact: parsed.actorIsBillingContact,
      from: profile.period,
      to: parsed.to as BillingPeriod,
      newAmountMinor: parsed.newAmountMinor,
      currency: parsed.currency,
      newPeriodStartsOn: parsed.newPeriodStartsOn,
      proration: {
        creditMinor: parsed.creditMinor,
        chargeMinor: parsed.chargeMinor,
        annualRemainderNote: parsed.annualRemainderNote,
      },
    })
    if (!decision.ok) refused(decision.reason)
    const next = saveBillingProfile({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      patch: {
        period: parsed.to,
        planAmountMinor: parsed.newAmountMinor,
        currency: parsed.currency,
      },
    })
    return Response.json(
      { ok: true, panel: decision.panel, profile: { period: next.period } },
      { headers: noStore },
    )
  }

  if (parsed.action === 'pause') {
    const decision = decidePause({
      providerSupportsPause: parsed.providerSupportsPause,
      today: parsed.today,
      resumeOn: parsed.resumeOn,
      providerMaxPauseDays: parsed.providerMaxPauseDays,
      resumesAmountMinor: parsed.resumesAmountMinor,
    })
    if (!decision.ok) refused(decision.reason)
    saveBillingProfile({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      patch: {
        providerSupportsPause: parsed.providerSupportsPause,
        providerMaxPauseDays: parsed.providerMaxPauseDays,
        pausedUntil: decision.resumeOn,
      },
    })
    return Response.json(
      {
        ok: true,
        resumeOn: decision.resumeOn,
        screen: decision.screen,
        reminder: decision.reminder,
      },
      { headers: noStore },
    )
  }

  if (parsed.action === 'resume') {
    const decision = decideResume({
      paused: profile.pausedUntil !== null,
      resumeOn: profile.pausedUntil ?? parsed.today,
      today: parsed.today,
      providerProrates: false,
    })
    if (!decision.ok) refused(decision.reason)
    saveBillingProfile({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      patch: { pausedUntil: null },
    })
    return Response.json({ ok: true, ...decision }, { headers: noStore })
  }

  if (parsed.action === 'currency') {
    const decision = decideCurrencyChange({
      actorIsOwner: principal.isOwner,
      currentCurrency: profile.currency,
      nextCurrency: parsed.nextCurrency,
      supportedCurrencies: parsed.supportedCurrencies,
      priceInNewCurrencyMinor: parsed.priceInNewCurrencyMinor,
      today: parsed.today,
      lastChangeOn: profile.lastCurrencyChangeOn,
      nextRenewalOn: parsed.nextRenewalOn,
    })
    if (!decision.ok) refused(decision.reason)
    saveBillingProfile({
      workspaceId: parsed.workspaceId,
      actorId: principal.actorId,
      patch: { currency: decision.to, lastCurrencyChangeOn: parsed.today },
    })
    return Response.json({ ok: true, ...decision }, { headers: noStore })
  }

  const decision = decideRetentionPeriodChange({
    actorCanEditConfig: principal.isOwner,
    currentYears: profile.retentionYears,
    nextYears: parsed.nextYears,
    sourceNote: parsed.sourceNote,
  })
  if (!decision.ok) refused(decision.reason)
  saveBillingProfile({
    workspaceId: parsed.workspaceId,
    actorId: principal.actorId,
    patch: { retentionYears: parsed.nextYears, retentionSourceNote: parsed.sourceNote },
  })
  return Response.json({ ok: true, ...decision }, { headers: noStore })
})
