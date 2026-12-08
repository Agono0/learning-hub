/**
 * A pinned member reaches the install's own cards (#8299).
 *
 * #7089 states the rule: a null workspace is the install's own content and belongs to every
 * workspace on the install. `requireCardInWorkspace` compared with strict equality instead, so a
 * member practising an install-deck card was told the card does not exist - the normal case broken,
 * and only visible to a caller who is not the unpinned owner.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
// Registers the migration list before anything opens a database (see tests/helpers/principal.ts).
import '@learning-hub/db/migrations'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-scope-install-')), 'd.db')

let store: typeof import('@learning-hub/db')
let scope: typeof import('../src/server/deck-scope')
let installCardId: number
let otherWorkspaceCardId: number

const WORKSPACE_A = 'ws-a'
const WORKSPACE_B = 'ws-b'

beforeAll(async () => {
  store = await import('@learning-hub/db')
  scope = await import('../src/server/deck-scope')
  const { db, decks, cards } = store

  const installDeck = db.insert(decks).values({ name: 'Install deck' }).returning().all()[0].id
  installCardId = db
    .insert(cards)
    .values({
      deckId: installDeck,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'Install card', back: 'install answer' } },
    })
    .returning()
    .all()[0].id

  const otherDeck = db
    .insert(decks)
    .values({ name: 'Workspace B deck', workspaceId: WORKSPACE_B })
    .returning()
    .all()[0].id
  otherWorkspaceCardId = db
    .insert(cards)
    .values({
      workspaceId: WORKSPACE_B,
      deckId: otherDeck,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'Workspace B card', back: 'b answer' } },
    })
    .returning()
    .all()[0].id
})

describe('requireCardInWorkspace', () => {
  it('admits the install own card to a pinned member', () => {
    expect(() => scope.requireCardInWorkspace(installCardId, WORKSPACE_A)).not.toThrow()
  })

  it('still refuses another workspace card, with the answer a missing card gets', () => {
    expect(() => scope.requireCardInWorkspace(otherWorkspaceCardId, WORKSPACE_A)).toThrow(
      /does not exist/,
    )
    expect(() => scope.requireCardInWorkspace(9_999_999, WORKSPACE_A)).toThrow(/does not exist/)
  })

  it('keeps the unpinned owner off a named workspace card', () => {
    expect(() => scope.requireCardInWorkspace(otherWorkspaceCardId, null)).toThrow(/does not exist/)
    expect(() => scope.requireCardInWorkspace(installCardId, null)).not.toThrow()
  })
})
