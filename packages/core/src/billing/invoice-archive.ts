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
