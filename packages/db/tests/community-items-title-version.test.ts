/**
 * A community item's title and version (migration 538, spec SOC-701).
 *
 * The governance screen needs a name to show and a version to compare against, and rows shared
 * before this migration have neither. Both columns are nullable, and the read side states what it
 * shows instead of crashing: a plain description for the title and 1 for the version.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/community-items')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]
const share = (extra: Record<string, unknown> = {}) => ({
  id: `cv${Math.random().toString(36).slice(2, 8)}`,
  author: 'ann',
  kind: 'deck',
  language: 'en',
  licenceLine: 'CC BY 4.0',
  rightsConfirmed: true,
  cards,
  ...extra,
})

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cv-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/community-items')
  const { communityItems, communityReviews } = await import('../src/schema')
  db.delete(communityItems).run()
  db.delete(communityReviews).run()
})

describe('title and version', () => {
  it('stores the title the person published and the version the caller passed', () => {
    const shared = R.shareItem(share({ title: '  Fractions, first pass  ', version: 3 }), NOW, db)
    expect(shared.ok).toBe(true)
    if (!shared.ok) return
    expect(shared.item.title).toBe('Fractions, first pass')
    expect(shared.item.version).toBe(3)
    const read = R.itemFor(shared.item.id, db)
    expect(read?.title).toBe('Fractions, first pass')
    expect(read?.version).toBe(3)
  })

  it('reads a row shared without a title or version back with the stated fallback', () => {
    const shared = R.shareItem(share(), NOW, db)
    expect(shared.ok).toBe(true)
    if (!shared.ok) return
    expect(shared.item.title).toBe('deck in en')
    expect(shared.item.version).toBe(1)
    const read = R.itemFor(shared.item.id, db)
    expect(read?.title).toBe('deck in en')
    expect(read?.version).toBe(1)
  })

  it('falls back for a row written before the migration, with null columns', async () => {
    const { communityItems } = await import('../src/schema')
    db.insert(communityItems)
      .values({
        id: 'legacy-1',
        kind: 'card_set',
        author: 'ann',
        language: 'ar',
        licenceLine: null,
        title: null,
        version: null,
        snapshot: JSON.stringify(cards),
        copyCount: 0,
        state: 'listed',
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run()
    const read = R.itemFor('legacy-1', db)
    expect(read?.title).toBe('card set in ar')
    expect(read?.version).toBe(1)
  })

  it('carries a new title and version on an update and keeps them when it does not', () => {
    const shared = R.shareItem(share({ title: 'First name', version: 1 }), NOW, db)
    expect(shared.ok).toBe(true)
    if (!shared.ok) return
    const bumped = R.pushUpdate(
      { id: shared.item.id, author: 'ann', cards, title: 'Second name', version: 2 },
      NOW + 1,
      db,
    )
    expect(bumped.ok).toBe(true)
    if (!bumped.ok) return
    expect(bumped.item.title).toBe('Second name')
    expect(bumped.item.version).toBe(2)
    const kept = R.pushUpdate({ id: shared.item.id, author: 'ann', cards }, NOW + 2, db)
    expect(kept.ok).toBe(true)
    if (!kept.ok) return
    expect(kept.item.title).toBe('Second name')
    expect(kept.item.version).toBe(2)
  })

  it('is migration 538 and keeps the order', async () => {
    const { MIGRATIONS, assertMigrationOrder } = await import('../src/migrations')
    /**
     * 538 is registered, and the registry is in order. This asserted that 538 was the LAST entry
     * until 543 landed, which made it a test that fails on someone else's correct change - and the
     * next migration would break it again. "Last" is not a property of 538; being present and the
     * order holding is what the case is about.
     */
    expect(MIGRATIONS.map((migration) => migration.id)).toContain(538)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })
})
