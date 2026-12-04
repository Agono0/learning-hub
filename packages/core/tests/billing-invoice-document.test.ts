/**
 * The invoice document, its archive, the delivery wording and the usage rows (B2 and B6, spec 15:
 * BIL-001, INL-001, SEL-001, INR-003, BIX-001, USE-001, USE-004).
 *
 * The document test pins a total: the page prints the stored figures and nothing else, and a record
 * that disagrees with itself is refused rather than repaired.
 */
import { describe, expect, it } from 'vitest'
import {
  decideDocument,
  documentAmount,
  documentFileName,
  escapeHtml,
  renderDocumentHtml,
  type DocumentSource,
} from '../src/billing/invoice-document'
import {
  archiveFileName,
  buildManifest,
  buildZip,
  crc32,
  manifestText,
  resolvePeriod,
} from '../src/billing/invoice-archive'
import { deliveryRow, deliveryWording } from '../src/billing/invoice-delivery'
import { deliveryView, type RecordsInput } from '../src/billing/records'
import {
  AUTOMATION_METER_KEY,
  PLAN_LIMIT_CODE,
  bytesLabel,
  planLimitRefusal,
  usageRow,
  usageRows,
  withAutomationUsage,
  type AutomationUsageInput,
  type UsageMeterInput,
} from '../src/billing/usage-rows'

const seller = {
  legalName: 'Nile Study Ltd',
  address: '12 Corniche\nCairo',
  registration: 'CR-4412',
  contact: 'billing@nile.example',
}

const source = (over: Partial<DocumentSource> = {}): DocumentSource => ({
  record: {
    number: 'INV-2026-0007',
    kind: 'invoice',
    currency: 'USD',
    netMinor: 120_000,
    taxMinor: 16_800,
    totalMinor: 136_800,
    payState: 'unpaid',
    issuedAt: '2026-12-02T10:00:00.000Z',
    dueAt: '2026-12-31T00:00:00.000Z',
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    buyerReference: 'PO-4411',
  },
  lines: [
    { description: 'Annual plan', quantity: 1, amountMinor: 100_000 },
    { description: 'Onboarding <b>', quantity: 2, amountMinor: 20_000 },
  ],
  seller,
  buyer: { name: 'Study Group', email: 'owner@study.example' },
  language: 'en',
  timeZone: 'Africa/Cairo',
  ...over,
})

describe('the invoice document (B2)', () => {
  it('prints the number, both blocks, the lines, the tax and the pinned total from the stored record', () => {
    const decision = decideDocument(source())
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    const html = renderDocumentHtml(decision.view)
    expect(html).toContain('INV-2026-0007')
    expect(html).toContain('Nile Study Ltd')
    expect(html).toContain('CR-4412')
    expect(html).toContain('Study Group')
    expect(html).toContain('owner@study.example')
    expect(html).toContain('Annual plan')
    expect(html).toContain('PO-4411')
    // The three stored figures, as given: 1,200.00 net, 168.00 tax, 1,368.00 total.
    expect(decision.view.net).toBe('1,200.00')
    expect(decision.view.tax).toBe('168.00')
    expect(decision.view.total).toBe('1,368.00')
    expect(html).toContain('<bdi dir="ltr">1,368.00</bdi>')
    expect(html).toContain('lang="en" dir="ltr"')
  })

  it('escapes what a customer typed and never runs it', () => {
    const decision = decideDocument(source())
    if (!decision.ok) throw new Error('expected a document')
    const html = renderDocumentHtml(decision.view)
    expect(html).toContain('Onboarding &lt;b&gt;')
    expect(html).not.toContain('Onboarding <b>')
    expect(html).not.toContain('<script')
    expect(escapeHtml(`"&'<>`)).toBe('&quot;&amp;&#39;&lt;&gt;')
  })

  it('refuses before rendering when the seller block is incomplete', () => {
    const decision = decideDocument(source({ seller: { ...seller, registration: ' ' } }))
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.reasons[0]?.key).toBe('billing.records.refusal.seller')
    expect(decision.inconsistent).toBe(false)
  })

  it('refuses a record that disagrees with itself instead of repairing it', () => {
    const base = source()
    const badTotal = decideDocument(source({ record: { ...base.record, totalMinor: 136_900 } }))
    expect(badTotal.ok).toBe(false)
    if (!badTotal.ok) {
      expect(badTotal.inconsistent).toBe(true)
      expect(badTotal.reasons.map((r) => r.key)).toContain('billing.documents.refusal.inconsistent')
    }
    const badLines = decideDocument(
      source({ lines: [{ description: 'Annual plan', quantity: 1, amountMinor: 100_000 }] }),
    )
    expect(badLines.ok).toBe(false)
    if (!badLines.ok)
      expect(badLines.reasons.map((r) => r.key)).toContain(
        'billing.documents.refusal.lines-disagree',
      )
    expect(decideDocument(source({ lines: [] })).ok).toBe(false)
  })

  it('does not hold a credit note to its original net, and titles it as a credit note', () => {
    const base = source()
    const decision = decideDocument(
      source({
        record: {
          ...base.record,
          kind: 'credit_note',
          taxMinor: 0,
          netMinor: 136_800,
          totalMinor: 136_800,
        },
        lines: [
          {
            description: 'Correction of INV-2026-0007: wrong plan',
            quantity: 1,
            amountMinor: 5_000,
          },
        ],
      }),
    )
    expect(decision.ok).toBe(true)
    if (decision.ok) expect(decision.view.title).toBe('Credit note')
  })

  it('writes an Arabic invoice right to left with figures kept left to right, and marks a void one', () => {
    const base = source()
    const decision = decideDocument(
      source({ language: 'ar', record: { ...base.record, payState: 'void' } }),
    )
    if (!decision.ok) throw new Error('expected a document')
    const html = renderDocumentHtml(decision.view)
    expect(html).toContain('lang="ar" dir="rtl"')
    expect(html).toContain('فاتورة')
    expect(html).toContain('ملغاة')
    expect(html).toContain('<bdi dir="ltr">1,368.00</bdi>')
  })

  it('formats whole minor units with integer math and names a safe file', () => {
    expect(documentAmount(0)).toBe('0.00')
    expect(documentAmount(5)).toBe('0.05')
    expect(documentAmount(123_456_789)).toBe('1,234,567.89')
    expect(documentFileName('INV/2026 0007')).toBe('INV_2026_0007.html')
    expect(documentFileName('///')).toBe('invoice.html')
  })
})

/** Reads a stored-entry zip back: names, sizes and the checksum each entry declares. */
function readZip(bytes: Uint8Array): { name: string; data: Uint8Array; crc: number }[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const end = bytes.length - 22
  expect(view.getUint32(end, true)).toBe(0x06054b50)
  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  const out: { name: string; data: Uint8Array; crc: number }[] = []
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50)
    const crc = view.getUint32(at + 16, true)
    const size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))
    const dataStart =
      local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    out.push({ name, data: bytes.subarray(dataStart, dataStart + size), crc })
    at += 46 + nameLength
  }
  return out
}

describe('the invoice archive (B2)', () => {
  const entries = [
    { name: 'manifest.txt', data: new TextEncoder().encode('Period: the year 2026\n') },
    { name: 'INV-2026-0001.html', data: new TextEncoder().encode('<p>one</p>') },
    { name: 'INV-2026-0002.html', data: new TextEncoder().encode('<p>دفعة</p>') },
  ]

  it('checksums the way zip does', () => {
    // The standard CRC-32 check value.
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })

  it('writes a zip that reads back entry by entry and is byte-stable', () => {
    const a = buildZip(entries)
    const b = buildZip(entries)
    expect(Array.from(a)).toEqual(Array.from(b))
    const back = readZip(a)
    expect(back.map((e) => e.name)).toEqual(entries.map((e) => e.name))
    back.forEach((e, i) => {
      expect(new TextDecoder().decode(e.data)).toBe(new TextDecoder().decode(entries[i]?.data))
      expect(e.crc).toBe(crc32(e.data))
    })
  })

  it('refuses a path or a duplicate name rather than writing an unreadable archive', () => {
    expect(() => buildZip([{ name: 'a/b.html', data: new Uint8Array() }])).toThrow(RangeError)
    expect(() => buildZip([{ name: '', data: new Uint8Array() }])).toThrow(RangeError)
    const one = { name: 'a.html', data: new Uint8Array() }
    expect(() => buildZip([one, one])).toThrow(/duplicate/)
  })

  it('names the period as chosen in the manifest and the file name', () => {
    const period = resolvePeriod({ preset: 'last-year', today: '2026-12-04' })
    const manifest = buildManifest({
      period,
      invoices: [
        { number: 'INV-2025-0002', issuedOn: '2025-06-01', kind: 'invoice', state: 'void' },
        { number: 'INV-2025-0001', issuedOn: '2025-03-01', kind: 'invoice', state: 'paid' },
        { number: 'INV-2026-0001', issuedOn: '2026-01-05', kind: 'invoice', state: 'open' },
      ],
    })
    expect(manifest.invoiceCount).toBe(2)
    const text = manifestText(manifest)
    expect(text.startsWith('Period: the year 2025\nInvoices: 2\n')).toBe(true)
    expect(text).toContain('INV-2025-0002\t2025-06-01\tinvoice\tvoid')
    expect(archiveFileName(period)).toBe('invoices-2025-01-01_2025-12-31.zip')
    expect(archiveFileName(resolvePeriod({ preset: 'all', today: '2026-12-04' }))).toBe(
      'invoices-all.zip',
    )
  })
})

describe('delivery wording (B2)', () => {
  it('says the owner sends it by hand when there is no mail transport, and offers no resend', () => {
    const row = deliveryRow({ invoiceNumber: 'INV-1', sends: [] })
    const wording = deliveryWording({ row, transportConnected: false })
    expect(wording.line.key).toBe('billing.documents.delivery.by-hand')
    expect(wording.resendOffered).toBe(false)
  })

  it("shows the mail path's own state only when there is a transport that observed it", () => {
    const row = deliveryRow({
      invoiceNumber: 'INV-1',
      sends: [{ state: 'delivered', at: '2026-12-01T00:00:00Z', to: 'a@b.example' }],
    })
    const wording = deliveryWording({ row, transportConnected: true })
    expect(wording.line.key).toBe('billing.records.delivery.state.delivered')
    expect(wording.resendOffered).toBe(true)
  })

  it('the records screen reads no delivery for any record in this build', () => {
    const input = {
      records: [
        {
          id: 'i1',
          number: 'INV-1',
          kind: 'invoice',
          currency: 'USD',
          netMinor: 1,
          taxMinor: 0,
          totalMinor: 1,
          status: 'open',
          issuedAt: '2026-12-01T00:00:00Z',
          dueAt: null,
          paidAt: null,
          buyerReference: null,
          disputeOpen: false,
        },
      ],
      contacts: {
        primary: { memberId: 'm', email: 'a@b.example', isMember: true, addressVerified: true },
        second: null,
      },
      sends: [],
    } as unknown as RecordsInput
    const view = deliveryView(input)
    expect(view.mailTransportConnected).toBe(false)
    expect(view.rows[0]?.line.key).toBe('billing.documents.delivery.by-hand')
    expect(view.rows[0]?.resendAllowed).toBe(false)
    expect(view.rows[0]?.problem).toBeNull()
  })
})

const meter = (over: Partial<UsageMeterInput> = {}): UsageMeterInput => ({
  limitKey: 'ai_requests_monthly',
  unit: 'requests',
  value: 40,
  measured: true,
  state: 'under',
  effectiveLimit: 100,
  resetAt: '2027-01-01T00:00:00.000Z',
  ...over,
})

describe('usage rows (B6)', () => {
  it('reads used, limit and share from the meter and never recomputes a count', () => {
    const row = usageRow(meter())
    expect(row).toMatchObject({ kind: 'under', used: 40, limit: 100, share: 0.4 })
  })

  it('keeps "not measured" as its own state, never a confident zero', () => {
    const row = usageRow(meter({ value: null, measured: false }))
    expect(row.kind).toBe('not-measured')
    expect(row.used).toBeNull()
    expect(row.share).toBeNull()
  })

  it('has no share for an unlimited meter and clamps one that is over', () => {
    expect(usageRow(meter({ effectiveLimit: 'unlimited' }))).toMatchObject({
      limit: null,
      share: null,
    })
    expect(usageRow(meter({ value: 150, state: 'over' })).share).toBe(1)
  })

  it('orders over, then near, then the rest, then not measured, stably', () => {
    const ordered = usageRows([
      meter({ limitKey: 'a', value: null, measured: false }),
      meter({ limitKey: 'b' }),
      meter({ limitKey: 'c', state: 'near', value: 85 }),
      meter({ limitKey: 'd', state: 'over', value: 120 }),
      meter({ limitKey: 'e' }),
    ])
    expect(ordered.map((row) => row.limitKey)).toEqual(['d', 'c', 'b', 'e', 'a'])
  })

  it('writes bytes in the largest binary unit', () => {
    expect(bytesLabel(0)).toEqual({ value: '0', unit: 'B' })
    expect(bytesLabel(1536)).toEqual({ value: '1.5', unit: 'KB' })
    expect(bytesLabel(5 * 1024 ** 3)).toEqual({ value: '5.0', unit: 'GB' })
  })
})

describe('the over-limit refusal as a state (B6)', () => {
  const refusal = {
    code: PLAN_LIMIT_CODE,
    detail: {
      limitKey: 'ai_requests_monthly',
      usage: 100,
      limit: 100,
      resetAt: '2027-01-01T00:00:00.000Z',
    },
  }

  it('reads the limit, the numbers and the reset date off the failed request', () => {
    expect(planLimitRefusal(refusal)).toEqual({
      limitKey: 'ai_requests_monthly',
      usage: 100,
      limit: 100,
      resetAt: '2027-01-01T00:00:00.000Z',
    })
  })

  it('returns null for any other failure, and for a half-formed refusal', () => {
    expect(planLimitRefusal(new Error('boom'))).toBeNull()
    expect(planLimitRefusal({ code: 'other', detail: refusal.detail })).toBeNull()
    expect(planLimitRefusal({ code: PLAN_LIMIT_CODE, detail: { limitKey: 'x' } })).toBeNull()
    expect(planLimitRefusal(null)).toBeNull()
  })

  it('has no reset date for a level meter', () => {
    const { resetAt: _drop, ...noReset } = refusal.detail
    expect(planLimitRefusal({ code: PLAN_LIMIT_CODE, detail: noReset })?.resetAt).toBeNull()
  })
})

describe('the automation meter, read from the engine', () => {
  const unmeasured = (): UsageMeterInput[] => [
    {
      limitKey: AUTOMATION_METER_KEY,
      unit: 'requests',
      value: null,
      measured: false,
      state: 'under',
      effectiveLimit: 100,
      resetAt: '2027-01-01T00:00:00.000Z',
    },
    {
      limitKey: 'ai_requests_monthly',
      unit: 'requests',
      value: 10,
      measured: true,
      state: 'under',
      effectiveLimit: 100,
      resetAt: '2027-01-01T00:00:00.000Z',
    },
  ]

  const engine = (over: Partial<AutomationUsageInput> = {}): AutomationUsageInput => ({
    limit: 100,
    unreadable: false,
    used: 42,
    resetAt: '2027-01-01T00:00:00.000Z',
    droppedRuns: 0,
    enabled: { count: 3, cap: 10 },
    ...over,
  })

  const automationRow = (rows: ReturnType<typeof withAutomationUsage>) =>
    rows.find((row) => row.limitKey === AUTOMATION_METER_KEY)!

  it('replaces the row the meter table could not measure with the engine count', () => {
    const row = automationRow(withAutomationUsage(usageRows(unmeasured()), engine()))
    expect(row).toMatchObject({
      limitKey: AUTOMATION_METER_KEY,
      kind: 'under',
      used: 42,
      limit: 100,
      resetAt: '2027-01-01T00:00:00.000Z',
    })
    expect(row.share).toBeCloseTo(0.42, 5)
  })

  it('leaves every row exactly as it was when the engine read failed', () => {
    const rows = usageRows(unmeasured())
    expect(withAutomationUsage(rows, null)).toEqual(rows)
    expect(automationRow(withAutomationUsage(rows, null)).kind).toBe('not-measured')
  })

  it('calls a run count over the cap over, and the same count near it at 80 per cent', () => {
    const over = automationRow(withAutomationUsage(usageRows(unmeasured()), engine({ used: 101 })))
    expect(over.kind).toBe('over')
    expect(over.share).toBe(1)
    const near = automationRow(withAutomationUsage(usageRows(unmeasured()), engine({ used: 80 })))
    expect(near.kind).toBe('near')
  })

  it('keeps the count and drops the limit when the plan cap could not be read', () => {
    const row = automationRow(
      withAutomationUsage(usageRows(unmeasured()), engine({ unreadable: true })),
    )
    expect(row.kind).toBe('unreadable')
    expect(row.used).toBe(42)
    expect(row.limit).toBeNull()
    expect(row.share).toBeNull()
  })

  it('sorts the automation row to the top when it is over, like every other meter', () => {
    const rows = withAutomationUsage(usageRows(unmeasured()), engine({ used: 500 }))
    expect(rows[0].limitKey).toBe(AUTOMATION_METER_KEY)
    expect(rows[1].limitKey).toBe('ai_requests_monthly')
  })
})
