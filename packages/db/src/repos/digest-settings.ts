/**
 * Digest settings (spec 09 COL-039 rule 1): how often a person's digest runs, the local hour a
 * daily one lands, whether email is on, and the quiet window it must not land in. The rules that
 * decide what a digest carries live in `@learning-hub/core/notification-center/digest`.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { digestSettings } from '../schema'

export type DigestFrequencyRow = 'hourly' | 'daily'

export interface DigestSettings {
  userId: string
  frequency: DigestFrequencyRow | null
  localHour: number
  emailEnabled: boolean
  /** Minutes from midnight; null when the person has no quiet window set. */
  quietStart: number | null
  quietEnd: number | null
}

const toSettings = (row: typeof digestSettings.$inferSelect): DigestSettings => ({
  userId: row.userId,
  frequency: (row.frequency as DigestFrequencyRow | null) ?? null,
  localHour: row.localHour,
  emailEnabled: row.emailEnabled === 1,
  quietStart: row.quietStart,
  quietEnd: row.quietEnd,
})

/** A person's settings, or the defaults when they have never set any (no digest). */
export function getDigestSettings(
  userId: string,
  opts: { db?: LearningHubDB } = {},
): DigestSettings {
  const db = opts.db ?? getDb()
  const row = db.select().from(digestSettings).where(eq(digestSettings.userId, userId)).get()
  if (row) return toSettings(row)
  return {
    userId,
    frequency: null,
    localHour: 8,
    emailEnabled: false,
    quietStart: null,
    quietEnd: null,
  }
}

/** Save a person's settings; anything left out keeps its current value. */
export function saveDigestSettings(
  input: Partial<Omit<DigestSettings, 'userId'>> & { userId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): DigestSettings {
  const db = opts.db ?? getDb()
  const current = getDigestSettings(input.userId, { db })
  const next: DigestSettings = {
    userId: input.userId,
    frequency: input.frequency === undefined ? current.frequency : input.frequency,
    localHour: input.localHour ?? current.localHour,
    emailEnabled: input.emailEnabled ?? current.emailEnabled,
    quietStart: input.quietStart === undefined ? current.quietStart : input.quietStart,
    quietEnd: input.quietEnd === undefined ? current.quietEnd : input.quietEnd,
  }
  const values = {
    userId: next.userId,
    frequency: next.frequency,
    localHour: next.localHour,
    emailEnabled: next.emailEnabled ? 1 : 0,
    quietStart: next.quietStart,
    quietEnd: next.quietEnd,
    updatedAt: opts.now ?? Date.now(),
  }
  db.insert(digestSettings)
    .values(values)
    .onConflictDoUpdate({ target: digestSettings.userId, set: values })
    .run()
  return next
}

/** Everyone who has a digest turned on. */
export function listDigestSubscribers(opts: { db?: LearningHubDB } = {}): DigestSettings[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(digestSettings)
    .all()
    .map(toSettings)
    .filter((settings) => settings.frequency !== null)
}
