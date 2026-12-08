/**
 * GET /api/billing/invoices/archive?workspaceId=&preset=&lang=
 *
 * Every invoice document in a period, as one zip (B2, spec 15: BIX-001 to BIX-003). The period is one
 * of the presets the panel lists and the manifest names it as chosen. Each entry is the same document
 * the single download returns, rendered by the same core function from the same stored rows, so the
 * archive packages documents and never changes them. Voided and corrected records are included with
 * their state in the manifest.
 *
 * All or nothing: if any invoice in the period cannot be rendered (an incomplete seller block, a
 * record that disagrees with itself) the archive is refused and names it, because an archive that
 * quietly leaves one out is how an audit goes wrong. The bytes are stable for a closed period.
 */
import { z } from 'zod'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { mayReadInvoiceList } from '@learning-hub/core/billing/invoice-list'
import {
  decideDocument,
  documentFileName,
  renderDocumentHtml,
} from '@learning-hub/core/billing/invoice-document'
import {
  ARCHIVE_PERIOD_PRESETS,
  archiveFileName,
  buildManifest,
  buildZip,
  decideArchiveRequest,
  manifestText,
  type ArchiveInvoice,
} from '@learning-hub/core/billing/invoice-archive'
import { billingDay } from '@learning-hub/core/billing/year-summary'
import { createAppTranslator } from '@/lib/app-translator'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { resolveBillingWorkspace } from '../../workspace'
import { loadAllDocumentSources } from '../document-source'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.view', 'content.export'],
} as const

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    preset: z.enum(ARCHIVE_PERIOD_PRESETS),
    lang: z.enum(['en', 'ar']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'billing.view', allowMember: true })
  // Bulk egress is a different risk from reading one invoice: a member who may see the plan is not
  // automatically entitled to take every invoice out as an archive.
  requirePrincipal(req, { capability: 'content.export', allowMember: true })
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  if (!mayReadInvoiceList(role).allowed)
    throw new ApiError(403, 'Not allowed', undefined, 'billing.list.owner_only')

  const sources = loadAllDocumentSources(workspaceId, query.lang ?? 'en')
  const timeZone = sources[0]?.timeZone ?? 'UTC'
  const today = billingDay(new Date().toISOString(), timeZone)
  const decision = decideArchiveRequest({ role: 'owner', preset: query.preset, today })
  if (!decision.ok) throw new ApiError(403, 'Not allowed', undefined, 'billing.archive.owner_only')

  const inPeriod = sources.filter((source) => {
    const day = billingDay(source.record.issuedAt, timeZone)
    if (decision.period.from !== null && day < decision.period.from) return false
    if (decision.period.to !== null && day > decision.period.to) return false
    return true
  })

  const { t } = createAppTranslator(
    req.headers.get('accept-language')?.split(',')[0]?.trim() ?? 'en',
    'latn',
  )
  const files: { name: string; data: Uint8Array }[] = []
  const entries: ArchiveInvoice[] = []
  const encoder = new TextEncoder()
  const byNumber = new Map<string, Uint8Array>()
  for (const source of inPeriod) {
    const doc = decideDocument(source)
    if (!doc.ok) {
      throw new ApiError(
        422,
        doc.reasons.map((reason) => renderMessage(reason, t)).join(' '),
        doc.reasons,
        'billing.archive.record_refused',
      )
    }
    byNumber.set(source.record.number, encoder.encode(renderDocumentHtml(doc.view)))
    entries.push({
      number: source.record.number,
      issuedOn: billingDay(source.record.issuedAt, timeZone),
      kind: source.record.kind === 'credit_note' ? 'credit_note' : 'invoice',
      state:
        source.record.payState === 'void'
          ? 'void'
          : source.record.payState === 'unpaid'
            ? 'open'
            : 'paid',
    })
  }
  const manifest = buildManifest({ period: decision.period, invoices: entries })
  files.push({ name: 'manifest.txt', data: encoder.encode(manifestText(manifest)) })
  for (const entry of manifest.entries) {
    files.push({
      name: documentFileName(entry.number),
      data: byNumber.get(entry.number) as Uint8Array,
    })
  }
  const zip = buildZip(files)
  return new Response(new Uint8Array(zip), {
    headers: {
      'content-type': 'application/zip',
      'cache-control': 'no-store',
      'content-disposition': `attachment; filename="${archiveFileName(decision.period)}"`,
      'x-invoice-count': String(manifest.invoiceCount),
    },
  })
})
