/**
 * Journal AI consent repository (JRA-502): the per-install switch that decides whether
 * the text of a journal entry may reach the configured AI provider. A missing row reads
 * as off, so nothing leaves the device until the learner opts in.
 */
import { eq } from 'drizzle-orm'
import {
  DEFAULT_JOURNAL_AI_CONSENT,
  type JournalAiConsent,
} from '@learning-hub/core/journal/ai-consent'
import { getDb, type LearningHubDB } from '../client'
import { journalAiConsent } from '../schema'

export function getJournalAiConsent(opts: { db?: LearningHubDB } = {}): JournalAiConsent {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(journalAiConsent).where(eq(journalAiConsent.id, 'default')).all()
  return row ? { journalText: row.journalText } : { ...DEFAULT_JOURNAL_AI_CONSENT }
}

export function setJournalAiConsent(
  consent: JournalAiConsent,
  opts: { db?: LearningHubDB; now?: Date } = {},
): JournalAiConsent {
  const db = opts.db ?? getDb()
  const updatedAt = (opts.now ?? new Date()).toISOString()
  const [existing] = db
    .select()
    .from(journalAiConsent)
    .where(eq(journalAiConsent.id, 'default'))
    .all()
  if (existing) {
    db.update(journalAiConsent)
      .set({ journalText: consent.journalText, updatedAt })
      .where(eq(journalAiConsent.id, 'default'))
      .run()
  } else {
    db.insert(journalAiConsent)
      .values({ id: 'default', journalText: consent.journalText, updatedAt })
      .run()
  }
  return { journalText: consent.journalText }
}
