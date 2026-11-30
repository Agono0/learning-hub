/**
 * Exam simulator assembly (spec 24/02 ARE-010 question mix, ARE-012 seed).
 * Pure: the same seed, mix, pins and card pool give the same paper.
 */

export interface PoolCard {
  id: number
  type: string
}

export interface MixEntry {
  type: string
  /** Relative weight; zero excludes the type even when cards of it exist. */
  weight: number
}

export interface SectionSpec {
  /** Questions wanted in the section. */
  count: number
  mix: readonly MixEntry[]
  /** Pinned cards come first and count toward their type's share. */
  pinnedCardIds?: readonly number[]
}

export interface AssemblyResult {
  seed: number
  cardIds: number[]
  perType: Record<string, number>
  /** Cards short per type versus its first share (reported, never silent). */
  deficits: Record<string, number>
  /** Questions that could not be filled from any allowed type. */
  unfilled: number
}

/** Small seeded generator (mulberry32): returns floats in [0, 1). */
export function examSeededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher-Yates with the seeded generator; returns a new array. */
function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Split `total` across weights by largest remainder (ties go to the earlier entry). */
function apportion(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0)
  if (sum <= 0 || total <= 0) return weights.map(() => 0)
  const raw = weights.map((w) => (w / sum) * total)
  const base = raw.map(Math.floor)
  let left = total - base.reduce((a, b) => a + b, 0)
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (const { i } of order) {
    if (left <= 0) break
    base[i] = (base[i] ?? 0) + 1
    left--
  }
  return base
}

export function assembleSection(
  pool: readonly PoolCard[],
  spec: SectionSpec,
  seed: number,
): AssemblyResult {
  const rand = examSeededRandom(seed)
  const allowed = spec.mix.filter((m) => m.weight > 0 && Number.isFinite(m.weight))
  const allowedTypes = new Set(allowed.map((m) => m.type))
  const byId = new Map(pool.map((c) => [c.id, c]))
  const chosen: PoolCard[] = []
  const used = new Set<number>()

  // Pinned cards first, once each, only when they exist and their type is allowed.
  for (const id of spec.pinnedCardIds ?? []) {
    const card = byId.get(id)
    if (!card || used.has(id) || !allowedTypes.has(card.type)) continue
    if (chosen.length >= spec.count) break
    chosen.push(card)
    used.add(id)
  }

  const remaining = Math.max(0, spec.count - chosen.length)
  const pinnedPerType = (t: string) => chosen.filter((c) => c.type === t).length
  // Shares are computed on the full count; pins already cover part of a share.
  const shares = apportion(
    spec.count,
    allowed.map((m) => m.weight),
  )
  const available = new Map<string, PoolCard[]>()
  for (const m of allowed) {
    const cards = pool.filter((c) => c.type === m.type && !used.has(c.id))
    available.set(m.type, shuffled(cards, rand))
  }

  const want = allowed.map((m, i) => Math.max(0, (shares[i] ?? 0) - pinnedPerType(m.type)))
  const deficits: Record<string, number> = {}
  const take = new Map<string, number>()
  let shortfall = 0
  allowed.forEach((m, i) => {
    const have = available.get(m.type)?.length ?? 0
    const n = Math.min(want[i] ?? 0, have)
    take.set(m.type, n)
    if ((want[i] ?? 0) > have) {
      deficits[m.type] = (want[i] ?? 0) - have
      shortfall += (want[i] ?? 0) - have
    }
  })
  // Hand the shortfall to types that still have cards, in proportion to their weights.
  let budget = Math.min(
    shortfall,
    Math.max(0, remaining - [...take.values()].reduce((a, b) => a + b, 0)),
  )
  while (budget > 0) {
    const open = allowed.filter(
      (m) => (available.get(m.type)?.length ?? 0) > (take.get(m.type) ?? 0),
    )
    if (open.length === 0) break
    const split = apportion(
      budget,
      open.map((m) => m.weight),
    )
    let given = 0
    open.forEach((m, i) => {
      const room = (available.get(m.type)?.length ?? 0) - (take.get(m.type) ?? 0)
      const add = Math.min(room, split[i] ?? 0)
      take.set(m.type, (take.get(m.type) ?? 0) + add)
      given += add
    })
    if (given === 0) break
    budget -= given
  }
  for (const m of allowed) {
    chosen.push(...(available.get(m.type) ?? []).slice(0, take.get(m.type) ?? 0))
  }
  const perType: Record<string, number> = {}
  for (const c of chosen) perType[c.type] = (perType[c.type] ?? 0) + 1
  return {
    seed,
    cardIds: chosen.map((c) => c.id),
    perType,
    deficits,
    unfilled: Math.max(0, spec.count - chosen.length),
  }
}
