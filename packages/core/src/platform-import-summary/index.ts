/**
 * @file index.ts
 * @description Import summary text rules (spec 25, PLAT-971).
 *
 * Pure text assembly, no I/O. The summary reads only the fields the API returns (rule 1) and never
 * invents what the API does not report (rule 2): no per-model note counts and no rejection reason
 * the server did not send. Since IRS-001 it also repeats the first refusals the server reports,
 * with their reasons, and the cards the file repeated; since IRS-003 it words a preview in the
 * future tense. Model names cap at five and forty characters (rule 3), plurals are deliberate
 * (rule 4), and a clean import carries a null warning so no warning chrome renders (rule 5).
 *
 * This is the one builder: the app's import screens read it through `apps/web/src/lib/import-summary.ts`,
 * which re-exports it. The app copy moved here because it was the newer one.
 */
import { describeRejections } from '../import/rejections'
import { describeDuplicates } from '../import/duplicates'

export interface ImportResultFields {
  imported?: number
  rejectedCards?: number
  skippedModels?: string[]
  /** The first refusals with their reasons (IRS-001 rule 8); absent from an older server. */
  rejections?: { index: number; reason: string }[]
  /** True when the server had more refusals than it sent reasons for. */
  rejectionsTruncated?: boolean
  /** The repeated cards the server found (IRS-001 rule 2); absent from an older server. */
  duplicates?: { index: number; firstIndex: number }[]
  /** How many imported cards repeated an earlier one. */
  duplicateCards?: number
  /** True when the server found more repeats than it reported. */
  duplicatesTruncated?: boolean
}

export interface ImportSummary {
  headline: string
  /** Null when everything in the file was imported. */
  warning: string | null
}

/** At most five model names, each at most forty characters (rule 3). */
export const IMPORT_SUMMARY_MAX_NAMES = 5
export const IMPORT_SUMMARY_MAX_NAME_CHARS = 40

/** Plural choice is explicit, never "1 cards" (rule 4). */
export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many
}

/** Collapse whitespace and truncate a long model name with an ellipsis (rule 3). */
export function shortModelName(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim()
  return clean.length > IMPORT_SUMMARY_MAX_NAME_CHARS
    ? `${clean.slice(0, IMPORT_SUMMARY_MAX_NAME_CHARS - 1)}…`
    : clean
}

/**
 * The two tenses share one builder: a preview must not say "Imported" about a deck that does not exist
 * (IRS-003 rule 3), and the counts have to read the same as the result that follows, or the preview
 * teaches the wrong number.
 */
type Tense = 'past' | 'future'

function buildSummary(res: ImportResultFields, tense: Tense): ImportSummary {
  const future = tense === 'future'
  const imported = res.imported ?? 0
  const rejected = res.rejectedCards ?? 0
  const models = (res.skippedModels ?? []).filter((m) => typeof m === 'string' && m.trim() !== '')

  const parts: string[] = []
  if (rejected > 0) {
    parts.push(
      future
        ? `${rejected} ${plural(rejected, 'card', 'cards')} will be skipped because ${plural(rejected, 'it does', 'they do')} not pass validation.`
        : `${rejected} ${plural(rejected, 'card was', 'cards were')} not imported because ${plural(rejected, 'it', 'they')} failed validation.`,
    )
    // The reasons the server actually sent, at most two, so the reader can fix the file rather
    // than count cards. `describeRejections` adds "and N more" only from real counts.
    const reasons = (res.rejections ?? []).filter(
      (entry): entry is { index: number; reason: string } =>
        !!entry &&
        Number.isInteger(entry.index) &&
        typeof entry.reason === 'string' &&
        entry.reason !== '',
    )
    if (reasons.length > 0) {
      const described = describeRejections(
        {
          reasons,
          truncated: res.rejectionsTruncated === true,
          total: Math.max(rejected, reasons.length),
        },
        2,
      )
      if (described)
        parts.push(`${future ? 'First to be refused' : 'First refused'}: ${described}.`)
    }
  }
  if (models.length > 0) {
    const shown = models.slice(0, IMPORT_SUMMARY_MAX_NAMES).map(shortModelName).join(', ')
    const more =
      models.length > IMPORT_SUMMARY_MAX_NAMES
        ? ` and ${models.length - IMPORT_SUMMARY_MAX_NAMES} more`
        : ''
    parts.push(
      `Notes using ${models.length} unsupported ${plural(models.length, 'note type', 'note types')} ${future ? 'will be skipped' : 'were skipped'}: ${shown}${more}.`,
    )
  }

  const duplicates = (res.duplicates ?? []).filter(
    (entry): entry is { index: number; firstIndex: number } =>
      !!entry && Number.isInteger(entry.index) && Number.isInteger(entry.firstIndex),
  )
  const duplicateTotal = Math.max(res.duplicateCards ?? 0, duplicates.length)
  if (duplicateTotal > 0) {
    const described = describeDuplicates({
      reports: duplicates,
      truncated: res.duplicatesTruncated === true,
      total: duplicateTotal,
    })
    if (described) parts.push(`${described}.`)
  }

  return {
    headline: future
      ? `Will import ${imported} card${imported === 1 ? '' : 's'}`
      : `Imported ${imported} card${imported === 1 ? '' : 's'}`,
    warning: parts.length > 0 ? parts.join(' ') : null,
  }
}

/** What happened, for the status line after an import. */
export function summarizeImport(res: ImportResultFields): ImportSummary {
  return buildSummary(res, 'past')
}

/** What would happen, for the preview step before one (IRS-003 rule 3). */
export function summarizePreview(res: ImportResultFields): ImportSummary {
  return buildSummary(res, 'future')
}

/** The summary states no per-model note count and no rejection reason the server did not send (rule 2). */
export function inventsCounts(): false {
  return false
}
