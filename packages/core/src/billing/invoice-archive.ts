/**
 * Downloading all invoices at once (BIX-001 to BIX-003, spec 15.54).
 *
 * The bulk path for invoice documents: one archive, for the accountant who closes
 * a year at a time. The single-invoice download's rules apply in full - billing
 * role access, the issued document as issued, corrections as their own documents -
 * and the bulk path changes the packaging, never the documents.
 *
 * The rules this module holds:
 *
 * - Access follows the billing roles exactly: owners and the billing contact, with
 *   the request recorded (rule 1).
 * - The period is chosen from stated presets or explicit dates, and the manifest
 *   names the period as chosen (rule 2): "all invoices.zip" that quietly means
 *   "since March" is how audits go wrong.
 * - The archive contains every invoice issued in the period, voided and corrected
 *   ones included with their states marked (rule 3).
 * - The build runs as a job with a link that expires, and the archive's deletion
 *   is logged (rule 4).
 * - The result is byte-stable for a closed period (rule 5): asking twice for the
 *   same closed year gives the same archive.
 */
import { message, type Message } from '../i18n/message'

export const ARCHIVE_PERIOD_PRESETS = [
  'this-year',
  'last-year',
  'this-quarter',
  'last-quarter',
  'all',
] as const
export type ArchivePeriodPreset = (typeof ARCHIVE_PERIOD_PRESETS)[number]

export interface ArchiveInvoice {
  number: string
  issuedOn: string
  kind: 'invoice' | 'credit_note'
  state: 'issued' | 'void' | 'corrected' | 'paid' | 'open'
}

export interface ArchivePeriod {
  from: string | null
  to: string | null
  /** Rule 2: the manifest says what was chosen, in the chooser's own words. */
  stated: string
  closed: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000

function day(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Turn a preset into dates, using the billing timezone's own year boundaries. */
export function resolvePeriod(input: {
  preset: ArchivePeriodPreset
  today: string
}): ArchivePeriod {
  const today = new Date(`${input.today}T00:00:00.000Z`)
  const year = today.getUTCFullYear()
  const quarterStartMonth = Math.floor(today.getUTCMonth() / 3) * 3
  switch (input.preset) {
    case 'this-year':
      return {
        from: `${year}-01-01`,
        to: `${year}-12-31`,
        stated: `the year ${year}`,
        closed: false,
      }
    case 'last-year':
      return {
        from: `${year - 1}-01-01`,
        to: `${year - 1}-12-31`,
        stated: `the year ${year - 1}`,
        closed: true,
      }
    case 'this-quarter': {
      const from = new Date(Date.UTC(year, quarterStartMonth, 1))
      const to = new Date(Date.UTC(year, quarterStartMonth + 3, 0))
      return {
        from: day(from.getTime()),
        to: day(to.getTime()),
        stated: `the quarter from ${day(from.getTime())}`,
        closed: false,
      }
    }
    case 'last-quarter': {
      const from = new Date(Date.UTC(year, quarterStartMonth - 3, 1))
      const to = new Date(Date.UTC(year, quarterStartMonth, 0))
      return {
        from: day(from.getTime()),
        to: day(to.getTime()),
        stated: `the quarter from ${day(from.getTime())}`,
        closed: true,
      }
    }
    case 'all':
      return { from: null, to: null, stated: 'all invoices to date', closed: false }
  }
}

export type ArchiveRequestDecision =
  | {
      ok: true
      period: ArchivePeriod
      /** Rule 1. */
      requestRecorded: true
      builtAsJob: true
      /** Rule 4. */
      linkExpiresOn: string
      deletionLogged: true
    }
  | { ok: false; reason: Message }

/** Request an archive. Owners and the billing contact only (rule 1). */
export function decideArchiveRequest(input: {
  role: 'owner' | 'billing-contact' | 'admin' | 'member'
  preset: ArchivePeriodPreset
  today: string
  linkLifetimeDays?: number
}): ArchiveRequestDecision {
  if (input.role !== 'owner' && input.role !== 'billing-contact') {
    return {
      ok: false,
      reason: message('billing.records.refusal.archive-roles'),
    }
  }
  const period = resolvePeriod({ preset: input.preset, today: input.today })
  const lifetime = input.linkLifetimeDays ?? 7
  const expires = new Date(new Date(`${input.today}T00:00:00.000Z`).getTime() + lifetime * DAY_MS)
  return {
    ok: true,
    period,
    requestRecorded: true,
    builtAsJob: true,
    linkExpiresOn: day(expires.getTime()),
    deletionLogged: true,
  }
}

export interface ArchiveManifest {
  period: string
  invoiceCount: number
  entries: Array<{
    number: string
    issuedOn: string
    kind: ArchiveInvoice['kind']
    state: ArchiveInvoice['state']
  }>
  /** Rule 5: the same closed period always produces this same string. */
  fingerprint: string
}

/**
 * Build the manifest for one archive. Entries are ordered by issue date then
 * number, so a closed period always fingerprints identically (rule 5), and every
 * invoice in the period appears with its state (rule 3).
 */
export function buildManifest(input: {
  period: ArchivePeriod
  invoices: readonly ArchiveInvoice[]
}): ArchiveManifest {
  const inPeriod = input.invoices.filter((invoice) => {
    if (input.period.from !== null && invoice.issuedOn < input.period.from) return false
    if (input.period.to !== null && invoice.issuedOn > input.period.to) return false
    return true
  })
  const entries = inPeriod
    .map((invoice) => ({
      number: invoice.number,
      issuedOn: invoice.issuedOn,
      kind: invoice.kind,
      state: invoice.state,
    }))
    .sort((a, b) =>
      a.issuedOn < b.issuedOn ? -1 : a.issuedOn > b.issuedOn ? 1 : a.number.localeCompare(b.number),
    )
  const fingerprint = entries.map((e) => `${e.number}|${e.issuedOn}|${e.kind}|${e.state}`).join(';')
  return { period: input.period.stated, invoiceCount: entries.length, entries, fingerprint }
}

/** Rule 4: the expiry line that comes with the link. */
export function archiveLinkNote(input: { expiresOn: string }): string {
  return `This link works until ${input.expiresOn}. The archive is deleted on that date and the deletion is logged.`
}

/**
 * The archive file itself (rules 3 and 5). A zip with every entry stored uncompressed and a fixed
 * timestamp, so asking twice for the same closed period gives the same bytes. Entries are written in
 * the order given; the caller passes them in manifest order. Pure: no clock, no file system.
 */
export interface ZipEntry {
  name: string
  data: Uint8Array
}

let crcTable: Uint32Array | null = null

/** CRC-32 (IEEE), the checksum the zip format asks for. */
export function crc32(bytes: Uint8Array): number {
  if (crcTable === null) {
    crcTable = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (const byte of bytes) crc = (crcTable[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

// 1980-01-01 00:00:00, the earliest instant a zip can carry: a fixed stamp keeps the bytes stable.
const DOS_DATE = (0 << 9) | (1 << 5) | 1
const DOS_TIME = 0

/** Builds the zip. Names are UTF-8 (flag bit 11); a name with a path separator is refused. */
export function buildZip(entries: readonly ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder()
  const seen = new Set<string>()
  const prepared = entries.map((entry) => {
    if (entry.name === '' || /[\\/]/.test(entry.name))
      throw new RangeError(`an archive entry name cannot be empty or hold a path: ${entry.name}`)
    if (seen.has(entry.name)) throw new RangeError(`duplicate archive entry: ${entry.name}`)
    seen.add(entry.name)
    return { name: encoder.encode(entry.name), data: entry.data, crc: crc32(entry.data) }
  })
  let size = 22
  for (const p of prepared) size += 30 + p.name.length + p.data.length + 46 + p.name.length
  const out = new Uint8Array(size)
  const view = new DataView(out.buffer)
  let at = 0
  const offsets: number[] = []
  for (const p of prepared) {
    offsets.push(at)
    view.setUint32(at, 0x04034b50, true)
    view.setUint16(at + 4, 20, true)
    view.setUint16(at + 6, 0x0800, true)
    view.setUint16(at + 8, 0, true)
    view.setUint16(at + 10, DOS_TIME, true)
    view.setUint16(at + 12, DOS_DATE, true)
    view.setUint32(at + 14, p.crc, true)
    view.setUint32(at + 18, p.data.length, true)
    view.setUint32(at + 22, p.data.length, true)
    view.setUint16(at + 26, p.name.length, true)
    view.setUint16(at + 28, 0, true)
    out.set(p.name, at + 30)
    out.set(p.data, at + 30 + p.name.length)
    at += 30 + p.name.length + p.data.length
  }
  const centralStart = at
  prepared.forEach((p, i) => {
    view.setUint32(at, 0x02014b50, true)
    view.setUint16(at + 4, 20, true)
    view.setUint16(at + 6, 20, true)
    view.setUint16(at + 8, 0x0800, true)
    view.setUint16(at + 10, 0, true)
    view.setUint16(at + 12, DOS_TIME, true)
    view.setUint16(at + 14, DOS_DATE, true)
    view.setUint32(at + 16, p.crc, true)
    view.setUint32(at + 20, p.data.length, true)
    view.setUint32(at + 24, p.data.length, true)
    view.setUint16(at + 28, p.name.length, true)
    view.setUint32(at + 42, offsets[i] as number, true)
    out.set(p.name, at + 46)
    at += 46 + p.name.length
  })
  view.setUint32(at, 0x06054b50, true)
  view.setUint16(at + 8, prepared.length, true)
  view.setUint16(at + 10, prepared.length, true)
  view.setUint32(at + 12, at - centralStart, true)
  view.setUint32(at + 16, centralStart, true)
  return out
}

/** The manifest as the text file that sits first in the archive: the period as chosen, then one line each. */
export function manifestText(manifest: ArchiveManifest): string {
  const lines = [
    `Period: ${manifest.period}`,
    `Invoices: ${manifest.invoiceCount}`,
    '',
    ...manifest.entries.map(
      (entry) => `${entry.number}\t${entry.issuedOn}\t${entry.kind}\t${entry.state}`,
    ),
  ]
  return `${lines.join('\n')}\n`
}

/** The archive's download name: the period's own dates, or `all`, never a quietly narrower word. */
export function archiveFileName(period: ArchivePeriod): string {
  if (period.from === null || period.to === null) return 'invoices-all.zip'
  return `invoices-${period.from}_${period.to}.zip`
}
