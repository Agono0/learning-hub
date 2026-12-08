/**
 * /api/billing/quotes - a written quote before anyone subscribes (QTE-001 to QTE-003, spec 15.65).
 *
 * GET  ?workspaceId=          the quotes this workspace issued, newest first, with the state each one
 *                             is in today (the expiry day itself is still open).
 * POST { action: 'issue' }    issue a quote from the prices as read on the day its face states.
 * POST { action: 'accept' }   accept one. Acceptance starts nothing: no invoice, no subscription.
 *
 * A quote is not an invoice, and this route never writes one: no invoice row, no number from the
 * invoice sequence, no payment method, no trial clock.
 *
 * The priced lines come from the caller because this tree has no billing provider to ask. The owner
 * states the lines and the day they were read, and the document carries both; when a provider lands,
 * this is the field that reads it instead of the form. The currency is not a choice here: it is the
 * workspace's own billing currency, the same setting `/api/billing/settings` writes once.
 */
import { z } from 'zod'
import { QUOTE_EXPIRY_DAYS } from '@learning-hub/core/billing/quotes'
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import { acceptBillingQuote, issueBillingQuote, listBillingQuotes } from '@learning-hub/db/repos/billing-quotes'
import { getWorkspaceSettings } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const noStore = { 'cache-control': 'no-store' }
const idPart = z.string().trim().min(1).max(200)
const querySchema = z.object({ workspaceId: idPart.optional() }).strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('issue'),
      workspaceId: idPart.optional(),
      plan: z.string().trim().max(60).nullable(),
      seats: z.number().int().min(1).max(100_000).nullable(),
      period: z.enum(['monthly', 'annual']).nullable(),
      pricedAt: z
        .object({
          lines: z
            .array(
              z
                .object({
                  label: z.string().trim().min(1).max(200),
                  amountMinor: z.number().int().min(0).max(1_000_000_000),
                })
                .strict(),
            )
            .max(20),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      action: z.literal('accept'),
      workspaceId: idPart.optional(),
      quoteId: idPart,
    })
    .strict(),
])

/** The currency a quote is priced in: the workspace's own billing currency, set once (BIL-003). */
function billingCurrency(workspaceId: string): string {
  const rows = getWorkspaceSettings(workspaceId)
  const row = rows.find((setting) => setting.key === 'billingCurrency')
  const value = row ? row.value : workspaceSettingDef('billingCurrency')?.default
  return typeof value === 'string' && value.trim() !== '' ? value.trim().toUpperCase() : 'USD'
}

function view(workspaceId: string) {
  return { workspaceId, quotes: listBillingQuotes(workspaceId), expiryDays: QUOTE_EXPIRY_DAYS }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (role !== 'owner') throw new ApiError(403, 'Not allowed', undefined, 'billing.quotes.owner_only')
  return Response.json(view(workspaceId), { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  // No `allowMember` here, deliberately. `billing.manage` is held by no built-in member role, so the
  // member arm was a no-op that read as done; and it would have been wrong if it had been reachable:
  // issuing or accepting a quote records a commitment in the install's name, and a member seat is
  // for studying. Reading a quote is the GET below; writing one is the owner's.
  const principal = requirePrincipal(req, { capability: 'billing.manage' })
  const body = await readJson(req, bodySchema)
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    body.workspaceId ?? null,
    'billing.manage',
  )
  if (role !== 'owner') throw new ApiError(403, 'Not allowed', undefined, 'billing.quotes.owner_only')

  if (body.action === 'accept') {
    const quote = acceptBillingQuote({ workspaceId, quoteId: body.quoteId, actorId: memberId })
    return Response.json({ quote, ...view(workspaceId) }, { headers: noStore })
  }

  const quote = issueBillingQuote({
    workspaceId,
    plan: body.plan,
    seats: body.seats,
    period: body.period,
    pricedAt: { ...body.pricedAt, currency: billingCurrency(workspaceId) },
    issuedBy: memberId,
  })
  return Response.json({ quote, ...view(workspaceId) }, { status: 201, headers: noStore })
})
