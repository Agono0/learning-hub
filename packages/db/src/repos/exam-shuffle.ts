/**
 * The install's own key for shuffling exam and lesson questions.
 *
 * Questions whose answer is a position or a pairing (ordering, parsons, matching, categorize) reach
 * the browser shuffled. The shuffle has to be the same on every request, or a refetch would move
 * the items under an answer the learner already placed, and it has to be impossible to rebuild from
 * anything the browser holds, or the shuffle would be a puzzle rather than a lock. A keyed
 * generator gives both. One random 32 byte value per install, created on first use, never synced.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { installSecrets } from '../schema'

export function examShuffleKey(db: LearningHubDB = getDb()): string {
  const name = 'exam-shuffle-key'
  const found = db.select().from(installSecrets).where(eq(installSecrets.name, name)).get()
  if (found) return found.value
  const fresh = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  db.insert(installSecrets)
    .values({ name, value: fresh, createdAt: Date.now() })
    .onConflictDoNothing()
    .run()
  return db.select().from(installSecrets).where(eq(installSecrets.name, name)).get()?.value ?? fresh
}
