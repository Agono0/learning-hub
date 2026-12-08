/**
 * The billing records screen (spec 15: BIL-001, IVL-001, NUM-001, OTC-001, PON-001, TAX-001,
 * CRB-001, INL-001, MLL-001, RCP-001, RPL-001, CEX-001, BIX-001, YBS-001, BRR-001, RET-001,
 * VOD-001, CRN-001, INR-001, PMT-001, BCT-001, CUC-001).
 *
 * GET  /api/billing/records?workspaceId=&year=
 *   What the screen shows beside the invoice list: the number the next record would take, the buyer
 *   and tax identity the document prints, the buyer's reference, where the invoice mail stands, the
 *   stored payment method (or the plain statement that there is none), the currency-change window,
 *   the retention each record is kept under, the year statement and the archive presets. Every one of
 *   those answers comes from the rule module that owns it in `@learning-hub/core/billing`, not from
 *   this file: the route reads rows and settings and hands them over.
 *
 * POST /api/billing/records
 *   { action: 'issue' }    records one invoice: the next number in the workspace's own sequence, its
 *                          lines, the tax the provider assessed, the credit it applied, the buyer's
 *                          reference and the document's language. Nothing is charged: this tree has
 *                          no payment provider, and the row says so.
 *   { action: 'void' }     marks an un-paid record void. The row and its number stay.
 *   { action: 'correct' }  records a credit note that names the invoice it corrects. The original is
 *                          never edited, renumbered or withdrawn.
 *
 * Only the owner writes (IVL-003, MKP-001's rule for the same screen). `confirmed` is the owner's
 * explicit yes on the screen; it is not proof of identity. What protects the two writes that change
 * money state, `void` and `correct`, in 0.1: the seat and owner role from `resolveBillingWorkspace`,
 * `requireKeyHolds(principal, 'billing.manage')` for a key, the `confirmed` yes, `void`'s own
 * `reauthenticated` assertion, the audit row each write appends in its transaction, and a fresh proof
 * of identity in front of `void` and `correct` (`requireStepUp`, actions `billing.void` and
 * `billing.correct`). Nothing in this tree can verify a credential yet (#3127), so those two are
 * refused with `stepup.required` and the screen can say why; `issue` is not gated because it records
 * a document and charges nothing.
 */
import { z } from 'zod'
import { disputedInvoiceIds } from '@learning-hub/db/repos/charge-disputes'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import {
  decideIssue,
  recordPayState,
  recordsScreen,
  voidView,
  correctionView,
  todayIn,
  type RecordsInput,
  type StoredRecord,
} from '@learning-hub/core/billing/records'
import { CORRECTION_REASONS } from '@learning-hub/core/billing/correction'
import { EXEMPTION_STATES } from '@learning-hub/core/billing/tax-exemption'
import type { LearningHubDB } from '@learning-hub/db/client'
import { withTransaction } from '@learning-hub/db/transaction'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import {
  asSummaryInvoice,
  listInvoicesForWorkspace,
  markInvoiceVoided,
  recordInvoice,
} from '@learning-hub/db/repos/invoices'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import { getWorkspaceSettings, listMembers } from '@learning-hub/db/repos/workspace-admin'
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireStepUp } from '@/server/step-up-gate'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const idPart = z.string().trim().min(1).max(200)
const dayKey = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
const noStore = { 'cache-control': 'no-store' }

const querySchema = z
  .object({
    workspaceId: idPart.optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
  })
  .strict()

const lineSchema = z
  .object({
    description: z.string().trim().min(1).max(200),
    amountMinor: z.number().int().positive().max(100_000_000),
    quantity: z.number().int().positive().max(1000).optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('issue'),
      workspaceId: idPart.optional(),
      lines: z.array(lineSchema).min(1).max(50),
      providerTax: z
        .object({
          ratePercent: z.number().min(0).max(100),
          baseMinor: z.number().int().nonnegative(),
          amountMinor: z.number().int().nonnegative(),
        })
        .strict()
        .nullable(),
      exemption: z.enum(EXEMPTION_STATES),
      creditAppliedMinor: z.number().int().nonnegative(),
      buyerReference: z.string().max(200),
      language: z.enum(['en', 'ar']).nullable(),
      prefix: z
        .string()
        .trim()
        .regex(/^[A-Z]{2,6}$/),
      periodStart: dayKey,
      periodEnd: dayKey,
      dueOn: dayKey.nullable(),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('void'),
      workspaceId: idPart.optional(),
      invoiceId: idPart,
      reason: z.string().trim().max(500),
      reauthenticated: z.boolean(),
      confirmed: z.boolean(),
    })
    .strict(),
  z
    .object({
      action: z.literal('correct'),
      workspaceId: idPart.optional(),
      invoiceId: idPart,
      reason: z.string().trim().min(1).max(200),
      correctedAmountMinor: z.number().int().nonnegative().max(100_000_000),
      correctedPosition: z.string().trim().max(1000),
      confirmed: z.boolean(),
    })
    .strict(),
])

/** The language the caller asked for, from the header the browser and the client already send. */
function localeFor(req: Request): string {
  return req.headers.get('accept-language')?.split(',')[0]?.trim() ?? 'en'
}

function settingValue(rows: { key: string; value: unknown }[], key: string): unknown {
  const row = rows.find((r) => r.key === key)
  return row ? row.value : workspaceSettingDef(key)?.default
}

/** The rows as the screen's rules read them. `kind` is the stored kind, never a guess. */
function storedRecords(workspaceId: string): StoredRecord[] {
  // The disputed mark is read from the dispute rows, not from `invoices.dispute_open`: that column
  // was read here and written by nothing, so every invoice read "not disputed" (CBK-001).
  const disputed = disputedInvoiceIds(workspaceId)
  return listInvoicesForWorkspace(workspaceId).map((row) => {
    const summary = asSummaryInvoice(row)
    return {
      id: row.id,
      number: row.number,
      kind:
        summary.kind === 'credit_note'
          ? 'credit_note'
          : summary.kind === 'voided'
            ? 'void'
            : 'invoice',
      currency: row.currency,
      netMinor: row.netMinor,
      taxMinor: row.taxMinor,
      totalMinor: row.totalMinor,
      creditAppliedMinor: row.creditAppliedMinor,
      status: row.status,
      issuedAt: row.issuedAt,
      dueAt: row.dueAt ?? null,
      paidAt: row.paidAt ?? null,
      buyerReference: row.buyerReference ?? null,
      disputeOpen: disputed.has(row.id),
    }
  })
}

/**
 * The workspace facts the rules need. Kept in one place so the GET and the two writes cannot drift
 * apart: a screen that previews a number from different settings than the write uses is how a
 * document gets a number its own list disagrees with.
 */
function recordsInput(workspaceId: string, role: 'owner' | 'admin' | 'member'): RecordsInput {
  const settings = getWorkspaceSettings(workspaceId)
  const now = new Date().toISOString()
  const currency = String(settingValue(settings, 'billingCurrency') ?? 'USD')
  const timeZone = String(settingValue(settings, 'billingTimezone') ?? 'UTC')
  const today = todayIn(now, timeZone)
  const members = listMembers(workspaceId)
  const owner = members.find((member) => member.role === 'owner') ?? members[0]
  const plan = resolveWorkspaceEntitlements(now, { workspaceId }).set.plan
  return {
    workspaceId,
    role,
    currency,
    timeZone,
    today,
    now,
    records: storedRecords(workspaceId),
    seller: {
      legalName: String(settingValue(settings, 'billingSellerLegalName') ?? ''),
      address: String(settingValue(settings, 'billingSellerAddress') ?? ''),
      registration: String(settingValue(settings, 'billingSellerRegistration') ?? ''),
      contact: String(settingValue(settings, 'billingSellerContact') ?? ''),
    },
    buyerReference: null,
    invoiceLanguage: null,
    mailLanguage: null,
    // No seller-jurisdiction setting exists in this tree yet, so the retention view says it cannot
    // compute a keep-until date rather than assuming a country.
    jurisdiction: '',
    plan: plan === 'free' ? 'free' : 'paid',
    displayLanguage: 'en',
    contacts: {
      primary: {
        memberId: owner?.id ?? null,
        email: owner?.email ?? '',
        isMember: true,
        addressVerified: true,
      },
      second: null,
    },
    extras: [],
    sends: [],
    method: null,
    creditBalanceMinor: 0,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  const year = query.year ?? new Date().getUTCFullYear()
  const input = recordsInput(workspaceId, role)
  return Response.json(
    {
      ...recordsScreen(input, year),
      records: input.records.map((record) => ({
        id: record.id,
        number: record.number,
        kind: record.kind,
        state: recordPayState(record),
        totalMinor: record.totalMinor,
        currency: record.currency,
        issuedOn: record.issuedAt.slice(0, 10),
      })),
      canWrite: role === 'owner',
      exemptionStates: EXEMPTION_STATES,
      correctionReasons: CORRECTION_REASONS,
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    body.workspaceId ?? null,
    'billing.manage',
  )
  if (role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'billing.records.owner_only')
  if (!body.confirmed)
    throw new ApiError(422, 'Confirm the change first', undefined, 'billing.records.unconfirmed')
  // `issue` records a document and charges nothing, so the proof is asked for the two actions that
  // change money state, each with its own key: a proof for a void cannot authorize a correction
  // (PRM-351 rule 4, B3).
  if (body.action === 'void') requireStepUp(principal, 'billing.void')
  if (body.action === 'correct') requireStepUp(principal, 'billing.correct')

  const input = recordsInput(workspaceId, role)

  if (body.action === 'issue') {
    const decision = decideIssue(input, {
      lines: body.lines,
      providerTax: body.providerTax,
      exemption: body.exemption,
      creditAppliedMinor: body.creditAppliedMinor,
      buyerReference: body.buyerReference,
      language: body.language,
      prefix: body.prefix,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      dueOn: body.dueOn,
    })
    if (!decision.ok) {
      // The rule modules hand back catalog keys, so a refusal reaches an Arabic owner in Arabic
      // while the payload keeps the keys: a log or a test still sees structure, not a sentence.
      const { t } = createAppTranslator(localeFor(req), 'latn')
      throw new ApiError(
        422,
        decision.refusals.map((refusal) => renderMessage(refusal, t)).join(' '),
        decision.refusals,
        'billing.records.refused',
      )
    }
    const plan = decision.plan
    const saved = recordInvoice({
      workspaceId,
      number: plan.number,
      kind: 'invoice',
      periodStart: plan.periodStart,
      periodEnd: plan.periodEnd,
      currency: plan.currency,
      netMinor: plan.netMinor,
      taxMinor: plan.taxMinor,
      totalMinor: plan.totalMinor,
      // The figure the plan computed and the response shows. It used to stop at the response, so a
      // covered invoice was stored with no record that anything had been credited (#8083).
      creditAppliedMinor: plan.creditAppliedMinor,
      status: 'open',
      issuedAt: input.now,
      dueAt: plan.dueAt,
      buyerReference: plan.buyerReference,
      lines: plan.lines.map((line) => ({
        description: line.description,
        quantity: line.quantity,
        amountMinor: line.amountMinor,
      })),
    })
    return Response.json(
      {
        action: 'issue',
        invoice: { id: saved.id, number: saved.number },
        document: {
          language: plan.language,
          title: plan.copy.title,
          footer: plan.copy.footer,
          taxBasisNote: plan.taxBasisNote,
          exemptionNote: plan.exemptionNote,
          netMinor: plan.netMinor,
          taxMinor: plan.taxMinor,
          totalMinor: plan.totalMinor,
          creditAppliedMinor: plan.creditAppliedMinor,
          netDueMinor: plan.netDueMinor,
          buyerReference: plan.buyerReference,
        },
        actor: memberId,
      },
      { status: 201, headers: noStore },
    )
  }

  const record = input.records.find((row) => row.id === body.invoiceId)
  if (!record) throw new ApiError(404, 'No such invoice', undefined, 'billing.records.missing')

  if (body.action === 'void') {
    const view = voidView(input, record, {
      reauthenticated: body.reauthenticated,
      reason: body.reason,
      attemptInFlight: false,
    })
    if (!view.allowed) {
      const { t } = createAppTranslator(localeFor(req), 'latn')
      throw new ApiError(
        422,
        view.reason ? renderMessage(view.reason, t) : 'refused',
        view.reason,
        'billing.records.void_refused',
      )
    }
    // One transaction for the whole write: the status change and the row that says this invoice
    // became void. A failure in either leaves neither, so the trail cannot hold a void that did not
    // happen.
    const voided = withTransaction((tx) => {
      const t = tx as unknown as LearningHubDB
      const result = markInvoiceVoided({ workspaceId, invoiceId: record.id }, { db: t })
      if (!result.ok) return result
      appendAuditEvent(t, {
        workspaceId,
        actor: memberId,
        action: 'billing.invoice.voided',
        target: record.id,
        oldValue: { status: record.status },
        newValue: { number: result.number, reason: body.reason },
        at: input.now,
      })
      return result
    })
    if (!voided.ok)
      throw new ApiError(422, voided.reason, undefined, 'billing.records.void_refused')
    return Response.json(
      {
        action: 'void',
        invoice: { id: voided.id, number: voided.number },
        mark: view.mark,
        lines: view.lines,
      },
      { headers: noStore },
    )
  }

  const correction = correctionView(input, record, {
    reason: body.reason,
    correctedAmountMinor: body.correctedAmountMinor,
    correctedPosition: body.correctedPosition,
  })
  if (!correction.ok) {
    const { t } = createAppTranslator(localeFor(req), 'latn')
    throw new ApiError(
      422,
      renderMessage(correction.message, t),
      correction.message,
      'billing.records.correction_refused',
    )
  }
  // The credit note and the row that says which invoice it corrects are one transaction: a failure
  // in either leaves neither.
  const saved = withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const note = recordInvoice(
      {
        workspaceId,
        number: correction.number,
        kind: 'credit_note',
        periodStart: record.issuedAt.slice(0, 10),
        periodEnd: record.issuedAt.slice(0, 10),
        currency: record.currency,
        netMinor: record.netMinor,
        taxMinor: 0,
        totalMinor: record.totalMinor,
        status: 'open',
        issuedAt: input.now,
        dueAt: null,
        buyerReference: record.buyerReference,
        lines: [
          {
            description: `Correction of ${record.number}: ${body.correctedPosition}`,
            amountMinor: body.correctedAmountMinor,
          },
        ],
      },
      { db: t },
    )
    appendAuditEvent(t, {
      workspaceId,
      actor: memberId,
      action: 'billing.invoice.corrected',
      target: note.id,
      newValue: {
        corrects: record.number,
        amountMinor: body.correctedAmountMinor,
        reason: body.reason,
      },
      at: input.now,
    })
    return note
  })
  return Response.json(
    {
      action: 'correct',
      invoice: { id: saved.id, number: saved.number },
      corrects: record.number,
    },
    { status: 201, headers: noStore },
  )
})
