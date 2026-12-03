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

const LINK_RE = /(!?)\[\[([^\]|#]+)(#[^\]|]*)?(\|[^\]]*)?\]\]/g

export interface RewriteOptions {
  /** Title of the source note whose links are rewritten. */
  from: string
  /** Title of the target the links now point at. */
  to: string
  /** False when the link crosses into another workspace (KNW-621 rule 7). */
  sameWorkspace?: boolean
}

export interface RewriteResult {
  text: string
  /** Links rewritten to the target. */
  rewritten: number
  /** Links left alone because they cross a workspace boundary. */
  aliased: number
  /** Titles to add as aliases so the untouched links still resolve. */
  aliasesToAdd: string[]
}

/**
 * Rewrite links that point at the source so they point at the target instead
 * (KNW-621 rule 1): an embed stays an embed, a heading or block anchor stays
 * (rule 2), and custom link text is kept as written (rule 3). A link that crosses
 * a workspace boundary is not rewritten; the source title becomes an alias
 * instead, and it is counted separately (rule 7).
 */
export function rewriteLinks(text: string, options: RewriteOptions): RewriteResult {
  const from = options.from.trim()
  let rewritten = 0
  let aliased = 0
  LINK_RE.lastIndex = 0
  const out = text.replace(
    LINK_RE,
    (whole: string, bang: string, target: string, anchor?: string, label?: string) => {
      if (target.trim().toLowerCase() !== from.toLowerCase()) return whole
      if (options.sameWorkspace === false) {
        aliased++
        return whole
      }
      rewritten++
      return `${bang}[[${options.to}${anchor ?? ''}${label ?? ''}]]`
    },
  )
  return { text: out, rewritten, aliased, aliasesToAdd: aliased > 0 ? [from] : [] }
}

export type SourceFate =
  | { action: 'trash'; hiddenFromSearch: false }
  | { action: 'stub'; hiddenFromSearch: true; stubText: string }

/**
 * What happens to the source note after the merge: trashed by default
 * (KNW-622 rule 1), or left as a redirect stub that says where it went and stays
 * out of search (rules 2 and 3).
 */
export function planSourceFate(
  target: MergeNote,
  options: { keepStub?: boolean } = {},
): SourceFate {
  if (!options.keepStub) return { action: 'trash', hiddenFromSearch: false }
  return {
    action: 'stub',
    hiddenFromSearch: true,
    stubText: `Merged into [[${target.title}]].\n`,
  }
}

export interface MergeReport {
  /** Links that now point at the target (KNW-621 rule 8). */
  linksRewritten: number
  /** Links left alone because they cross a workspace boundary. */
  linksAliased: number
  /** Properties the person still has to choose between (KNW-620 rule 6). */
  propertyConflicts: number
  /** Tags the merge adds to the target. */
  tagsAdded: number
  /** Aliases the merge adds to the target. */
  aliasesAdded: number
}

/**
 * The counts a merge preview shows (KNW-620 rule 2): what moved, what clashed,
 * and what was added. Pure arithmetic over plans the caller already has, so the
 * preview and the write report the same numbers.
 */
export function summarizeMerge(
  preview: MergePreview,
  rewrite: RewriteResult,
  target: MergeNote,
): MergeReport {
  return {
    linksRewritten: rewrite.rewritten,
    linksAliased: rewrite.aliased,
    propertyConflicts: preview.propertyConflicts.length,
    tagsAdded: preview.tags.filter((t) => !target.tags.includes(t)).length,
    aliasesAdded: preview.aliases.filter((a) => !target.aliases.includes(a)).length,
  }
}
