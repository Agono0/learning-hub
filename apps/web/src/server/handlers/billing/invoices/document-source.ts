/**
 * What the invoice document and the archive read, in one place so a single download and the archive
 * cannot disagree about a record (spec 15: BIL-001, INR-003, BIX-001).
 *
 * Everything comes from the stored rows and the workspace's own settings. Nothing is recomputed here:
 * `decideDocument` in the core checks that the stored figures agree and prints them as given.
 */
import { workspaceSettingDef } from '@learning-hub/core/workspace/settings'
import type { InvoiceLanguage } from '@learning-hub/core/billing/invoice-language'
import type { DocumentSource } from '@learning-hub/core/billing/invoice-document'
import { deriveInvoicePayState } from '@learning-hub/core/billing/pay-state'
import {
  getInvoiceWithLines,
  listInvoicesForWorkspace,
  workspaceDisplayName,
  type InvoiceLineRow,
  type InvoiceRow,
} from '@learning-hub/db/repos/invoices'
import { getWorkspaceSettings, listMembers } from '@learning-hub/db/repos/workspace-admin'

function settingValue(rows: { key: string; value: unknown }[], key: string): unknown {
  const row = rows.find((r) => r.key === key)
  return row ? row.value : workspaceSettingDef(key)?.default
}

/** The pay state of a stored row, from the facts on it (the same reading `recordPayState` makes). */
function payStateOf(row: InvoiceRow): DocumentSource['record']['payState'] {
  return deriveInvoicePayState({
    kind: row.kind,
    status: row.status,
    paidAt: row.paidAt,
    totalMinor: row.totalMinor,
    creditAppliedMinor: row.creditAppliedMinor,
  })
}

export interface WorkspaceDocumentFacts {
  seller: DocumentSource['seller']
  buyer: DocumentSource['buyer']
  timeZone: string
}

/** The seller block, the buyer block and the billing zone for one workspace. */
function workspaceDocumentFacts(workspaceId: string): WorkspaceDocumentFacts {
  const settings = getWorkspaceSettings(workspaceId)
  const owner = listMembers(workspaceId).find((member) => member.role === 'owner')
  return {
    seller: {
      legalName: String(settingValue(settings, 'billingSellerLegalName') ?? ''),
      address: String(settingValue(settings, 'billingSellerAddress') ?? ''),
      registration: String(settingValue(settings, 'billingSellerRegistration') ?? ''),
      contact: String(settingValue(settings, 'billingSellerContact') ?? ''),
    },
    buyer: {
      name: workspaceDisplayName(workspaceId) ?? workspaceId,
      email: owner?.email ?? '',
    },
    timeZone: String(settingValue(settings, 'billingTimezone') ?? 'UTC'),
  }
}

/** One stored row and its lines as the document module reads them. */
function documentSourceFor(
  row: InvoiceRow,
  lines: readonly InvoiceLineRow[],
  facts: WorkspaceDocumentFacts,
  language: InvoiceLanguage,
): DocumentSource {
  return {
    record: {
      number: row.number,
      kind:
        row.kind === 'credit_note' ? 'credit_note' : row.kind === 'voided' ? 'voided' : 'invoice',
      currency: row.currency,
      netMinor: row.netMinor,
      taxMinor: row.taxMinor,
      totalMinor: row.totalMinor,
      payState: payStateOf(row),
      issuedAt: row.issuedAt,
      dueAt: row.dueAt ?? null,
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      buyerReference: row.buyerReference ?? null,
    },
    lines: lines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      amountMinor: line.amountMinor,
    })),
    seller: facts.seller,
    buyer: facts.buyer,
    language,
    timeZone: facts.timeZone,
  }
}

/** One invoice by id, for the single download. Null when the workspace has no such invoice. */
export function loadDocumentSource(
  workspaceId: string,
  invoiceId: string,
  language: InvoiceLanguage,
): DocumentSource | null {
  const found = getInvoiceWithLines(workspaceId, invoiceId)
  if (!found) return null
  return documentSourceFor(
    found.invoice,
    found.lines,
    workspaceDocumentFacts(workspaceId),
    language,
  )
}

/** Every stored invoice with its lines, oldest first, for the archive. */
export function loadAllDocumentSources(
  workspaceId: string,
  language: InvoiceLanguage,
): DocumentSource[] {
  const facts = workspaceDocumentFacts(workspaceId)
  return listInvoicesForWorkspace(workspaceId).map((row) => {
    const withLines = getInvoiceWithLines(workspaceId, row.id)
    return documentSourceFor(row, withLines?.lines ?? [], facts, language)
  })
}
