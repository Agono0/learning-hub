/**
 * Fuzzy matching for the command palette and the quick switcher.
 *
 * The scorer is a small, deterministic subsequence matcher in the spirit of
 * fzf / Obsidian's switcher. Every query character must appear in the target
 * in order. The score rewards:
 *   - consecutive runs of matched characters,
 *   - matches at the start of the target or of a word (after a separator or
 *     at a camelCase hump),
 *   - exact and prefix matches over scattered ones,
 * and penalises gaps and long targets. It returns the matched character
 * indices so the UI can highlight them. No I/O, no locale surprises: the
 * comparison folds case with `toLowerCase` and strips Latin diacritics so
 * "cafe" finds "Café".
 */

/** One successful match: higher `score` is better; `indices` are ascending. */
export interface FuzzyMatch {
  score: number
  indices: number[]
}

/** Characters that separate words inside a target. */
const SEPARATORS = new Set([' ', '-', '_', '/', '\\', '.', ':', '>', '(', ')', '[', ']', '#'])

/** Fold case and strip combining marks, keeping string length stable per code unit. */
export function foldCommandText(input: string): string {
  let out = ''
  for (const ch of input) {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    // Keep one output unit per input code point so indices map back to the original.
    out += (base.length > 0 ? base[0]! : ch).toLowerCase()
  }
  return out
}

/** True when index `i` of `target` starts a word (start, after a separator, or a camel hump). */
export function isWordStart(target: string, i: number): boolean {
  if (i === 0) return true
  const prev = target[i - 1]!
  const cur = target[i]!
  if (SEPARATORS.has(prev)) return true
  const prevLower = prev === prev.toLowerCase() && prev !== prev.toUpperCase()
  const curUpper = cur === cur.toUpperCase() && cur !== cur.toLowerCase()
  return prevLower && curUpper
}

const BONUS_CONSECUTIVE = 8
const BONUS_WORD_START = 10
const BONUS_FIRST_CHAR = 6
const PENALTY_GAP = 1
const PENALTY_LEADING = 0.5
const BONUS_EXACT = 100
const BONUS_PREFIX = 40

/**
 * Score `query` against `target`. Returns null when `query` is not a
 * subsequence of `target`. An empty query matches everything with score 0.
 *
 * The match is chosen greedily-then-improved: for each query character we
 * pick the occurrence that maximises the running score using a small DP over
 * (query index, target index), so "nt" prefers the word starts of "New Tab"
 * over the first scattered "n" and "t".
 */
export function fuzzyMatch(query: string, target: string): FuzzyMatch | null {
  const q = foldCommandText(query.trim())
  if (q.length === 0) return { score: 0, indices: [] }
  const t = foldCommandText(target)
  if (q.length > t.length) return null

  // Quick reject: subsequence test.
  let qi = 0
  for (let i = 0; i < t.length && qi < q.length; i++) if (t[i] === q[qi]) qi++
  if (qi < q.length) return null

  const n = q.length
  const m = t.length
  const NEG = Number.NEGATIVE_INFINITY
  // best[i][j]: best score matching q[0..i] with q[i] placed exactly at t[j].
  const best: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(NEG))
  const from: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(-1))

  for (let i = 0; i < n; i++) {
    for (let j = i; j < m; j++) {
      if (t[j] !== q[i]) continue
      let charScore = 1
      if (isWordStart(target, j)) charScore += BONUS_WORD_START
      if (j === 0) charScore += BONUS_FIRST_CHAR
      if (i === 0) {
        best[0]![j] = charScore - j * PENALTY_LEADING
        continue
      }
      let bestPrev = NEG
      let bestK = -1
      for (let k = i - 1; k < j; k++) {
        const prev = best[i - 1]![k]!
        if (prev === NEG) continue
        const gap = j - k - 1
        const s = prev + (gap === 0 ? BONUS_CONSECUTIVE : -gap * PENALTY_GAP)
        if (s > bestPrev) {
          bestPrev = s
          bestK = k
        }
      }
      if (bestK >= 0) {
        best[i]![j] = bestPrev + charScore
        from[i]![j] = bestK
      }
    }
  }

  let endJ = -1
  let endScore = NEG
  for (let j = 0; j < m; j++) {
    const s = best[n - 1]![j]!
    if (s > endScore) {
      endScore = s
      endJ = j
    }
  }
  if (endJ < 0) return null

  const indices = new Array<number>(n)
  let j = endJ
  for (let i = n - 1; i >= 0; i--) {
    indices[i] = j
    j = from[i]![j]!
  }

  let score = endScore - (m - n) * 0.1
  if (t === q) score += BONUS_EXACT
  else if (t.startsWith(q)) score += BONUS_PREFIX
  return { score, indices }
}

/** A piece of a highlighted string. */
export interface HighlightSegment {
  text: string
  match: boolean
}

/** Split `text` into alternating plain / matched segments for rendering. */
export function highlightSegments(text: string, indices: readonly number[]): HighlightSegment[] {
  if (indices.length === 0) return text.length === 0 ? [] : [{ text, match: false }]
  const hit = new Set(indices)
  const out: HighlightSegment[] = []
  let buf = ''
  let mode = hit.has(0)
  for (let i = 0; i < text.length; i++) {
    const m = hit.has(i)
    if (m !== mode && buf.length > 0) {
      out.push({ text: buf, match: mode })
      buf = ''
    }
    mode = m
    buf += text[i]
  }
  if (buf.length > 0) out.push({ text: buf, match: mode })
  return out
}

/** Rank items by their best score across several searchable fields. */
export interface FuzzyRanked<T> {
  item: T
  score: number
  /** Which field matched best (index into the `fields` array). */
  field: number
  indices: number[]
}

/**
 * Rank `items` for `query`. `fields(item)` returns the strings to search, in
 * priority order; a match on an earlier field gets a small bonus so titles
 * beat aliases beat paths. Ties keep the input order (stable).
 */
export function fuzzyRank<T>(
  query: string,
  items: readonly T[],
  fields: (item: T) => readonly string[],
): FuzzyRanked<T>[] {
  const out: FuzzyRanked<T>[] = []
  for (const item of items) {
    const fs = fields(item)
    let bestHit: FuzzyRanked<T> | null = null
    for (let f = 0; f < fs.length; f++) {
      const hit = fuzzyMatch(query, fs[f]!)
      if (!hit) continue
      const score = hit.score - f * 4
      if (!bestHit || score > bestHit.score)
        bestHit = { item, score, field: f, indices: hit.indices }
    }
    if (bestHit) out.push(bestHit)
  }
  return out
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.score - a.r.score || a.i - b.i)
    .map((x) => x.r)
}
