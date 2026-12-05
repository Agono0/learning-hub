/** QTS-603: migration 261 adds source and rotation without touching existing rows. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { quoteSourceRotationMigration } from '../src/migrations/261-quote-source-rotation'
import { createMigrationContext } from '../src/migrations/runner'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'quoterot-')), 'db.sqlite') })
}

describe('quote source and rotation', () => {
  it('creates the two columns idempotently', async () => {
    const db = await setup()
    const raw = db.$client
    const ctx = createMigrationContext(raw)
    quoteSourceRotationMigration.up(ctx)
    quoteSourceRotationMigration.up(ctx)
    const cols = raw.prepare('PRAGMA table_info(quotes)').all() as { name: string }[]
    expect(cols.map((c) => c.name)).toContain('source')
    expect(cols.map((c) => c.name)).toContain('rotation')
    expect(quoteSourceRotationMigration.id).toBe(261)
  })

  it('defaults rotation to daily and stores a source line', async () => {
    const db = await setup()
    const { createQuote } = await import('../src/repos/quotes')
    const plain = createQuote({ text: 'First things first', author: 'Covey' }, { db })
    expect(plain.rotation).toBe('daily')
    expect(plain.source).toBeNull()
    const rich = createQuote(
      {
        text: 'We are what we repeatedly do',
        author: 'Aristotle',
        source: '  Nicomachean Ethics ',
        rotation: 'weekly',
        language: 'en',
      },
      { db },
    )
    expect(rich.source).toBe('Nicomachean Ethics')
    expect(rich.rotation).toBe('weekly')
  })
})
