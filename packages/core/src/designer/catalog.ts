/**
 * Widget catalog metadata, validation and search (spec 06.06 DSG-500).
 *
 * Every widget the designer can place declares the same metadata: a title and a description in both
 * languages, keywords that include Arabic, exactly one of the six fixed groups, an icon and a preview
 * mode. The catalog panel, its search and the settings panel all read from this one list, and
 * registration refuses an incomplete entry instead of rendering a half-empty card.
 *
 * Search is deliberately simple: lowercase, Arabic-normalised substring matching over the title, the
 * description and the keywords, with no stemming, so English and Arabic behave the same way. A card
 * previews from sample data or says it needs data; it never reads the learner's real numbers.
 */
import { normalizeArabic } from './entity-picker'

/** The six groups, in the order the panel shows them (DSG-500 rule 3). */
export const WIDGET_GROUPS = ['learning', 'focus', 'data', 'content', 'decor', 'plugins'] as const
export type WidgetGroup = (typeof WIDGET_GROUPS)[number]

/** i18n keys for the group headers, so the panel never hard-codes a name. */
export const WIDGET_GROUP_LABEL_KEY: Readonly<Record<WidgetGroup, string>> = {
  learning: 'designer.group.learning',
  focus: 'designer.group.focus',
  data: 'designer.group.data',
  content: 'designer.group.content',
  decor: 'designer.group.decor',
  plugins: 'designer.group.plugins',
}

/** How a card previews itself (rules 4 and 5). */
export type PreviewMode = 'sample' | 'needs_data'

export interface WidgetMetadata {
  id: string
  title: string
  titleAr: string
  description: string
  descriptionAr: string
  group: WidgetGroup
  /** English and Arabic search terms; at least one Arabic term is required (rule 1). */
  keywords: readonly string[]
  icon?: string
  preview: PreviewMode
  /** Plugin widgets carry their plugin's name as a subtitle (rule 6). */
  pluginName?: string
}

export type CatalogRefusalCode =
  'duplicate_id' | 'missing_field' | 'unknown_group' | 'missing_arabic_keyword'

export interface CatalogRefusal {
  id: string
  code: CatalogRefusalCode
  /** One short sentence for the console; the entry is refused, never repaired silently. */
  reason: string
}

const ARABIC = /[\u0600-\u06FF]/

/** True when the text carries at least one Arabic letter. */
export function hasArabic(text: string): boolean {
  return ARABIC.test(text)
}

const REQUIRED_TEXT_FIELDS = ['title', 'titleAr', 'description', 'descriptionAr'] as const

/** Why one entry cannot be registered, or null when it is complete (rule 7). */
export function catalogProblem(entry: WidgetMetadata): CatalogRefusal | null {
  const id = entry.id
  if (!id) return { id, code: 'missing_field', reason: 'A widget needs an id.' }
  for (const field of REQUIRED_TEXT_FIELDS) {
    const value = entry[field]
    if (typeof value !== 'string' || !value.trim()) {
      return { id, code: 'missing_field', reason: `The widget "${id}" has no ${field}.` }
    }
  }
  if (!WIDGET_GROUPS.includes(entry.group)) {
    return { id, code: 'unknown_group', reason: `The widget "${id}" is in an unknown group.` }
  }
  const keywords = entry.keywords ?? []
  if (!keywords.some((keyword) => hasArabic(keyword))) {
    return {
      id,
      code: 'missing_arabic_keyword',
      reason: `The widget "${id}" has no Arabic keyword.`,
    }
  }
  if (entry.group === 'plugins' && !entry.pluginName) {
    return { id, code: 'missing_field', reason: `The plugin widget "${id}" has no plugin name.` }
  }
  return null
}

export interface CatalogRegistration {
  accepted: WidgetMetadata[]
  refused: CatalogRefusal[]
}

/** Validate a whole registry; duplicates are refused by the second entry, order preserved (rule 7). */
export function registerWidgets(entries: readonly WidgetMetadata[]): CatalogRegistration {
  const accepted: WidgetMetadata[] = []
  const refused: CatalogRefusal[] = []
  const seen = new Set<string>()
  for (const entry of entries) {
    const problem = catalogProblem(entry)
    if (problem) {
      refused.push(problem)
      continue
    }
    if (seen.has(entry.id)) {
      refused.push({
        id: entry.id,
        code: 'duplicate_id',
        reason: `A widget with the id "${entry.id}" is already registered.`,
      })
      continue
    }
    seen.add(entry.id)
    accepted.push(entry)
  }
  return { accepted, refused }
}

export type MatchField = 'title' | 'description' | 'keyword'

export interface CatalogMatch {
  entry: WidgetMetadata
  /** 5 exact title, 4 title prefix, 3 title contains, 2 keyword, 1 description. */
  score: number
  matched: MatchField
}

const SCORE: Readonly<Record<MatchField, number>> = {
  title: 3,
  keyword: 2,
  description: 1,
}

function scoreText(haystack: string, needle: string, field: MatchField): number {
  const hay = normalizeArabic(haystack).toLowerCase()
  if (!hay) return 0
  if (field === 'title') {
    if (hay === needle) return 5
    if (hay.startsWith(needle)) return 4
    if (hay.includes(needle)) return 3
    return 0
  }
  return hay.includes(needle) ? SCORE[field] : 0
}

function matchOne(entry: WidgetMetadata, needle: string): CatalogMatch | null {
  const title = Math.max(
    scoreText(entry.title, needle, 'title'),
    scoreText(entry.titleAr, needle, 'title'),
  )
  let best: CatalogMatch | null = title ? { entry, score: title, matched: 'title' } : null
  for (const keyword of entry.keywords) {
    const score = scoreText(keyword, needle, 'keyword')
    if (score && (!best || score > best.score)) best = { entry, score, matched: 'keyword' }
  }
  const description = Math.max(
    scoreText(entry.description, needle, 'description'),
    scoreText(entry.descriptionAr, needle, 'description'),
  )
  if (description && (!best || description > best.score)) {
    best = { entry, score: description, matched: 'description' }
  }
  return best
}

/** Search the catalog in either language; an empty query lists everything in registry order (rule 2). */
export function searchWidgets(
  entries: readonly WidgetMetadata[],
  query: string,
  limit = 50,
): CatalogMatch[] {
  const needle = normalizeArabic(query).trim().toLowerCase()
  if (!needle)
    return entries.slice(0, limit).map((entry) => ({ entry, score: 0, matched: 'title' }))
  const matches: CatalogMatch[] = []
  for (const entry of entries) {
    const match = matchOne(entry, needle)
    if (match) matches.push(match)
  }
  return matches
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
}

export interface CatalogSection {
  group: WidgetGroup
  labelKey: string
  matches: CatalogMatch[]
}

/** The panel: fixed group order, each group keeping the search ranking, empty groups dropped. */
export function catalogSections(entries: readonly WidgetMetadata[], query = ''): CatalogSection[] {
  const matches = searchWidgets(entries, query, entries.length)
  const sections: CatalogSection[] = []
  for (const group of WIDGET_GROUPS) {
    const inGroup = matches.filter((match) => match.entry.group === group)
    if (!inGroup.length) continue
    sections.push({ group, labelKey: WIDGET_GROUP_LABEL_KEY[group], matches: inGroup })
  }
  return sections
}

/** The preview mode a card shows: an entry that needs data never renders sample numbers (rule 5). */
export function previewFor(entry: WidgetMetadata): PreviewMode {
  return entry.preview
}

/** The subtitle under a plugin widget's title (rule 6). */
export function subtitleFor(entry: WidgetMetadata): string | null {
  return entry.group === 'plugins' ? (entry.pluginName ?? null) : null
}
