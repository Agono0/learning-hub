/**
 * The billing screen's summary (spec 15, BIL-001, BIL-003, IVL-003, YBS-001).
 *
 * GET /api/billing/summary?workspaceId=&year=
 *
 * What the screen says at the top: the workspace's billing currency and timezone (BIL-003), the plan
 * and the seats it counts, the invoices that are due or overdue, and the chosen year's roll-up
 * computed from the stored rows by `buildSummary` (YBS-001 rule 2). It says plainly that these are
 * records: this tree has no payment provider, so nothing here charges anyone and no next invoice is
 * predicted - the only date it states is the earliest due date among unpaid rows.
 *
 * Who may read: the owner (IVL-003). A member or an admin is refused by the core rule with the reason
 * the screen shows, never silently.
 */
import { z } from 'zod'
import { buildSummary, correctionLines } from '@learning-hub/core/billing/annual-summary'
import { mayReadInvoiceList } from '@learning-hub/core/billing/invoice-list'
import { paymentState } from '@learning-hub/core/billing/invoice-state'
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import { disputedInvoiceIds } from '@learning-hub/db/repos/charge-disputes'
import { handSettledDays } from '@learning-hub/db/repos/invoice-settlements'
import { asSummaryInvoice, listInvoicesForWorkspace } from '@learning-hub/db/repos/invoices'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import { getWorkspaceSettings, listMembers } from '@learning-hub/db/repos/workspace-admin'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = { public: false, scope: 'actor', capability: 'billing.view' } as const

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
  })
  .strict()

function settingValue(rows: { key: string; value: unknown }[], key: string): unknown {
  const row = rows.find((r) => r.key === key)
  if (row) return row.value
  return workspaceSettingDef(key)?.default
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  const decision = mayReadInvoiceList(role)

  const now = new Date().toISOString()
  const settings = getWorkspaceSettings(workspaceId)
  const currency = String(settingValue(settings, 'billingCurrency') ?? 'USD')
  const timeZone = String(settingValue(settings, 'billingTimezone') ?? 'UTC')
  const resolved = resolveWorkspaceEntitlements(now, { workspaceId })
  const members = listMembers(workspaceId)
  const seatLimit = resolved.set.limits['workspace_seats']

  const rows = decision.allowed ? listInvoicesForWorkspace(workspaceId) : []
  // CBK-001 and YBS-001 rules 3 and 9: a disputed invoice is a visible line. The mark comes from the
  // dispute rows, because `invoices.dispute_open` was read here and written by nothing.
  const disputed = decision.allowed ? disputedInvoiceIds(workspaceId) : new Set<string>()
  const summaryInvoices = rows.map((row) => ({ ...asSummaryInvoice(row), disputeOpen: disputed.has(row.id) }))
  const year = query.year ?? new Date().getUTCFullYear()
  // The screen's year list stopped four years back, so a workspace that has been paying longer
  // could not reach its first invoices and nothing said the list was cut off (#2564). The oldest
  // stored row sets the floor; no row means the screen keeps its own default window.
  const earliestYear = rows.reduce<number | null>((min, row) => {
    const rowYear = Number(String(row.issuedAt ?? row.dueAt ?? '').slice(0, 4))
    if (!Number.isFinite(rowYear) || rowYear < 2000) return min
    return min === null || rowYear < min ? rowYear : min
  }, null)
  const summary = decision.allowed
    ? buildSummary({
        year,
        billingTimezone: timeZone,
        invoices: summaryInvoices,
        actorRole: role === 'owner' ? 'owner' : 'billing',
      })
    : null

  let paid = 0
  let due = 0
  let overdue = 0
  let nextDueOn: string | null = null
  const handSettled = handSettledDays(workspaceId)
  for (const row of rows) {
    const state = paymentState(
      {
        dueAt: row.dueAt ?? row.issuedAt,
        paidAt: row.paidAt ?? handSettled.get(row.id) ?? null,
        timeZone,
      },
      now,
    )
    if (state.state === 'paid') paid += 1
    else if (state.state === 'overdue') overdue += 1
    else {
      due += 1
      const candidate = (row.dueAt ?? row.issuedAt).slice(0, 10)
      if (nextDueOn === null || candidate < nextDueOn) nextDueOn = candidate
    }
  }

  return Response.json({
    workspaceId,
    year,
    earliestYear,
    role,
    canRead: decision.allowed,
    plan: resolved.set.plan,
    currency,
    timeZone,
    seats: {
      used: members.filter((m) => m.countsAsSeat).length,
      limit: Number.isFinite(seatLimit) ? seatLimit : null,
    },
    counts: { invoices: rows.length, paid, due, overdue },
    nextDueOn,
    recordOnly: true,
    summary,
    corrections: decision.allowed ? correctionLines({ invoices: summaryInvoices }) : [],
  })
})
