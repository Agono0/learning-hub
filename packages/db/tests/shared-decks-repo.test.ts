import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cards,
  createBasicCards,
  createGuild,
  decks,
  findOrCreateDeck,
  guildMembers,
  guilds,
  initDb,
  joinGuild,
  listGuildSharedDecks,
  pushShareUpdate,
  removeShare,
  setDb,
  sharedDeckCopies,
  sharedDeckLog,
  sharedDecks,
  shareDeckToGuild,
  studySharedDeck,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let g: number
let deckId: number
let n = 0
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-sdeck-')), 's.db') })
  setDb(db)
})
beforeEach(() => {
  db.delete(sharedDeckLog).run()
  db.delete(sharedDeckCopies).run()
  db.delete(sharedDecks).run()
  db.delete(cards).run()
  db.delete(decks).run()
  db.delete(guildMembers).run()
  db.delete(guilds).run()
  g = createGuild({ name: `S${n++}`, tag: 'ss', leaderAlias: 'lea' }).id
  joinGuild(g, 'ann')
  joinGuild(g, 'bob')
  deckId = findOrCreateDeck({ workspaceId: null }, `Deck${n}`).id
  createBasicCards(deckId, 'Q: one\nA: uno\nQ: two\nA: dos')
})

const share = (id = 's1', actor = 'ann') =>
  shareDeckToGuild({ id, guildId: g, deckId, actor, now: 10 })

describe('sharing', () => {
  it('takes a snapshot of basic cards and logs without card text', () => {
    const r = share()
    expect(r.ok).toBe(true)
    const row = db.select().from(sharedDecks).get()!
    expect(row.snapshot).toHaveLength(2)
    expect(JSON.stringify(db.select().from(sharedDeckLog).all())).not.toContain('uno')
  })
  it('refuses a non member', () => {
    expect(shareDeckToGuild({ id: 'x', guildId: g, deckId, actor: 'zed', now: 1 }).ok).toBe(false)
  })
  it('lets an officer or the owner remove, not another member', () => {
    share()
    expect(removeShare('s1', 'bob', 11)).toBe(false)
    expect(removeShare('s1', 'ann', 12)).toBe(true)
    expect(listGuildSharedDecks(g, 'bob')).toEqual([])
  })
})

describe('studying and aggregate', () => {
  it('creates the members own deck once and shows counts only', () => {
    share()
    const a = studySharedDeck({ workspaceId: null }, 's1', 'bob', 20)!
    const again = studySharedDeck({ workspaceId: null }, 's1', 'bob', 21)!
    expect(a.created).toBe(true)
    expect(again).toEqual({ deckId: a.deckId, created: false })
    expect(
      db
        .select()
        .from(cards)
        .all()
        .filter((c) => c.deckId === a.deckId),
    ).toHaveLength(2)
    const list = listGuildSharedDecks(g, 'ann')!
    expect(Object.keys(list[0]!).sort()).toEqual(
      [
        'cardCount',
        'id',
        'membersStudied',
        'mine',
        'owner',
        'studied',
        'title',
        'totalReviews',
        'version',
      ].sort(),
    )
    expect(list[0]).toMatchObject({
      membersStudied: 0,
      totalReviews: 0,
      mine: true,
      studied: false,
    })
  })
  it('keeps a removed shares copy', () => {
    share()
    const a = studySharedDeck({ workspaceId: null }, 's1', 'bob', 20)!
    removeShare('s1', 'ann', 30)
    expect(studySharedDeck({ workspaceId: null }, 's1', 'bob', 31)).toBeNull()
    expect(
      db
        .select()
        .from(decks)
        .all()
        .some((d) => d.id === a.deckId),
    ).toBe(true)
  })
})

describe('updates', () => {
  it('bumps the version with counts, and only the owner pushes', () => {
    share()
    createBasicCards(deckId, 'Q: three\nA: tres')
    expect(pushShareUpdate('s1', 'bob', false, 40).ok).toBe(false)
    const r = pushShareUpdate('s1', 'ann', false, 41)
    expect(r.ok && r.counts).toEqual({ added: 1, changed: 0, removed: 0 })
    expect(db.select().from(sharedDecks).get()!.version).toBe(2)
    const log = db.select().from(sharedDeckLog).all().at(-1)!
    expect(log).toMatchObject({ action: 'update', added: 1 })
  })
})
