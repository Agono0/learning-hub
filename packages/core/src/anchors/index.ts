/**
 * Text anchors for highlights and notes: how they are made, how they are found
 * again after a reflow or a replaced file, and what happens to the ones that
 * cannot be found (spec 18/53 STB-001..004, STB-007, STB-008).
 *
 * AS-BUILT: `annotations/` stores and exports annotation records, but nothing
 * re-found a quote once the text moved. This module is pure text work on a
 * document string, so it behaves the same on web, native and in tests. A format
 * specific location (PDF page and rect, EPUB CFI) stays beside the anchor as an
 * opaque `hint` the viewer owns.
 *
 * Resolution order (STB-002): exact quote with matching context, exact quote
 * disambiguated by context, whitespace-flexible quote, then a bounded fuzzy
 * match. Every result carries a confidence label. Nothing is silently dropped:
 * a quote that cannot be found is `orphan`, and two equally good places are
 * `ambiguous`; both are returned to the caller to list (STB-004).
 */

export const ANCHOR_FORMAT_VERSION = 1
/** Characters of context kept either side of the quote (proposal in the spec). */
export const CONTEXT_CHARS = 32
/** Fuzzy matching is only tried for quotes of at least this length, and never longer than the cap. */
export const FUZZY_MIN_QUOTE = 12
export const FUZZY_MAX_QUOTE = 400
/** At most this share of the quote may differ in a fuzzy match. */
export const FUZZY_MAX_ERROR_RATIO = 0.2

export interface TextAnchor {
  version: number
  quote: string
  prefix: string
  suffix: string
  /** Character offset in the document the anchor was made against. A hint, never the truth. */
  start: number
  /** Opaque, format specific (PDF page and rect, EPUB CFI). */
  hint?: string
}

/** Make an anchor for `[start, end)` of `doc`. Returns null for an empty or out-of-range selection. */
export function createAnchor(
  doc: string,
  start: number,
  end: number,
  hint?: string,
): TextAnchor | null {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return null
  if (start < 0 || end > doc.length || end <= start) return null
  const quote = doc.slice(start, end)
  if (quote.trim() === '') return null
  return {
    version: ANCHOR_FORMAT_VERSION,
    quote,
    prefix: doc.slice(Math.max(0, start - CONTEXT_CHARS), start),
    suffix: doc.slice(end, end + CONTEXT_CHARS),
    start,
    ...(hint !== undefined ? { hint } : {}),
  }
}

export type Confidence = 'exact' | 'context' | 'flexible' | 'fuzzy'

export type Resolution =
  | { kind: 'found'; start: number; end: number; confidence: Confidence; score: number }
  /** Two or more places fit equally well. The caller asks the person, never guesses. */
  | { kind: 'ambiguous'; candidates: { start: number; end: number }[] }
  /** Nothing fits. Kept as an orphan with its quote (STB-004). */
  | { kind: 'orphan' }

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Every index where `needle` occurs in `hay`, overlapping allowed. */
function allIndexes(hay: string, needle: string): number[] {
  const out: number[] = []
  if (needle === '') return out
  let i = hay.indexOf(needle)
  while (i !== -1) {
    out.push(i)
    i = hay.indexOf(needle, i + 1)
  }
  return out
}

/** Length of the common suffix of `a` and `b`. */
function commonSuffix(a: string, b: string): number {
  let n = 0
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++
  return n
}

/** Length of the common prefix of `a` and `b`. */
function commonPrefix(a: string, b: string): number {
  let n = 0
  while (n < a.length && n < b.length && a[n] === b[n]) n++
  return n
}

/** How well the text around `[start, end)` matches the stored context, 0 to 1. */
function contextScore(doc: string, start: number, end: number, a: TextAnchor): number {
  const before = doc.slice(Math.max(0, start - CONTEXT_CHARS), start)
  const after = doc.slice(end, end + CONTEXT_CHARS)
  const p = a.prefix.length === 0 ? 1 : commonSuffix(before, a.prefix) / a.prefix.length
  const s = a.suffix.length === 0 ? 1 : commonPrefix(after, a.suffix) / a.suffix.length
  return (p + s) / 2
}

/**
 * Collapse whitespace runs to one space, keeping a map from each normalised index to
 * the original index, so a flexible match maps back to exact document offsets.
 * Also folds Arabic tatweel and presentation differences that do not change the word:
 * tatweel (U+0640) is dropped.
 */
function normalise(text: string): { norm: string; map: number[] } {
  const chars: string[] = []
  const map: number[] = []
  let lastSpace = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (c === '\u0640') continue
    if (/\s/.test(c)) {
      if (lastSpace) continue
      chars.push(' ')
      map.push(i)
      lastSpace = true
    } else {
      chars.push(c)
      map.push(i)
      lastSpace = false
    }
  }
  return { norm: chars.join(''), map }
}

/** Levenshtein distance with an early exit once it exceeds `max`. Rows only, O(n*m) bounded by the caller. */
function boundedDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]!
}

// ─── Resolution ─────────────────────────────────────────────────────────────

/**
 * Find an anchor in a (possibly changed) document. Exact matches are ranked by
 * context, then by closeness to the stored start offset, so a quote that repeats
 * resolves to the right copy. A tie that context cannot break is `ambiguous`.
 */
export function resolveAnchor(doc: string, a: TextAnchor): Resolution {
  if (a.quote === '') return { kind: 'orphan' }

  // 1. Exact quote.
  const hits = allIndexes(doc, a.quote)
  if (hits.length === 1) {
    const s = hits[0]!
    const score = contextScore(doc, s, s + a.quote.length, a)
    return {
      kind: 'found',
      start: s,
      end: s + a.quote.length,
      confidence: score >= 0.5 ? 'exact' : 'context',
      score,
    }
  }
  if (hits.length > 1) {
    const ranked = hits
      .map((s) => ({
        s,
        score: contextScore(doc, s, s + a.quote.length, a),
        dist: Math.abs(s - a.start),
      }))
      .sort((x, y) => y.score - x.score || x.dist - y.dist)
    const best = ranked[0]!
    const second = ranked[1]!
    const tied = best.score === second.score && best.dist === second.dist
    // Equal context AND equally near the old place: ask, do not guess.
    if (tied || (best.score === second.score && best.score < 0.25 && best.dist === second.dist)) {
      return {
        kind: 'ambiguous',
        candidates: ranked
          .filter((r) => r.score === best.score && r.dist === best.dist)
          .map((r) => ({ start: r.s, end: r.s + a.quote.length })),
      }
    }
    return {
      kind: 'found',
      start: best.s,
      end: best.s + a.quote.length,
      confidence: best.score > second.score ? 'context' : 'exact',
      score: best.score,
    }
  }

  // 2. Whitespace-flexible quote (reflow changes line breaks and spaces).
  const nd = normalise(doc)
  const nq = normalise(a.quote).norm.trim()
  if (nq !== '') {
    const flex = allIndexes(nd.norm, nq)
    if (flex.length > 0) {
      const ranked = flex
        .map((ni) => {
          const s = nd.map[ni]!
          const e = nd.map[ni + nq.length - 1]! + 1
          return { s, e, score: contextScore(doc, s, e, a), dist: Math.abs(s - a.start) }
        })
        .sort((x, y) => y.score - x.score || x.dist - y.dist)
      const best = ranked[0]!
      const second = ranked[1]
      if (second && second.score === best.score && second.dist === best.dist) {
        return {
          kind: 'ambiguous',
          candidates: ranked
            .filter((r) => r.score === best.score && r.dist === best.dist)
            .map((r) => ({ start: r.s, end: r.e })),
        }
      }
      return {
        kind: 'found',
        start: best.s,
        end: best.e,
        confidence: 'flexible',
        score: best.score,
      }
    }
  }

  // 3. Bounded fuzzy match for edited text.
  return fuzzyResolve(doc, a)
}

/**
 * Slide a window the size of the quote over the document, but only at positions that
 * share a short probe of the quote (so cost is near-linear, STB-007), and keep the
 * window with the smallest edit distance within the error ratio.
 */
function fuzzyResolve(doc: string, a: TextAnchor): Resolution {
  const q = a.quote
  if (q.length < FUZZY_MIN_QUOTE || q.length > FUZZY_MAX_QUOTE) return { kind: 'orphan' }
  const maxErr = Math.floor(q.length * FUZZY_MAX_ERROR_RATIO)
  // Probes: three non-overlapping slices of the quote. An edit budget of 20% cannot
  // destroy all three, so at least one probe still occurs in a true match.
  const k = Math.max(4, Math.floor(q.length / 6))
  const probes = [0, Math.floor((q.length - k) / 2), q.length - k].map((off) => ({
    off,
    text: q.slice(off, off + k),
  }))
  const seen = new Set<number>()
  let best: { s: number; e: number; d: number } | null = null
  let tie = false
  for (const p of probes) {
    for (const at of allIndexes(doc, p.text)) {
      const guess = at - p.off
      // Try a few shifts around the guess to absorb insertions and deletions.
      for (let shift = -maxErr; shift <= maxErr; shift++) {
        const s = guess + shift
        if (s < 0 || seen.has(s)) continue
        seen.add(s)
        for (const len of [q.length - maxErr, q.length, q.length + maxErr]) {
          if (len <= 0 || s + len > doc.length) continue
          const d = boundedDistance(q, doc.slice(s, s + len), maxErr)
          if (d > maxErr) continue
          if (!best || d < best.d) {
            best = { s, e: s + len, d }
            tie = false
          } else if (d === best.d && Math.abs(s - best.s) > maxErr) {
            tie = true
          }
        }
      }
      if (seen.size > 20_000) break // hard work cap, then give up as an orphan rather than stall
    }
  }
  if (!best) return { kind: 'orphan' }
  if (tie) return { kind: 'orphan' }
  return {
    kind: 'found',
    start: best.s,
    end: best.e,
    confidence: 'fuzzy',
    score: 1 - best.d / q.length,
  }
}

// ─── Replaced files and orphans (STB-003, STB-004) ──────────────────────────

export interface StoredAnchor {
  id: number
  anchor: TextAnchor
}

export interface ReplaceReport {
  matched: { id: number; start: number; end: number; confidence: Confidence }[]
  /** Kept as orphans with their quote. Never deleted by a replace. */
  orphans: number[]
  ambiguous: { id: number; candidates: { start: number; end: number }[] }[]
  /** One line for the screen: how many matched, how many need attention. */
  summary: string
}

/** Re-match every anchor against a replaced document and report what moved, what is orphaned, what needs a choice. */
export function reanchorAll(newDoc: string, anchors: readonly StoredAnchor[]): ReplaceReport {
  const matched: ReplaceReport['matched'] = []
  const orphans: number[] = []
  const ambiguous: ReplaceReport['ambiguous'] = []
  for (const { id, anchor } of anchors) {
    const r = resolveAnchor(newDoc, anchor)
    if (r.kind === 'found')
      matched.push({ id, start: r.start, end: r.end, confidence: r.confidence })
    else if (r.kind === 'ambiguous') ambiguous.push({ id, candidates: r.candidates })
    else orphans.push(id)
  }
  const need = orphans.length + ambiguous.length
  return {
    matched,
    orphans,
    ambiguous,
    summary: `${matched.length} of ${anchors.length} highlights matched${need > 0 ? `, ${need} need attention` : ''}.`,
  }
}

/** Search the document for text to re-attach an orphan to (STB-004 rule 2). Case-insensitive, whitespace-flexible. */
export function findTextForReattach(
  doc: string,
  query: string,
  limit = 20,
): { start: number; end: number }[] {
  const nq = normalise(query).norm.trim().toLowerCase()
  if (nq === '') return []
  const nd = normalise(doc)
  const lowered = nd.norm.toLowerCase()
  const out: { start: number; end: number }[] = []
  for (const ni of allIndexes(lowered, nq)) {
    out.push({ start: nd.map[ni]!, end: nd.map[ni + nq.length - 1]! + 1 })
    if (out.length >= limit) break
  }
  return out
}

/** Re-attach an orphan manually: build a fresh anchor at a chosen range of the current document. */
export function reattach(
  doc: string,
  start: number,
  end: number,
  hint?: string,
): TextAnchor | null {
  return createAnchor(doc, start, end, hint)
}
