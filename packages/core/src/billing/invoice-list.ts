/**
 * The invoice list (IVL-001 to IVL-003, spec 15.92).
 *
 * The billing screen's invoice list as a working surface: finding one invoice
 * among hundreds. The columns others own hang on it; this module owns the
 * surface's order, its filters, its search and its completeness.
 *
 * The rules this module holds:
 *
 * - Default order is newest-first by issue date, stable by number as tiebreak
 *   (rule 1): a list whose order wobbles between visits erodes trust in every
 *   number on it.
 * - Filters are the status set the documents own and nothing else (rule 2).
 * - Search matches the invoice number and the buyer's own reference (rule 3):
 *   those are the two strings anyone ever holds when they come looking.
 * - The list paginates at a stated page size with the total count shown (rule 4).
 */

export const INVOICE_LIST_STATUSES = [
  'draft',
  'open',
  'paid',
  'void',
  'corrected',
  'past-due',
] as const
export type InvoiceListStatus = (typeof INVOICE_LIST_STATUSES)[number]

export interface ListableInvoice {
  number: string
  issuedOn: string
  status: InvoiceListStatus
  buyerReference: string | null
  amountMinor: number
}

export interface ListQuery {
  status: InvoiceListStatus | null
  search: string
  page: number
  pageSize: number
}

export const DEFAULT_PAGE_SIZE = 25
export const MAX_PAGE_SIZE = 100

export interface ListResult {
  rows: ListableInvoice[]
  totalCount: number
  page: number
  pageSize: number
  pageCount: number
  /** The filters actually applied, so the surface can state them. */
  appliedStatus: InvoiceListStatus | null
  appliedSearch: string
}

/** Sort newest-first by issue date, stable by number (rule 1). */
export function sortInvoices(invoices: readonly ListableInvoice[]): ListableInvoice[] {
  return [...invoices].sort((a, b) => {
    if (a.issuedOn !== b.issuedOn) return a.issuedOn < b.issuedOn ? 1 : -1
    return a.number.localeCompare(b.number)
  })
}

/** Filter by the status set (rule 2) and search number or buyer reference (rule 3). */
export function filterInvoices(
  invoices: readonly ListableInvoice[],
  input: { status: InvoiceListStatus | null; search: string },
): ListableInvoice[] {
  const needle = input.search.trim().toLowerCase()
  return invoices.filter((invoice) => {
    if (input.status !== null && invoice.status !== input.status) return false
    if (needle === '') return true
    const reference = invoice.buyerReference?.toLowerCase() ?? ''
    return invoice.number.toLowerCase().includes(needle) || reference.includes(needle)
  })
}

/** One page of the list, with the total count shown (rule 4). */
export function listInvoices(invoices: readonly ListableInvoice[], query: ListQuery): ListResult {
  const pageSize = Math.min(Math.max(1, query.pageSize || DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE)
  const filtered = filterInvoices(sortInvoices(invoices), {
    status: query.status,
    search: query.search,
  })
  const totalCount = filtered.length
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))
  const page = Math.min(Math.max(1, query.page), pageCount)
  const start = (page - 1) * pageSize
  return {
    rows: filtered.slice(start, start + pageSize),
    totalCount,
    page,
    pageSize,
    pageCount,
    appliedStatus: query.status,
    appliedSearch: query.search.trim(),
  }
}

/** IVL-003: who may read the list. */
export function mayReadInvoiceList(role: 'owner' | 'billing-contact' | 'admin' | 'member'): {
  allowed: boolean
  reason: string
} {
  if (role === 'owner' || role === 'billing-contact') {
    return { allowed: true, reason: 'billing documents are theirs to read' }
  }
  return {
    allowed: false,
    reason: 'the invoice list is available to the owner and the billing contacts',
  }
}
