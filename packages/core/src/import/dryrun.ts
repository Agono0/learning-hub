/**
 * The dry-run report: what an import WOULD do, before it writes a single row.
 *
 * IPT-001 is the rule this file implements: parse the whole input, write
 * nothing (not even a staging row), and report counts, totals and every item
 * that cannot be represented, each with its location in the input so the user
 * can fix it at the source or accept the loss.
 *
 * The report also carries a fingerprint of the exact input it described. The
 * confirm step requires that fingerprint back, so a confirmed import can never
 * run against a file that changed after the user read the report (rule 6).
 */
import { fnv1a64 } from '../export/hash'
import type { ImportedAttachmentFile, ImportedPage } from './markdown'
import type { ImportIssue, ImportSource } from './types'

export interface DryRunCounts {
  /** Pages that would be created. */
  pages: number
  /** Distinct property keys across the imported pages. */
  properties: number
  /** Wikilinks that resolve inside the imported set. */
  links: number
  /** Wikilinks that do not resolve (they become plain text). */
  unresolvedLinks: number
  /** Files that would be kept as attachments. */
  attachments: number
  /** Embeds whose target is not inside the folder. */
  brokenEmbeds: number
  /** CSV records that would become notes. */
  csvRows: number
  /** CSV rows skipped because a cell did not match its mapped type. */
  csvSkippedRows: number
  /** Files skipped entirely (encoding, unreadable, path escape). */
  skippedFiles: number
}

export interface DryRunTotals {
  files: number
  inputBytes: number
  attachmentBytes: number
}

export interface UnrepresentableItem {
  /** Where in the input, e.g. "Projects/Alpha.md" or "row 7, column \"due\"". */
  location: string
  /** What could not be represented, in the user's terms. */
  item: string
  /** Why, and what happens instead. */
  reason: string
}

export interface DryRunReport {
  source: ImportSource
  /** Fingerprint of the input; the confirm step must send it back unchanged. */
  fingerprint: string
  createdAt: string
  counts: DryRunCounts
  totals: DryRunTotals
  unrepresentable: UnrepresentableItem[]
  issues: ImportIssue[]
  warnings: string[]
}

/** Fingerprint a Markdown folder input: sorted paths plus their bytes. */
export function fingerprintMarkdownFiles(
  files: readonly { path: string; bytes: Uint8Array }[],
): string {
  const parts = files
    .map((file) => `${file.path.replace(/\\/g, '/')}:${fnv1a64(latin1(file.bytes))}`)
    .sort()
  return fnv1a64(parts.join('|'))
}

/** Fingerprint raw text (a CSV or archive payload). */
export function fingerprintText(text: string): string {
  return fnv1a64(text)
}

/** Byte-to-string without UTF-8 decoding, so a non-UTF-8 file still fingerprints. */
function latin1(bytes: Uint8Array): string {
  let out = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return out
}

export interface BuildDryRunInput {
  source: ImportSource
  fingerprint: string
  createdAt: string
  pages?: readonly ImportedPage[]
  attachments?: readonly ImportedAttachmentFile[]
  issues?: readonly ImportIssue[]
  skippedFiles?: number
  csvRows?: number
  csvSkippedRows?: number
  totals: DryRunTotals
  /** Extra warnings from the reader (e.g. a legacy archive upgrade). */
  warnings?: readonly string[]
}

/** Codes whose issues are "this cannot be represented as-is" (IPT-001 rule 3). */
const UNREPRESENTABLE_CODES = new Set([
  'unresolved-link',
  'broken-embed',
  'cell-type',
  'encoding',
  'title-collision',
  'frontmatter-structured',
])

/**
 * Assemble the report. Counts are derived from the same objects the writer
 * will use, so the numbers cannot be optimistic: an item that is missing here
 * is missing from the import too.
 */
export function buildDryRunReport(input: BuildDryRunInput): DryRunReport {
  const pages = input.pages ?? []
  const attachments = input.attachments ?? []
  const issues = [...(input.issues ?? [])]
  const propertyKeys = new Set<string>()
  let links = 0
  let unresolvedLinks = 0
  let brokenEmbeds = 0
  for (const page of pages) {
    for (const key of Object.keys(page.properties)) propertyKeys.add(key)
    for (const link of page.links) {
      if (link.resolvedTo) links += 1
      else unresolvedLinks += 1
    }
    for (const embed of page.embeds) {
      if (!embed.resolvedTo) brokenEmbeds += 1
    }
  }

  const unrepresentable: UnrepresentableItem[] = issues
    .filter((item) => UNREPRESENTABLE_CODES.has(item.code))
    .map((item) => ({ location: item.location, item: item.code, reason: item.message }))

  const warnings = [...(input.warnings ?? [])]
  if (unresolvedLinks > 0) {
    warnings.push(
      `${unresolvedLinks} link(s) point outside this folder and will be plain text after the import`,
    )
  }
  if (brokenEmbeds > 0) {
    warnings.push(
      `${brokenEmbeds} embedded file(s) are outside this folder; their references stay as written`,
    )
  }
  if (attachments.length > 0) {
    warnings.push(
      `${attachments.length} file(s) would be kept as attachments (${formatBytes(input.totals.attachmentBytes)}); attachments are counted and listed, but the note media store does not exist yet`,
    )
  }

  return {
    source: input.source,
    fingerprint: input.fingerprint,
    createdAt: input.createdAt,
    counts: {
      pages: pages.length,
      properties: propertyKeys.size,
      links,
      unresolvedLinks,
      attachments: attachments.length,
      brokenEmbeds,
      csvRows: input.csvRows ?? 0,
      csvSkippedRows: input.csvSkippedRows ?? 0,
      skippedFiles: input.skippedFiles ?? 0,
    },
    totals: input.totals,
    unrepresentable,
    issues,
    warnings,
  }
}

/** Human-readable byte size for report lines. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
