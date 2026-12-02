/**
 * Plain-language summary of an /api/import result, built only from the fields the API returns:
 * `imported`, `rejectedCards` (cards that failed validation), `skippedModels` (note types the
 * importer does not support, so their notes were not imported) and, since IRS-001 rule 8,
 * `rejections` — the first 20 refused cards with the validator's own reason for each.
 *
 * The summary repeats only the reasons the API sent, at most two of them, and says "and N more"
 * from the counts it was given. It still never invents a reason or a count: an older server that
 * sends no `rejections` produces the previous wording exactly, which is why that field is optional.
 */
export interface ImportResultFields {
  imported?: number
  rejectedCards?: number
  skippedModels?: string[]
  /** The first refusals with their reasons (IRS-001 rule 8); absent from an older server. */
  rejections?: { index: number; reason: string }[]
  /** True when the server had more refusals than it sent reasons for. */
  rejectionsTruncated?: boolean
}

export interface ImportSummary {
  headline: string
  /** Null when everything in the file was imported. */
  warning: string | null
}

import { describeRejections } from '@learning-hub/core/import/rejections'

const MAX_NAMES = 5
const MAX_NAME_CHARS = 40

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many
}

function shortName(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim()
  return clean.length > MAX_NAME_CHARS ? `${clean.slice(0, MAX_NAME_CHARS - 1)}…` : clean
}

export function summarizeImport(res: ImportResultFields): ImportSummary {
  const imported = res.imported ?? 0
  const rejected = res.rejectedCards ?? 0
  const models = (res.skippedModels ?? []).filter((m) => typeof m === 'string' && m.trim() !== '')

  const parts: string[] = []
  if (rejected > 0) {
    parts.push(
      `${rejected} ${plural(rejected, 'card was', 'cards were')} not imported because ${plural(rejected, 'it', 'they')} failed validation.`,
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
      if (described) parts.push(`First refused: ${described}.`)
    }
  }
  if (models.length > 0) {
    const shown = models.slice(0, MAX_NAMES).map(shortName).join(', ')
    const more = models.length > MAX_NAMES ? ` and ${models.length - MAX_NAMES} more` : ''
    parts.push(
      `Notes using ${models.length} unsupported ${plural(models.length, 'note type', 'note types')} were skipped: ${shown}${more}.`,
    )
  }

  return {
    headline: `Imported ${imported} card${imported === 1 ? '' : 's'}`,
    warning: parts.length > 0 ? parts.join(' ') : null,
  }
}
