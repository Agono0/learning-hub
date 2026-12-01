/**
 * CNV-001: every capture records how much of the source survived conversion. The loss list is per
 * kind, never a single global number, and the state is clean, lossy or degraded (spec 17.09).
 */
export const LOSS_KINDS = [
  'link',
  'image',
  'table',
  'table_header_guess',
  'table_span',
  'table_too_large',
  'nested_table',
  'ordered_list',
  'nested_list',
  'list_style',
  'list_depth',
  'footnote',
  'math',
  'video',
  'unknown_tag',
  'large_code',
] as const

export type LossKind = (typeof LOSS_KINDS)[number]

export type LossList = Partial<Record<LossKind, number>>

export type ConversionState = 'clean' | 'lossy' | 'degraded'

/** Rule 1: one entry per dropped construct, with its count and its kind. */
export function addLoss(list: LossList, kind: LossKind, count = 1): LossList {
  if (count <= 0) return { ...list }
  return { ...list, [kind]: (list[kind] ?? 0) + count }
}

export function mergeLosses(...lists: LossList[]): LossList {
  return lists.reduce<LossList>((all, list) => {
    let next = all
    for (const kind of LOSS_KINDS) {
      const count = list[kind]
      if (count !== undefined && count > 0) next = addLoss(next, kind, count)
    }
    return next
  }, {})
}

export function totalLosses(list: LossList): number {
  return LOSS_KINDS.reduce((sum, kind) => sum + (list[kind] ?? 0), 0)
}

/** Rule 6: the budget is per kind, so one dropped table never hides twenty dropped images. */
export function lossesByKind(list: LossList): { kind: LossKind; count: number }[] {
  return LOSS_KINDS.map((kind) => ({ kind, count: list[kind] ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind))
}

/** Rule 5: under 40 percent of the source text surviving marks the capture degraded. */
export const DEGRADED_RATIO = 0.4

export function conversionState(
  sourceChars: number,
  textChars: number,
  list: LossList,
): ConversionState {
  if (sourceChars > 0 && textChars / sourceChars < DEGRADED_RATIO) return 'degraded'
  return totalLosses(list) > 0 ? 'lossy' : 'clean'
}

/** Rules 3 and 4: a clean capture shows no badge; a lossy one shows the count. */
export function lossBadge(
  state: ConversionState,
  list: LossList,
): { show: boolean; count: number; state: ConversionState } {
  return { show: state !== 'clean', count: totalLosses(list), state }
}
