/**
 * Burst detection for the owner's purge tool (FRS-005 rules 3 and 8).
 *
 * A burst is a group of responses with an identical body submitted inside a
 * time window. Clearing it archives (never deletes) the matching responses
 * after a preview of the count, so a real response is never lost.
 */

export interface BurstCandidate {
  id: string
  values: Record<string, unknown>
  createdAt: string
}

/** Stable text for a response body: key order never changes the result. */
export function bodyKey(values: Record<string, unknown>): string {
  const keys = Object.keys(values).sort()
  return JSON.stringify(keys.map((k) => [k, values[k]]))
}

/**
 * The ids a purge would archive: responses in [since, until] whose body
 * equals the sample's. The sample itself is included (it is part of the
 * burst). Returns an empty list when the sample is not found.
 */
export function selectBurst(
  rows: BurstCandidate[],
  sampleId: string,
  window: { since: string; until: string },
): string[] {
  const sample = rows.find((r) => r.id === sampleId)
  if (!sample) return []
  const key = bodyKey(sample.values)
  return rows
    .filter(
      (r) =>
        r.createdAt >= window.since && r.createdAt <= window.until && bodyKey(r.values) === key,
    )
    .map((r) => r.id)
}

/** Groups of identical bodies with at least `minSize` responses, largest
 * first, so the owner panel can suggest which burst to preview. */
export function suggestBursts(
  rows: BurstCandidate[],
  minSize = 3,
): { sampleId: string; count: number }[] {
  const groups = new Map<string, { sampleId: string; count: number }>()
  for (const r of rows) {
    const k = bodyKey(r.values)
    const g = groups.get(k)
    if (g) g.count += 1
    else groups.set(k, { sampleId: r.id, count: 1 })
  }
  return [...groups.values()].filter((g) => g.count >= minSize).sort((x, y) => y.count - x.count)
}
