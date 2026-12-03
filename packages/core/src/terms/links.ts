/** TXM-006: two way links between terms. */
import type { Term } from './types'

export interface LinkResult {
  terms: Term[]
  ok: boolean
  reason?: 'missing' | 'self'
}

export function linkTerms(terms: Term[], aId: string, bId: string): LinkResult {
  if (aId === bId) return { terms, ok: false, reason: 'self' }
  const a = terms.find((t) => t.id === aId)
  const b = terms.find((t) => t.id === bId)
  if (!a || !b) return { terms, ok: false, reason: 'missing' }
  return {
    terms: terms.map((t) => {
      if (t.id === aId) return { ...t, links: [...new Set([...t.links, bId])] }
      if (t.id === bId) return { ...t, links: [...new Set([...t.links, aId])] }
      return t
    }),
    ok: true,
  }
}

export function unlinkTerms(terms: Term[], aId: string, bId: string): Term[] {
  return terms.map((t) => {
    if (t.id === aId) return { ...t, links: t.links.filter((l) => l !== bId) }
    if (t.id === bId) return { ...t, links: t.links.filter((l) => l !== aId) }
    return t
  })
}

/** Links whose target is gone, shown in the broken link style. */
export function brokenLinks(terms: Term[]): { termId: string; missing: string }[] {
  const known = new Set(terms.map((t) => t.id))
  const broken: { termId: string; missing: string }[] = []
  for (const t of terms) {
    for (const link of t.links) {
      if (!known.has(link)) broken.push({ termId: t.id, missing: link })
    }
  }
  return broken
}
