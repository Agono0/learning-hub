/** JRA-502: the per-install consent switch reads as off until it is set, and round-trips. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getJournalAiConsent, setJournalAiConsent } from '../src/repos/journal-ai-consent'
import { journalAiConsentMigration } from '../src/migrations/260-journal-ai-consent'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'aiconsent-')), 'db.sqlite') })
}

describe('journal ai consent', () => {
  it('reads as off when no row exists', async () => {
    const db = await setup()
    expect(getJournalAiConsent({ db })).toEqual({ journalText: false })
  })

  it('stores the opt-in and the opt-out', async () => {
    const db = await setup()
    expect(setJournalAiConsent({ journalText: true }, { db })).toEqual({ journalText: true })
    expect(getJournalAiConsent({ db })).toEqual({ journalText: true })
    setJournalAiConsent({ journalText: false }, { db })
    expect(getJournalAiConsent({ db })).toEqual({ journalText: false })
  })

  it('creates its table from migration 260, idempotently', async () => {
    const db = await setup()
    const raw = db.$client
    raw.exec('DROP TABLE IF EXISTS journal_ai_consent')
    const ctx = createMigrationContext(raw)
    journalAiConsentMigration.up(ctx)
    journalAiConsentMigration.up(ctx)
    const cols = raw.prepare('PRAGMA table_info(journal_ai_consent)').all() as { name: string }[]
    expect(cols.map((c) => c.name).sort()).toEqual(['id', 'journal_text', 'updated_at'])
    expect(journalAiConsentMigration.id).toBe(260)
  })
})
