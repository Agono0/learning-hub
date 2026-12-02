/**
 * TXM-004: a course glossary merges terms from many documents. Terms that fold
 * to the same key merge into one entry, every source document is kept, and two
 * different definitions are listed as a conflict rather than one silently
 * winning.
 */
import { termKey, type Term } from './types'

export interface GlossaryDefinition {
  definition: string
  termIds: string[]
  documentIds: string[]
}

export interface GlossaryEntry {
  key: string
  term: string
  definitions: GlossaryDefinition[]
  conflict: boolean
  sources: string[]
}

export interface CourseGlossary {
  entries: GlossaryEntry[]
  conflicts: GlossaryEntry[]
}

export function mergeCourseGlossary(terms: Term[]): CourseGlossary {
  const groups = new Map<string, Term[]>()
  for (const t of terms) {
    const key = termKey(t.term)
    if (!key) continue
    const group = groups.get(key)
    if (group) group.push(t)
    else groups.set(key, [t])
  }

  const entries: GlossaryEntry[] = []
  for (const [key, group] of groups) {
    const definitions: GlossaryDefinition[] = []
    for (const t of group) {
      const found = definitions.find((d) => d.definition === t.definition)
      if (found) {
        found.termIds.push(t.id)
        if (t.documentId && !found.documentIds.includes(t.documentId))
          found.documentIds.push(t.documentId)
      } else {
        definitions.push({
          definition: t.definition,
          termIds: [t.id],
          documentIds: t.documentId ? [t.documentId] : [],
        })
      }
    }
    const sources = [
      ...new Set(group.map((t) => t.documentId).filter((d): d is string => Boolean(d))),
    ]
    entries.push({
      key,
      term: group[0]!.term,
      definitions,
      // An empty definition beside a real one is not a conflict, it is a gap.
      conflict: definitions.filter((d) => d.definition !== '').length > 1,
      sources,
    })
  }

  entries.sort((a, b) => a.key.localeCompare(b.key))
  return { entries, conflicts: entries.filter((e) => e.conflict) }
}
