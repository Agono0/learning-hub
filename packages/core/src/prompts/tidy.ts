/**
 * Annotation tidy suggestion (spec 18.60 NDG-004). Very short highlights next to each other are offered for
 * merging, never merged on their own.
 */

export interface ShortHighlight {
  id: string
  start: number
  end: number
}

export interface TidyGroup {
  ids: string[]
  mergedStart: number
  mergedEnd: number
}

/** Rule 5: "very short" is a number, not a feeling: fewer than this many characters. */
export const SHORT_HIGHLIGHT_CHARS = 12
/** Highlights closer than this to each other are adjacent for the purpose of the suggestion. */
export const ADJACENT_GAP_CHARS = 3

/** Rule 1: a suggestion, computed and offered. Nothing is changed here. */
export function tidyGroups(highlights: readonly ShortHighlight[]): TidyGroup[] {
  const short = [...highlights]
    .filter((h) => h.end - h.start < SHORT_HIGHLIGHT_CHARS)
    .sort((a, b) => a.start - b.start)
  const groups: TidyGroup[] = []
  for (const h of short) {
    const last = groups[groups.length - 1]
    if (last && h.start - last.mergedEnd <= ADJACENT_GAP_CHARS) {
      last.ids.push(h.id)
      last.mergedEnd = Math.max(last.mergedEnd, h.end)
    } else {
      groups.push({ ids: [h.id], mergedStart: h.start, mergedEnd: h.end })
    }
  }
  return groups.filter((g) => g.ids.length > 1)
}

/** Rule 2: the preview says exactly what the merge would do. Rule 3: and how to put it back. */
export interface TidyPreview {
  key: string
  params: Record<string, string | number>
  undo: { ids: string[]; restore: ShortHighlight[] }
}

export function tidyPreview(group: TidyGroup, highlights: readonly ShortHighlight[]): TidyPreview {
  const restore = highlights.filter((h) => group.ids.includes(h.id)).map((h) => ({ ...h }))
  return {
    key: 'l7a.prompts.tidy',
    params: { count: group.ids.length },
    undo: { ids: group.ids, restore },
  }
}
