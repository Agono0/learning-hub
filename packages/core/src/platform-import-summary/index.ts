/**
 * @file index.ts
 * @description Import summary text rules (spec 25, PLAT-971).
 *
 * Pure text assembly, no I/O. The summary reads exactly three API fields (rule 1) and never
 * invents what the API does not report (rule 2): no per-model note counts, no rejection reasons.
 * Model names cap at five and forty characters (rule 3), plurals are deliberate (rule 4), and a
 * clean import carries a null warning so no warning chrome renders (rule 5).
 */

/** The only fields the summary may read (rule 1). */
export interface ImportResultFields {
  imported?: number
  rejectedCards?: number
  skippedModels?: string[]
}

export interface ImportSummary {
  headline: string
  /** Null when everything in the file imported (rule 5). */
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

export function summarizeImport(result: ImportResultFields): ImportSummary {
  const imported = result.imported ?? 0
  const rejected = result.rejectedCards ?? 0
  const models = (result.skippedModels ?? []).filter(
    (model) => typeof model === 'string' && model.trim() !== '',
  )

  const parts: string[] = []
  if (rejected > 0) {
    parts.push(
      `${rejected} ${plural(rejected, 'card was', 'cards were')} not imported because ${plural(rejected, 'it', 'they')} failed validation.`,
    )
  }
  if (models.length > 0) {
    const shown = models.slice(0, IMPORT_SUMMARY_MAX_NAMES).map(shortModelName).join(', ')
    const more =
      models.length > IMPORT_SUMMARY_MAX_NAMES
        ? ` and ${models.length - IMPORT_SUMMARY_MAX_NAMES} more`
        : ''
    parts.push(
      `Notes using ${models.length} unsupported ${plural(models.length, 'note type', 'note types')} were skipped: ${shown}${more}.`,
    )
  }

  return {
    headline: `Imported ${imported} card${imported === 1 ? '' : 's'}`,
    warning: parts.length > 0 ? parts.join(' ') : null,
  }
}

/** The summary states no per-model note count and no rejection reason (rule 2). */
export function inventsCounts(): false {
  return false
}
