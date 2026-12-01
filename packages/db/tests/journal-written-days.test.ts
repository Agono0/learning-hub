/**
 * Achievement counts over journal days (JRA-104, JRA-204): a row created only because
 * an AI insight was stored against its day must not count as a day the learner wrote.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getAchievementStats } from '../src/repos/quests'
import { setJournalAiInsight, upsertJournalEntry } from '../src/repos/journal'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'journaldays-')), 'db.sqlite') })
}

describe('journal days in achievement stats', () => {
  it('counts written days and skips insight-only rows', async () => {
    const db = await setup()
    upsertJournalEntry({ date: '2026-11-28', smallWins: 'wrote a page' }, { db })
    upsertJournalEntry({ date: '2026-11-29', mood: 4 }, { db })
    setJournalAiInsight('2026-11-30', 'You review better after a walk.', { db })
    expect(getAchievementStats({ db }).journalEntries).toBe(2)
  })

  it('drops a day back out when its last words are deleted', async () => {
    const db = await setup()
    upsertJournalEntry({ date: '2026-11-27', smallWins: 'first' }, { db })
    expect(getAchievementStats({ db }).journalEntries).toBe(1)
    upsertJournalEntry({ date: '2026-11-27', smallWins: '' }, { db })
    expect(getAchievementStats({ db }).journalEntries).toBe(0)
  })
})
