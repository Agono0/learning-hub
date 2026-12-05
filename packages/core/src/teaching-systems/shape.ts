/**
 * Shape one session from a resolved teaching config.
 *
 * The queue itself (`buildSession`) decides *which* cards are eligible and their priority — and it
 * already round-robins across decks, which is why the app's own order counts as interleaved
 * practice. This module decides what the learner actually gets on top of that: whether the queue's
 * interleaving is undone into blocks, how many never-seen cards enter, and which of the caller's
 * interleavers (lesson round-robin for a course, semantic shuffle for a deck) run.
 *
 * It is deliberately separate from `buildSession` so a course's teaching system changes a session
 * without touching the scheduler, and so two configs can be compared over the same candidate rows
 * in a test — the proof row asks for exactly that.
 *
 * Pure: rows in, rows out, no clock, no database. Interleavers are injected because the deck
 * interleaver needs embeddings and the lesson interleaver needs card source keys; the caller owns
 * fetching those. Accuracy is passed in for the same reason: this module never measures anything.
 */
import type { SessionRow } from '../review'
import { teachingConfigValues, type TeachingResolution } from './resolve'
import type { SessionShape, TeachingMaterial, TeachingOrderMode } from './types'

export interface TeachingInterleavers<R> {
  /** Interleave across lessons (course sessions): the card's lesson, else one group. */
  lessons?: (rows: R[]) => R[]
  /** Interleave across decks by semantic distance when embeddings exist, else by deck id. */
  decks?: (rows: R[]) => R[]
  /** The lesson a course card belongs to, for blocked grouping. Absent = group by deck. */
  lessonKey?: (row: R) => string
}

export interface ShapeTeachingSessionInput<R extends SessionRow> {
  /** Candidate rows, in the priority order `buildSession` produced. */
  rows: R[]
  resolution: TeachingResolution
  /** True when the session covers a whole course rather than one deck. */
  courseSession?: boolean
  /**
   * The caller's own interleavers. Generic over the row type, so a route that carries full card
   * rows (a lesson key, a format) can shape them without casting them down to the queue's shape.
   */
  interleavers?: TeachingInterleavers<R>
  /** What the cards are made of — what `order: 'auto'` follows. */
  material?: TeachingMaterial | null
  /** The learner's recent accuracy (0..1), when the caller knows it. */
  recentAccuracy?: number | null
}

export interface ShapedSession<R extends SessionRow> {
  rows: R[]
  shape: SessionShape
}

/**
 * Apply the config to the session.
 *
 *  - `blocked`     the queue's interleaving is undone: cards are grouped into deck blocks (lesson
 *                  blocks for a course when the caller can key them), each block keeping the
 *                  queue's own priority order. This is the real difference from the default.
 *  - `interleaved` the caller's interleaver runs — lesson round-robin for a course, semantic
 *                  shuffle for a deck — which is the app's existing behaviour.
 *  - `auto`        resolved by material first: word-like material blocks (the evidence reverses
 *                  there), everything else interleaves.
 *
 * The never-seen dose is then applied in priority order, and the cards it holds back stay due and
 * unchanged — the same rule the deck review cap uses.
 */
export function shapeTeachingSession<R extends SessionRow>({
  rows,
  resolution,
  courseSession = false,
  interleavers = {},
  material = null,
  recentAccuracy = null,
}: ShapeTeachingSessionInput<R>): ShapedSession<R> {
  const config = teachingConfigValues(resolution)
  const order = resolveOrder(config.order, material)
  let ordered = [...rows]

  if (order === 'blocked') {
    const key = courseSession && interleavers.lessonKey ? interleavers.lessonKey : null
    ordered = groupIntoBlocks(ordered, key ?? ((row) => String(row.deckId)))
  } else {
    const interleaver = courseSession ? interleavers.lessons : interleavers.decks
    if (interleaver) ordered = interleaver(ordered)
  }

  // A session states its size. The queue is asked for the same number, so this only trims a caller
  // that handed over more; it is what makes "20 cards" true rather than a hope.
  const sessionLimit = config.sessionLimit
  ordered = ordered.slice(0, sessionLimit)

  // The dose is measured against the session: a course with no explicit new-card cap lets the whole
  // session be new, and a learner below target gets fewer than that.
  const base = config.newItemsPerSession ?? sessionLimit
  const dose = newItemDose({
    policy: config.newItemPolicy,
    base,
    target: config.targetAccuracy,
    accuracy: recentAccuracy,
  })

  let newHeldBack = 0
  if (Number.isFinite(dose)) {
    let seenNew = 0
    ordered = ordered.filter((row) => {
      if (row.state !== 0) return true
      seenNew += 1
      if (seenNew <= dose) return true
      newHeldBack += 1
      return false
    })
  }

  const newCards = ordered.filter((row) => row.state === 0).length
  return {
    rows: ordered,
    shape: {
      served: ordered.length,
      newCards,
      reviewCards: ordered.length - newCards,
      order,
      orderMode: config.order,
      sessionLimit,
      material,
      newItemDose: Number.isFinite(dose) ? dose : -1,
      newHeldBack,
      recentAccuracy,
      recognitionAllowed: config.recognitionAllowed,
    },
  }
}

/**
 * The order actually applied. `auto` follows the material because the evidence does: interleaving
 * is ahead overall and for mathematics, and blocking wins for word lists (Brunmair & Richter 2019).
 * Unknown material interleaves, because the overall effect favours it.
 */
export function resolveOrder(
  mode: TeachingOrderMode,
  material: TeachingMaterial | null,
): Exclude<TeachingOrderMode, 'auto'> {
  if (mode !== 'auto') return mode
  return material === 'words' ? 'blocked' : 'interleaved'
}

/**
 * How many never-seen cards a session may serve.
 *
 * `fixed` is the cap itself. `target-accuracy` scales it by how far recent accuracy sits from the
 * target, never below a quarter of the cap: a learner well under target meets fewer new cards and
 * more reviews in the same session. With no measurement yet the full cap is used — the app does not
 * guess a learner's ability from nothing.
 *
 * The formula is deliberately simple and stated here, because it is a heuristic and the UI has to
 * be able to explain it: Wilson et al. (2019) is a simulation result, not a classroom one.
 */
export function newItemDose(input: {
  policy: 'fixed' | 'target-accuracy'
  base: number
  target: number
  accuracy: number | null
}): number {
  const { policy, base, target, accuracy } = input
  if (policy === 'fixed') return base
  if (accuracy === null || !Number.isFinite(accuracy)) return base
  const ratio = Math.min(1, Math.max(0.25, accuracy / Math.max(0.01, target)))
  return Math.max(0, Math.round(base * ratio))
}

/**
 * Stable grouping by key: the first card of a group brings the whole group with it, in the order
 * the queue had them. A `Map` is insertion-ordered, which is what makes this stable without a sort.
 */
function groupIntoBlocks<R extends SessionRow>(rows: R[], keyOf: (row: R) => string): R[] {
  const blocks = new Map<string, R[]>()
  for (const row of rows) {
    const key = keyOf(row)
    const block = blocks.get(key)
    if (block) block.push(row)
    else blocks.set(key, [row])
  }
  return [...blocks.values()].flat()
}
