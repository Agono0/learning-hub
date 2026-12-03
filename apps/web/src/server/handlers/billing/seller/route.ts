/**
 * GET /api/billing/seller — the invoice's "from" block (SEL-001 to SEL-003, spec 15.73).
 *
 * The block is configuration and this route only reads it: no UI writes it (rule 1), and a change is a
 * deliberate recorded act outside the product. It renders exactly as configured, including non-Latin
 * legal names (rule 2), and when a required element is missing the answer is a refusal that names what
 * is missing, never a half-printed document (rule 3). The buyer block is a different record and a
 * different layout, so nothing here is merged with it (rule 4).
 */
import { z } from 'zod'
import {
  entityForRegion,
  sellerBlock,
  sellerIdentityChangePath,
} from '@learning-hub/core/billing/seller-identity'
import { sellerConfiguration } from '@/server/billing-seller'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId, region } = readQuery(
    req,
    z.object({ workspaceId: idPart, region: z.string().trim().min(2).max(3).optional() }),
  )
  requirePrincipal(req, { workspaceId, capability: 'billing.view' })

  const config = sellerConfiguration()
  const rendered = sellerBlock({ configured: config.primary })
  const regional =
    region === undefined
      ? null
      : entityForRegion({
          identities: config.regions.filter(
            (
              r,
            ): r is typeof r & {
              legalName: string
              address: string
              registration: string
              contact: string
            } =>
              typeof r.legalName === 'string' &&
              typeof r.address === 'string' &&
              typeof r.registration === 'string' &&
              typeof r.contact === 'string',
          ),
          region,
        })

  return Response.json(
    {
      ok: true,
      configured: rendered.ok,
      block: rendered.ok ? rendered.block : null,
      refusal: rendered.ok ? null : rendered.reason,
      missing: rendered.ok ? [] : rendered.missing,
      regional,
      changePath: sellerIdentityChangePath(),
      regionsConfigured: config.regions.map((r) => r.region ?? null).filter((r) => r !== null),
    },
    { headers: noStore },
  )
})
