/**
 * GET /api/billing/invoices/:id/document?workspaceId=&lang=&inline=1
 *
 * One issued invoice as a printable document (B2, spec 15: BIL-001, INR-003). The page is rendered
 * from the stored row and its lines by `decideDocument` and `renderDocumentHtml` in the core: nothing
 * is recomputed here, and an incomplete seller block or a record that disagrees with itself is
 * refused with its own code before any markup is written. The download always works whatever the mail
 * did, because there is no mail: it is the way an invoice reaches an accountant.
 *
 * The owner only, like the list it is opened from (IVL-003).
 */
import { z } from 'zod'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { mayReadInvoiceList } from '@learning-hub/core/billing/invoice-list'
import {
  decideDocument,
  documentFileName,
  renderDocumentHtml,
} from '@learning-hub/core/billing/invoice-document'
import { createAppTranslator } from '@/lib/app-translator'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../../../workspace'
import { loadDocumentSource } from '../../document-source'

export const access = { public: false, scope: 'actor', capability: 'billing.view' } as const

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    lang: z.enum(['en', 'ar']).optional(),
    inline: z.enum(['0', '1']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  const { id } = await ctx.params
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (!mayReadInvoiceList(role).allowed)
    throw new ApiError(403, 'Not allowed', undefined, 'billing.list.owner_only')

  const source = loadDocumentSource(workspaceId, id, query.lang ?? 'en')
  if (!source) throw new ApiError(404, 'No such invoice', undefined, 'billing.documents.missing')

  const decision = decideDocument(source)
  if (!decision.ok) {
    const { t } = createAppTranslator(
      req.headers.get('accept-language')?.split(',')[0]?.trim() ?? 'en',
      'latn',
    )
    throw new ApiError(
      422,
      decision.reasons.map((reason) => renderMessage(reason, t)).join(' '),
      decision.reasons,
      decision.inconsistent
        ? 'billing.documents.inconsistent'
        : 'billing.documents.seller_incomplete',
    )
  }
  const html = renderDocumentHtml(decision.view)
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-disposition': `${query.inline === '1' ? 'inline' : 'attachment'}; filename="${documentFileName(source.record.number)}"`,
      // The page carries the customer's own words; it runs no script and loads nothing.
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
      'x-content-type-options': 'nosniff',
    },
  })
})
