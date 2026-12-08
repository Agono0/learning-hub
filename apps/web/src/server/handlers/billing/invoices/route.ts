/**
 * The billing screen's invoice list (spec 15, IVL-001 to IVL-003).
 *
 * GET /api/billing/invoices?workspaceId=&year=&status=&search=&page=&pageSize=
 *
 * The list itself is the core's: `listInvoices` owns the newest-first order, the status set, the
 * search over number and buyer reference, and the paging with a total count. This handler reads the
 * stored rows, hands them over and adds each row's payment state, which `paymentState` derives from
 * the due date and the paid fact in the billing timezone (IDO-001). A row is a record; nothing here
 * takes a payment.
 */
import { z } from 'zod'
import {
  INVOICE_LIST_STATUSES,
  listInvoices,
  mayReadInvoiceList,
} from '@learning-hub/core/billing/invoice-list'
import { paymentState } from '@learning-hub/core/billing/invoice-state'
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import { disputedInvoiceIds } from '@learning-hub/db/repos/charge-disputes'
import { handSettledDays } from '@learning-hub/db/repos/invoice-settlements'
import {
  asListable,
  invoicesForYear,
  listInvoicesForWorkspace,
} from '@learning-hub/db/repos/invoices'
import { getWorkspaceSettings } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = { public: false, scope: 'actor', capability: 'billing.view' } as const

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    status: z.enum(INVOICE_LIST_STATUSES).optional(),
    search: z.string().max(120).optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  const decision = mayReadInvoiceList(role)
  if (!decision.allowed)
    throw new ApiError(403, 'Not allowed', undefined, 'billing.list.owner_only')

  const settings = getWorkspaceSettings(workspaceId)
  const timeZone = String(
    settings.find((s) => s.key === 'billingTimezone')?.value ??
      workspaceSettingDef('billingTimezone')?.default ??
      'UTC',
  )

  const rows = query.year
    ? invoicesForYear(workspaceId, query.year)
    : listInvoicesForWorkspace(workspaceId)
  const result = listInvoices(rows.map(asListable), {
    status: query.status ?? null,
    search: query.search ?? '',
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 25,
  })

  const handSettled = handSettledDays(workspaceId)
  // CBK-001: the mark comes from the dispute rows. `invoices.dispute_open` was read here and written
  // by nothing, so this list said "not disputed" for every invoice that ever carried one.
  const disputed = disputedInvoiceIds(workspaceId)
  const byNumber = new Map(rows.map((row) => [row.number, row]))
  const now = new Date().toISOString()
  return Response.json({
    ...result,
    timeZone,
    rows: result.rows.map((row) => {
      const stored = byNumber.get(row.number)
      const state = stored
        ? paymentState(
            {
              dueAt: stored.dueAt ?? stored.issuedAt,
              // The provider's fact wins; a hand mark counts as paid from the day the owner gave.
              paidAt: stored.paidAt ?? handSettled.get(stored.id) ?? null,
              timeZone,
            },
            now,
          )
        : null
      return {
        ...row,
        currency: stored?.currency ?? null,
        issuedAt: stored?.issuedAt ?? null,
        dueOn: stored?.dueAt ? stored.dueAt.slice(0, 10) : null,
        kind: stored?.kind ?? 'invoice',
        disputeOpen: stored ? disputed.has(stored.id) : false,
        invoiceId: stored?.id ?? null,
        handSettledOn: stored ? (handSettled.get(stored.id) ?? null) : null,
        paymentState: state ? { state: state.state, daysOverdue: state.daysOverdue } : null,
      }
    }),
  })
})
