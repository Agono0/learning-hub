/**
 * Stored dual coding sketches (spec 45, SPR-504).
 */
import { desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { dualCodingSketches, type DualCodingSketchRow } from '../schema'

export interface DualCodingSketchInput {
  cardId?: number | null
  concept: string
  /** The drawn elements, stored as given. The canvas owns their shape. */
  elements: unknown[]
}

/** Stores one sketch. */
export function saveDualCodingSketch(
  input: DualCodingSketchInput,
  database?: LearningHubDB,
): DualCodingSketchRow {
  const db = database ?? getDb()
  const [row] = db
    .insert(dualCodingSketches)
    .values({
      cardId: input.cardId ?? null,
      concept: input.concept,
      elements: input.elements,
    })
    .returning()
    .all()
  return row!
}

/** The newest sketch saved with a card, or null. */
export function getDualCodingSketchForCard(
  cardId: number,
  database?: LearningHubDB,
): DualCodingSketchRow | null {
  const db = database ?? getDb()
  return (
    db
      .select()
      .from(dualCodingSketches)
      .where(eq(dualCodingSketches.cardId, cardId))
      .orderBy(desc(dualCodingSketches.id))
      .limit(1)
      .get() ?? null
  )
}
