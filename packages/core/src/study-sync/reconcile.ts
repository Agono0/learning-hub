/**
 * Three-way reconcile for a study surface that lives on the server and is cached on each device.
 *
 * A device holds three things: `base` (the last state the server confirmed to it), `local` (what the
 * learner has now) and, after a refused or late write, `server` (what the server holds now). The
 * decision is made per field, never for the whole document:
 *
 *   - both sides agree: keep it;
 *   - only the server moved off `base`: adopt the server's value (another device changed it);
 *   - only this device moved off `base`: keep the local value (an edit the server has not seen);
 *   - both moved: a real conflict. A field may name a resolver; with none, this device's value wins,
 *     because it is the one the learner has in front of them and the only side that can still be
 *     told apart from a stale cache.
 *
 * A list whose entries carry an id (`done`, `summaries`, `highlights`, `goals`, excerpt rows) is
 * reconciled entry by entry, so a part marked done on a phone and a summary typed on a laptop both
 * survive instead of one device's whole list replacing the other's. A deletion counts as a change:
 * an entry the server dropped and this device did not touch stays dropped.
 *
 * Pure: no I/O, no clock. The caller says what happened through the returned report, so the screen
 * can tell the learner that another device's changes were folded in rather than doing it silently.
 */

/** Stable structural equality for JSON values (key order does not matter). */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => sameJson(item, b[i]))
  }
  const ao = a as Record<string, unknown>
  const bo = b as Record<string, unknown>
  const keys = new Set([...Object.keys(ao), ...Object.keys(bo)])
  for (const key of keys) {
    // An absent key and an undefined value are the same thing once JSON has been through the wire.
    if (!sameJson(ao[key] ?? null, bo[key] ?? null)) return false
  }
  return true
}

/** How one field is reconciled. */
export type FieldRule<V> =
  | { kind: 'value'; resolve?: (local: V, server: V, base: V | undefined) => V }
  | {
      kind: 'list'
      /** The entry's identity inside the list. */
      idOf: (entry: V extends readonly (infer E)[] ? E : never) => string | number
      /** Two entries changed on both sides; default is the local one. */
      resolve?: (
        local: V extends readonly (infer E)[] ? E : never,
        server: V extends readonly (infer E)[] ? E : never,
      ) => V extends readonly (infer E)[] ? E : never
    }

export type ReconcileRules<T> = { [K in keyof T]: FieldRule<T[K]> }

export interface ReconcileReport {
  /** Fields where the server's value replaced this device's old one. */
  adopted: string[]
  /** Fields where this device's unsynced value stood. */
  keptLocal: string[]
  /** Fields (or `field:id` entries) both sides had changed. */
  conflicted: string[]
}

export interface ReconcileResult<T> {
  merged: T
  report: ReconcileReport
  /** True when the merged document differs from what the server holds, so a write is owed. */
  needsWrite: boolean
  /** True when the merged document differs from what this device had, so the screen must update. */
  changedLocal: boolean
}

type Loose = Record<string, unknown>

function pick3<V>(
  local: V,
  server: V,
  base: V | undefined,
  hasBase: boolean,
): 'same' | 'server' | 'local' | 'conflict' {
  if (sameJson(local, server)) return 'same'
  if (hasBase && sameJson(local, base)) return 'server'
  if (hasBase && sameJson(server, base)) return 'local'
  return 'conflict'
}

/**
 * Reconcile `local` against `server` using `base` as the common ancestor. `base` is null only when
 * this device has never synced; callers pass the surface's empty state then, so "the learner has
 * typed nothing yet" reads as unchanged rather than as a conflict.
 */
export function reconcile<T extends object>(
  base: T | null,
  local: T,
  server: T,
  rules: ReconcileRules<T>,
): ReconcileResult<T> {
  const report: ReconcileReport = { adopted: [], keptLocal: [], conflicted: [] }
  const out: Loose = {}
  const hasBase = base !== null
  const l = local as Loose
  const s = server as Loose
  const b = (base ?? {}) as Loose
  for (const field of Object.keys(rules) as (keyof T & string)[]) {
    const rule = rules[field] as FieldRule<unknown>
    if (rule.kind === 'value') {
      const verdict = pick3(l[field], s[field], b[field], hasBase)
      if (verdict === 'same' || verdict === 'local') {
        out[field] = l[field]
        if (verdict === 'local') report.keptLocal.push(field)
      } else if (verdict === 'server') {
        out[field] = s[field]
        report.adopted.push(field)
      } else {
        report.conflicted.push(field)
        out[field] = rule.resolve ? rule.resolve(l[field], s[field], b[field]) : l[field]
      }
      continue
    }
    const idOf = rule.idOf as (e: unknown) => string | number
    const index = (list: unknown): Map<string | number, unknown> =>
      new Map(((list as unknown[] | undefined) ?? []).map((e) => [idOf(e), e]))
    const lm = index(l[field])
    const sm = index(s[field])
    const bm = index(b[field])
    const order: (string | number)[] = []
    for (const id of sm.keys()) order.push(id)
    for (const id of lm.keys()) if (!sm.has(id)) order.push(id)
    const merged: unknown[] = []
    let adopted = false
    let kept = false
    for (const id of order) {
      const le = lm.get(id)
      const se = sm.get(id)
      const be = bm.get(id)
      const verdict = pick3(le, se, be, hasBase)
      let pickedEntry: unknown
      if (verdict === 'same' || verdict === 'local') {
        pickedEntry = le
        if (verdict === 'local') kept = true
      } else if (verdict === 'server') {
        pickedEntry = se
        adopted = true
      } else {
        report.conflicted.push(`${field}:${id}`)
        // A deletion on one side against an edit on the other keeps the edit: losing typed words
        // is worse than keeping a row someone meant to drop.
        if (le === undefined) pickedEntry = se
        else if (se === undefined) pickedEntry = le
        else pickedEntry = rule.resolve ? rule.resolve(le as never, se as never) : le
      }
      if (pickedEntry !== undefined) merged.push(pickedEntry)
    }
    // Keep the learner's own order for entries both sides have: their list is the one on screen.
    const localOrder = [...lm.keys()]
    merged.sort((x, y) => {
      const ix = localOrder.indexOf(idOf(x))
      const iy = localOrder.indexOf(idOf(y))
      if (ix < 0 && iy < 0) return 0
      if (ix < 0) return 1
      if (iy < 0) return -1
      return ix - iy
    })
    out[field] = merged
    if (adopted) report.adopted.push(field)
    if (kept) report.keptLocal.push(field)
  }
  const merged = out as T
  return {
    merged,
    report,
    needsWrite: !sameJson(merged, server),
    changedLocal: !sameJson(merged, local),
  }
}
