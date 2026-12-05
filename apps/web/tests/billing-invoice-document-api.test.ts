/**
 * The invoice document and the archive over HTTP (B2, spec 15: BIL-001, INR-003, BIX-001).
 *
 * Records are issued through the real records route, so the document is read back from what the
 * product itself stored, not from a fixture the test wrote straight into the table.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createWorkspace, listMembers, recordInvoice, setWorkspaceSetting } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'billing-documents-')), 'db.sqlite')

let records: typeof import('@/server/handlers/billing/records/route')
let document: typeof import('@/server/handlers/billing/invoices/[id]/document/route')
let archive: typeof import('@/server/handlers/billing/invoices/archive/route')
let workspaceId: string
let invoiceId: string
let invoiceNumber: string

const headers = (json = false) => ({
  ...ownerHeaders(),
  ...(json ? { 'content-type': 'application/json' } : {}),
})
const get = (path: string) => new Request(`http://localhost/api/${path}`, { headers: headers() })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const setSetting = (key: string, value: string) =>
  setWorkspaceSetting({
    workspaceId,
    actorId: listMembers(workspaceId).find((m) => m.role === 'owner')?.id ?? '',
    key,
    value,
  })

const issue = () =>
  records.POST(
    new Request('http://localhost/api/billing/records', {
      method: 'POST',
      headers: headers(true),
      body: JSON.stringify({
        action: 'issue',
        workspaceId,
        lines: [{ description: 'Annual <plan>', amountMinor: 12_000 }],
        providerTax: { ratePercent: 14, baseMinor: 12_000, amountMinor: 1_680 },
        exemption: 'none',
        creditAppliedMinor: 0,
        buyerReference: 'PO-4411',
        language: null,
        prefix: 'INV',
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        dueOn: '2026-12-31',
        confirmed: true,
      }),
    }),
  )

beforeAll(async () => {
  records = await import('@/server/handlers/billing/records/route')
  document = await import('@/server/handlers/billing/invoices/[id]/document/route')
  archive = await import('@/server/handlers/billing/invoices/archive/route')
  workspaceId = createWorkspace({
    name: 'Document Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
})

it('refuses an anonymous caller', async () => {
  const res = await document.GET(
    new Request('http://localhost/api/billing/invoices/x/document'),
    ctx('x'),
  )
  expect(res.status).toBe(401)
})

it('issues the invoice the later tests read back', async () => {
  setSetting('billingSellerLegalName', 'Agono Ltd')
  setSetting('billingSellerAddress', '12 Nile Street, Cairo')
  setSetting('billingSellerRegistration', 'CR-4411')
  setSetting('billingSellerContact', 'billing@agono.example')
  const issued = await (await issue()).json()
  invoiceId = issued.invoice.id
  invoiceNumber = issued.invoice.number
})

it('refuses to print while the seller block is incomplete, before any markup exists', async () => {
  // The settings route will not store a blank field, so the incomplete workspace is one whose seller
  // block was never written: a record stored straight into it, as an older build would have left it.
  const bare = createWorkspace({
    name: 'No Seller',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  const stored = recordInvoice({
    workspaceId: bare,
    number: 'INV-2026-000001',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    currency: 'USD',
    netMinor: 100,
    taxMinor: 0,
    totalMinor: 100,
    issuedAt: '2026-12-02T10:00:00.000Z',
    lines: [{ description: 'Plan', amountMinor: 100 }],
  })
  const res = await document.GET(
    get(`billing/invoices/${stored.id}/document?workspaceId=${bare}`),
    ctx(stored.id),
  )
  expect(res.status).toBe(422)
  expect((await res.json()).code).toBe('billing.documents.seller_incomplete')
  const zip = await archive.GET(get(`billing/invoices/archive?workspaceId=${bare}&preset=all`))
  expect(zip.status).toBe(422)
  expect((await zip.json()).code).toBe('billing.archive.record_refused')
})

it('refuses a stored record that disagrees with itself rather than printing a repaired one', async () => {
  const other = createWorkspace({
    name: 'Broken Record',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  const broken = recordInvoice({
    workspaceId: other,
    number: 'INV-2026-999999',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    currency: 'USD',
    netMinor: 100,
    taxMinor: 10,
    totalMinor: 999,
    issuedAt: '2026-12-02T10:00:00.000Z',
    lines: [{ description: 'Plan', amountMinor: 100 }],
  })
  const res = await document.GET(
    get(`billing/invoices/${broken.id}/document?workspaceId=${other}`),
    ctx(broken.id),
  )
  expect(res.status).toBe(422)
  expect((await res.json()).code).toBe('billing.documents.inconsistent')
})

it('returns the stored invoice as a printable page with the stored figures', async () => {
  const res = await document.GET(
    get(`billing/invoices/${invoiceId}/document?workspaceId=${workspaceId}`),
    ctx(invoiceId),
  )
  expect(res.status).toBe(200)
  expect(res.headers.get('content-type')).toContain('text/html')
  expect(res.headers.get('content-disposition')).toContain(`${invoiceNumber}.html`)
  expect(res.headers.get('content-security-policy')).toContain("default-src 'none'")
  const html = await res.text()
  expect(html).toContain(invoiceNumber)
  expect(html).toContain('Agono Ltd')
  expect(html).toContain('Document Study')
  expect(html).toContain('PO-4411')
  expect(html).toContain('Annual &lt;plan&gt;')
  // 12,000 net + 1,680 tax = 13,680 stored; the page prints what is stored, as given.
  expect(html).toContain('<bdi dir="ltr">120.00</bdi>')
  expect(html).toContain('<bdi dir="ltr">16.80</bdi>')
  expect(html).toContain('<bdi dir="ltr">136.80</bdi>')
})

it('writes an Arabic page when asked and 404s an invoice from another workspace', async () => {
  const ar = await document.GET(
    get(`billing/invoices/${invoiceId}/document?workspaceId=${workspaceId}&lang=ar`),
    ctx(invoiceId),
  )
  expect(await ar.text()).toContain('dir="rtl"')
  const missing = await document.GET(
    get(`billing/invoices/inv_nope/document?workspaceId=${workspaceId}`),
    ctx('inv_nope'),
  )
  expect(missing.status).toBe(404)
})

it('packages the same documents in a zip with a manifest, and is byte-stable', async () => {
  const path = `billing/invoices/archive?workspaceId=${workspaceId}&preset=all`
  const first = await archive.GET(get(path))
  expect(first.status).toBe(200)
  expect(first.headers.get('content-type')).toBe('application/zip')
  expect(first.headers.get('content-disposition')).toContain('invoices-all.zip')
  expect(first.headers.get('x-invoice-count')).toBe('1')
  const bytes = new Uint8Array(await first.arrayBuffer())
  const text = new TextDecoder().decode(bytes)
  expect(text).toContain('manifest.txt')
  expect(text).toContain(`${invoiceNumber}.html`)
  expect(text).toContain('Period: all invoices to date')
  const second = new Uint8Array(await (await archive.GET(get(path))).arrayBuffer())
  expect(Array.from(second)).toEqual(Array.from(bytes))

  // The archive carries the document the single download returns, byte for byte.
  const single = await (
    await document.GET(
      get(`billing/invoices/${invoiceId}/document?workspaceId=${workspaceId}`),
      ctx(invoiceId),
    )
  ).text()
  expect(text).toContain(single)
})

it('rejects an unknown preset instead of quietly widening the period', async () => {
  const res = await archive.GET(
    get(`billing/invoices/archive?workspaceId=${workspaceId}&preset=since-march`),
  )
  expect(res.status).toBe(400)
})
