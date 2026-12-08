/**
 * The workspace's billing settings (spec 15, BIL-003, ADX-005).
 *
 * GET  /api/billing/settings?workspaceId=   the currency, the timezone, and whether the currency is
 *                                           still changeable here
 * POST /api/billing/settings?workspaceId=   { key, value }  one write, through `setWorkspaceSetting`
 *
 * BIL-003 rule 1 is the reason this is not a plain settings toggle: the billing currency is set when
 * the workspace starts billing, and after the first stored invoice a change is a support action, not
 * a switch, because a converted total is not the same total. So the currency writes once, while no
 * invoice exists, and is refused afterwards with that reason; the billing timezone stays editable,
 * and its write moves future windows only (USE-002 rule 5).
 */
import { z } from 'zod'
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import { listInvoicesForWorkspace } from '@learning-hub/db/repos/invoices'
import { getWorkspaceSettings, setWorkspaceSetting } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const querySchema = z.object({ workspaceId: z.string().min(1).max(64).optional() }).strict()

const bodySchema = z
  .object({
    key: z.enum(['billingCurrency', 'billingTimezone']),
    value: z.string().min(1).max(40),
  })
  .strict()

function settingValue(rows: { key: string; value: unknown }[], key: string): unknown {
  const row = rows.find((r) => r.key === key)
  return row ? row.value : workspaceSettingDef(key)?.default
}

/** The workspace this request may read. The write names its own capability at its call site. */
function workspaceOf(req: Request) {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const query = readQuery(req, querySchema)
  const resolved = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  return { workspaceId: resolved.workspaceId, actorId: resolved.memberId }
}

export const GET = withRoute(async (req: Request) => {
  const { workspaceId } = workspaceOf(req)
  const settings = getWorkspaceSettings(workspaceId)
  const invoiceCount = listInvoicesForWorkspace(workspaceId).length
  return Response.json({
    workspaceId,
    currency: String(settingValue(settings, 'billingCurrency') ?? 'USD'),
    timeZone: String(settingValue(settings, 'billingTimezone') ?? 'UTC'),
    // Once an invoice exists the currency is a support action, and the screen says so instead of
    // offering a switch that would silently convert every stored total.
    currencyEditable: invoiceCount === 0,
    invoiceCount,
  })
})

export const POST = withRoute(async (req: Request) => {
  // The capability is named here rather than passed through `workspaceOf`, so the generated
  // key-route table can name it: the write is `billing.manage`, and the read above stays
  // `billing.view`.
  const principal = requirePrincipal(req, { capability: 'billing.manage', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, memberId: actorId } = resolveBillingWorkspace(
    principal,
    query.workspaceId ?? null,
    'billing.manage',
  )
  const input = await readJson(req, bodySchema)
  if (input.key === 'billingCurrency') {
    const invoiceCount = listInvoicesForWorkspace(workspaceId).length
    if (invoiceCount > 0)
      throw new ApiError(
        422,
        'The billing currency changes through support once an invoice exists',
        undefined,
        'billing.currency.support_only',
      )
  }
  const saved = setWorkspaceSetting({ workspaceId, actorId, key: input.key, value: input.value })
  return Response.json({ key: saved.key, value: saved.value, saved: true })
})
