/**
 * Merge rules (spec 05.49, KNW-620 and KNW-621).
 *
 * A merge combines two notes into one without losing links. These functions plan
 * that: what the combined note holds, which properties clash, what happens to
 * links that pointed at the source, and what happens to the source itself. They
 * write nothing, so the route can show the preview and refuse before it writes.
 */

export interface MergeNote {
  id: string
  title: string
  body: string
  aliases: string[]
  tags: string[]
  properties: Record<string, string>
  workspaceId: string
  locked?: boolean
}

export type MergeRefusal = 'same-note' | 'locked-target' | 'locked-source'

export interface PropertyConflict {
  key: string
  target: string
  source: string
}

export interface MergePreview {
  ok: true
  /** The target body with the source appended under its title (KNW-620 rule 3). */
  combinedText: string
  /** Union of both tag lists, target first (rule 5). */
  tags: string[]
  /** Both alias lists, target first (rule 4). */
  aliases: string[]
  /** Properties that hold different values, for the person to choose (rule 6). */
  propertyConflicts: PropertyConflict[]
}

export type MergePreviewResult = MergePreview | { ok: false; code: MergeRefusal }

/** The heading the source's text is appended under. */
export function sourceHeading(source: MergeNote): string {
  return `## ${source.title}`
}

/**
 * Plan the merge of `source` into `target`: the combined text, the union of tags
 * and aliases, and the property conflicts. Refuses a note merged into itself
 * (rule 7) and a locked note on either side (rule 8).
 */
export function planMergePreview(target: MergeNote, source: MergeNote): MergePreviewResult {
  if (target.id === source.id) return { ok: false, code: 'same-note' }
  if (target.locked) return { ok: false, code: 'locked-target' }
  if (source.locked) return { ok: false, code: 'locked-source' }
  const combinedText = `${target.body.replace(/\s+$/, '')}\n\n${sourceHeading(source)}\n\n${source.body.replace(/\s+$/, '')}\n`
  const tags = [...new Set([...target.tags, ...source.tags])]
  const aliases = [...new Set([...target.aliases, ...source.aliases])]
  const propertyConflicts: PropertyConflict[] = []
  for (const [key, value] of Object.entries(source.properties)) {
    const existing = target.properties[key]
    if (existing !== undefined && existing !== value) {
      propertyConflicts.push({ key, target: existing, source: value })
    }
  }
  return { ok: true, combinedText, tags, aliases, propertyConflicts }
}
