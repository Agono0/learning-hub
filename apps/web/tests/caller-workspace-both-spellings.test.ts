/**
 * `inCallerWorkspace` matches the install's own scope in both of its spellings (#8524, #8534).
 *
 * A single-device install holds no workspace row, so its content is the install's own. Rows carry one
 * of two spellings for that: `null`, which decks and cards write, and `'local'`, which the reading and
 * exam families write. `writeScope` and `examWorkspace` answer `null` for such a caller and
 * `sourcesWorkspace` answers `'local'`, so a call site cannot tell from its own signature which one it
 * holds. A predicate that matches one spelling silently loses every row written in the other.
 *
 * This is the predicate the web routes now share. The three assertions are the whole rule:
 *
 * - a null scope and the `'local'` sentinel answer the same rows, because both mean the install;
 * - a named workspace answers only its own rows.
 *
 * Note the difference from `inReadScope` in `packages/db`: for a named workspace that helper also
 * admits the install's own rows (#7089), and this one does not. That difference is real and is part
 * of what #8534 is about; it is pinned here so a change to either is a deliberate one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import '@learning-hub/db/migrations'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-caller-ws-')), 'c.db')

let store: typeof import('@learning-hub/db')
let scope: typeof import('../src/server/deck-scope')

beforeAll(async () => {
  store = await import('@learning-hub/db')
  scope = await import('../src/server/deck-scope')
  const { db, decks, cards } = store
  const deck = db.insert(decks).values({ name: 'Install deck' }).returning().all()[0].id
  const row = (workspaceId: string | null, front: string) => ({
    workspaceId,
    deckId: deck,
    type: 'basic' as const,
    due: '2020-01-01T00:00:00.000Z',
    content: { basic: { front, back: 'x' } },
  })
  db.insert(cards)
    .values([row(null, 'null card'), row('local', 'local card'), row('ws-b', 'other card')])
    .run()
})

function visible(workspaceId: string | null): number[] {
  const { db, cards } = store
  return db
    .select({ id: cards.id })
    .from(cards)
    .where(scope.inCallerWorkspace(cards.workspaceId, workspaceId))
    .all()
    .map((r) => r.id)
}

describe('inCallerWorkspace', () => {
  it('answers both spellings of the install scope for a null scope', () => {
    expect(visible(null)).toEqual([1, 2])
  })

  it('answers the same rows for the local sentinel', () => {
    expect(visible('local')).toEqual([1, 2])
  })

  it('answers only its own rows for a named workspace', () => {
    expect(visible('ws-b')).toEqual([3])
  })
})
