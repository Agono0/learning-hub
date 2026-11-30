/**
 * Saved dashboard order helpers (spec 06/407). The stored value is untrusted
 * localStorage text: it may be corrupt, hold non-string entries or repeat ids.
 */
export const DASHBOARD_ORDER_KEY = 'lh-dashboard-order'

/** Parse the stored order. Returns null when nothing usable is saved. */
export function parseSavedOrder(raw: string | null): string[] | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const seen = new Set<string>()
    for (const v of parsed) if (typeof v === 'string' && v) seen.add(v)
    return seen.size > 0 ? [...seen] : null
  } catch {
    return null
  }
}

/** Saved ids first (known only, once each), then any widget not yet in the saved list. */
export function mergeWidgetOrder<T extends { id: string }>(saved: string[], all: T[]): T[] {
  const byId = new Map(all.map((w) => [w.id, w]))
  const out: T[] = []
  for (const id of saved) {
    const w = byId.get(id)
    if (w) {
      out.push(w)
      byId.delete(id)
    }
  }
  for (const w of byId.values()) out.push(w)
  return out
}
