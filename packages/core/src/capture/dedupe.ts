/**
 * Deduplication across surfaces (spec 17.06, CAP-003).
 *
 * The key is the normalized hash and the kind. A duplicate inside ten minutes merges its source and
 * tags into the first item and returns that id; after ten minutes the person is asked. Two items the
 * person edited are never merged, and the merged item records both surfaces.
 */

export const DEDUPE_WINDOW_MS = 10 * 60 * 1000

export interface CaptureRecord {
  id: string
  hash: string
  kind: string
  surfaces: string[]
  tags: string[]
  createdAt: number
  edited: boolean
}

export type DedupeDecision =
  | { kind: 'new' }
  | { kind: 'merge'; intoId: string; surfaces: string[]; tags: string[] }
  | { kind: 'ask'; candidateId: string }

/** New, merged, or a question, decided by the window and by whether either item was edited (rules 2 to 4). */
export function dedupe(
  candidate: { hash: string; kind: string; surface: string; tags: string[]; createdAt: number },
  existing: CaptureRecord[],
): DedupeDecision {
  const match = existing.find(
    (item) => item.hash === candidate.hash && item.kind === candidate.kind,
  )
  if (match === undefined) return { kind: 'new' }
  if (match.edited) return { kind: 'ask', candidateId: match.id }
  const elapsed = Math.abs(candidate.createdAt - match.createdAt)
  if (elapsed <= DEDUPE_WINDOW_MS) {
    return {
      kind: 'merge',
      intoId: match.id,
      surfaces: Array.from(new Set([...match.surfaces, candidate.surface])),
      tags: Array.from(new Set([...match.tags, ...candidate.tags])),
    }
  }
  return { kind: 'ask', candidateId: match.id }
}

/** The merged item lists every surface that produced it (rule 5). */
export function mergedSurfaces(record: CaptureRecord): { surfaces: string[]; count: number } {
  return { surfaces: [...record.surfaces], count: record.surfaces.length }
}
