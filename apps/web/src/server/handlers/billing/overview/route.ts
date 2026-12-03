/**
 * GET /api/billing/overview — everything the billing screen shows, in one read (unit C5, spec 15.41-15.98).
 *
 * The screen is one page: the plan it is on, the payment method the provider reports, the period and
 * currency it is billed in, the invoices it can open, the year's summary, and the retention rule the
 * records follow. Each answer is a core decision module's own output, not a second implementation of it:
 *
 *   plans/resolve        the entitlement set the app enforces
 *   billing/payment-method  the card row, its expiry banner and the provenance note
 *   billing/billing-period  the period and the monthly/annual switch
 *   billing/currency-change the window and the boundaries
 *   billing/pause-subscription what a pause would do, when the provider offers one
 *   billing/billing-retention the legal minimum, what deletion does, what a config change does
 *   billing/year-summary  the year's totals from the stored rows
 *   billing/invoice-numbering the gaps a sequence has and cannot explain
 */
import { z } from 'zod'
import {
  getBillingProfile,
  invoiceYearSummary,
  listInvoices,
  numberGapReport,
  resolveWorkspaceEntitlements,
} from '@learning-hub/db'
import {
  METHOD_NEVER_SHOWS,
  expiryState,
  methodRow,
} from '@learning-hub/core/billing/payment-method'
import { annualToMonthlyNote } from '@learning-hub/core/billing/billing-period'
import {
  currencyChangeBoundaries,
  currencyWindowNote,
} from '@learning-hub/core/billing/currency-change'
import { pauseOffer } from '@learning-hub/core/billing/pause-subscription'
import {
  BILLING_LEGAL_MINIMUM,
  RETENTION_KINDS,
  dataRequestEffect,
  retentionMaySelect,
  voidedRecordEffect,
  workspaceDeletionEffect,
} from '@learning-hub/core/billing/billing-retention'
import { mayDownloadSummary } from '@learning-hub/core/billing/year-summary'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, year, timeZone } = readQuery(
    req,
    z.object({
      workspaceId: idPart,
      year: z.coerce.number().int().min(1970).max(9999).optional(),
      timeZone: z.string().trim().min(1).max(64).optional(),
    }),
  )
  const principal = requirePrincipal(req, { workspaceId, capability: 'billing.view' })

  const now = new Date().toISOString()
  const zone = timeZone ?? 'UTC'
  const profile = getBillingProfile(workspaceId)
  const resolved = resolveWorkspaceEntitlements(now)
  const invoices = listInvoices(workspaceId)
  const summary = invoiceYearSummary({ workspaceId, year, timeZone: zone, generatedAt: now })
  const gaps = numberGapReport(workspaceId)
  const pause = pauseOffer({ providerSupportsPause: profile.providerSupportsPause })

  return Response.json(
    {
      ok: true,
      workspaceId,
      now,
      timeZone: zone,
      canManage: principal.isOwner,
      plan: {
        plan: resolved.set.plan,
        limits: resolved.set.limits,
        features: resolved.set.features,
        restricted: resolved.set.restricted,
        warnings: resolved.set.warnings,
        source: resolved.source,
        resolvedAt: resolved.inputs.resolvedAt,
      },
      profile: {
        currency: profile.currency,
        currencyExponent: profile.currencyExponent,
        period: profile.period,
        planAmountMinor: profile.planAmountMinor,
        pausedUntil: profile.pausedUntil,
        lastCurrencyChangeOn: profile.lastCurrencyChangeOn,
        retentionYears: profile.retentionYears,
        retentionSourceNote: profile.retentionSourceNote,
      },
      method: {
        row: methodRow(profile.payment),
        expiry: expiryState(profile.payment, now),
        neverShows: METHOD_NEVER_SHOWS,
      },
      period: {
        current: profile.period,
        annualToMonthlyNote: annualToMonthlyNote({ annualRemainderNote: null }),
      },
      currency: {
        note: currencyWindowNote({ lastChangeOn: profile.lastCurrencyChangeOn }),
        boundaries: currencyChangeBoundaries(),
      },
      pause: { ...pause, pausedUntil: profile.pausedUntil },
      retention: {
        kinds: RETENTION_KINDS,
        maySelect: RETENTION_KINDS.filter((k) => retentionMaySelect(k)),
        legalMinimum: BILLING_LEGAL_MINIMUM,
        deletion: workspaceDeletionEffect(),
        dataRequest: dataRequestEffect(),
        voided: voidedRecordEffect(),
        years: profile.retentionYears,
        sourceNote: profile.retentionSourceNote,
      },
      invoices,
      summary,
      summaryDownload: mayDownloadSummary({
        role: principal.isOwner ? 'owner' : 'admin',
        plan: resolved.set.plan === 'free' ? 'free' : 'paid',
      }),
      gaps,
    },
    { headers: noStore },
  )
})
