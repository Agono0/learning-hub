/** /api/social/community-items through the handler: share, list, review, unshare. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ci-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/community-items/route')
let me: import('./helpers/social-owner').SocialOwner
let gid = 0
let itemId = ''
const cards = [
  { prompt: '2 + 2', answer: '4' },
  { prompt: '3 + 3', answer: '6' },
]
/** The person at this install acts with the handle the step names (Option A fixture). */
const as = (alias: string) => me.actingAs(alias)
const req = (body: Record<string, unknown>) =>
  as(String(body.alias ?? body.leaderAlias ?? 'lea')).post(body)
const view = async (alias = 'lea') =>
  (await (await R.GET(as(alias).get(`guildId=${gid}&language=en`))).json()) as {
    canReview: boolean
    listed: { id: string; author: string }[]
    queue: { id: string }[] | null
  }

beforeAll(async () => {
  R = await import('../src/server/handlers/social/community-items/route')
  me = await (await import('./helpers/social-owner')).socialOwner('lea')
  const G = await import('../src/server/handlers/social/guilds/route')
  const c = await G.POST(
    req({ action: 'create', name: 'Library Club', tag: 'LB', leaderAlias: 'lea' }),
  )
  gid = ((await c.json()) as { guild: { id: number } }).guild.id
  await G.POST(req({ action: 'join', guildId: gid, alias: 'ann' }))
})

describe('community items API', () => {
  it('refuses a share without the rights line, then shares into the queue only', async () => {
    expect(
      (
        await R.POST(
          req({
            action: 'share',
            guildId: gid,
            alias: 'ann',
            kind: 'deck',
            language: 'en',
            rightsConfirmed: false,
            cards,
          }),
        )
      ).status,
    ).toBe(400)
    const res = await R.POST(
      req({
        action: 'share',
        guildId: gid,
        alias: 'ann',
        kind: 'deck',
        language: 'en',
        licenceLine: 'CC BY 4.0',
        rightsConfirmed: true,
        cards,
      }),
    )
    expect(res.status).toBe(200)
    itemId = ((await res.json()) as { item: { id: string } }).item.id
    const after = await view()
    expect(after.listed).toEqual([])
    expect(after.queue!.map((i) => i.id)).toContain(itemId)
  })

  it('keeps the queue to moderators', async () => {
    const plain = await view('ann')
    expect(plain.canReview).toBe(false)
    expect(plain.queue).toBeNull()
  })

  it('refuses a self review, then lists the item so it shows in the library', async () => {
    expect(
      (
        await R.POST(
          req({
            action: 'review',
            guildId: gid,
            alias: 'ann',
            id: itemId,
            decision: 'list',
            reason: 'other',
          }),
        )
      ).status,
    ).toBe(403)
    const res = await R.POST(
      req({
        action: 'review',
        guildId: gid,
        alias: 'lea',
        id: itemId,
        decision: 'list',
        reason: 'other',
      }),
    )
    expect(res.status).toBe(200)
    expect((await view()).listed.map((i) => i.id)).toEqual([itemId])
  })

  it('refuses an unshare from anyone but the author and takes it out of the library after', async () => {
    expect((await R.POST(req({ action: 'unshare', alias: 'lea', id: itemId }))).status).toBe(403)
    expect((await R.POST(req({ action: 'unshare', alias: 'ann', id: itemId }))).status).toBe(200)
    expect((await view()).listed).toEqual([])
  })

  it('copies a listed item once per copier and keeps the credit on the copy', async () => {
    const made = await R.POST(
      req({
        action: 'share',
        guildId: gid,
        alias: 'ann',
        kind: 'card_set',
        language: 'en',
        rightsConfirmed: true,
        cards,
      }),
    )
    const id = ((await made.json()) as { item: { id: string } }).item.id
    expect(
      (await R.POST(req({ action: 'copy', guildId: gid, alias: 'sam', id, deckId: 'd1' }))).status,
    ).toBe(409)
    await R.POST(
      req({ action: 'review', guildId: gid, alias: 'lea', id, decision: 'list', reason: 'other' }),
    )
    const first = await R.POST(
      req({ action: 'copy', guildId: gid, alias: 'sam', id, deckId: 'd1' }),
    )
    expect(first.status).toBe(200)
    const copy = ((await first.json()) as { copy: { id: string; credit: string } }).copy
    expect(copy.credit).toContain('ann')
    await R.POST(req({ action: 'copy', guildId: gid, alias: 'sam', id, deckId: 'd2' }))
    const mine = (await (await R.GET(as('sam').get(`guildId=${gid}&language=en`))).json()) as {
      copies: { id: string }[]
    }
    expect(mine.copies).toHaveLength(1)
    expect(
      (await R.POST(req({ action: 'credit', alias: 'lea', id: copy.id, visible: false }))).status,
    ).toBe(403)
    expect(
      (await R.POST(req({ action: 'credit', alias: 'sam', id: copy.id, visible: false }))).status,
    ).toBe(200)
  })

  it('files one report per person, hides the item at three, and keeps the reporter to reviewers', async () => {
    const made = await R.POST(
      req({
        action: 'share',
        guildId: gid,
        alias: 'ann',
        kind: 'deck',
        language: 'en',
        rightsConfirmed: true,
        cards,
      }),
    )
    const id = ((await made.json()) as { item: { id: string } }).item.id
    await R.POST(
      req({ action: 'review', guildId: gid, alias: 'lea', id, decision: 'list', reason: 'other' }),
    )
    expect(
      (await R.POST(req({ action: 'report', guildId: gid, alias: 'sam', id, reason: 'other' })))
        .status,
    ).toBe(400)
    const first = await R.POST(
      req({ action: 'report', guildId: gid, alias: 'sam', id, reason: 'spam' }),
    )
    expect(first.status).toBe(200)
    const second = await R.POST(
      req({ action: 'report', guildId: gid, alias: 'sam', id, reason: 'offensive' }),
    )
    expect(((await second.json()) as { openCount: number }).openCount).toBe(1)
    await R.POST(req({ action: 'report', guildId: gid, alias: 'kim', id, reason: 'spam' }))
    const third = await R.POST(
      req({ action: 'report', guildId: gid, alias: 'jo', id, reason: 'wrong_answers' }),
    )
    const body = (await third.json()) as { hidden: boolean; authorNotice: string | null }
    expect(body.hidden).toBe(true)
    expect(body.authorNotice).toBe('under_review')
    const listed = (await (await R.GET(as('lea').get(`guildId=${gid}&language=en`))).json()) as {
      listed: { id: string }[]
    }
    expect(listed.listed.map((i) => i.id)).not.toContain(id)
    const mine = (await (
      await R.GET(as('ann').get(`guildId=${gid}&language=en&id=${id}`))
    ).json()) as { reports: unknown }
    expect(mine.reports).toBeNull()
    const asReviewer = (await (
      await R.GET(as('lea').get(`guildId=${gid}&language=en&id=${id}`))
    ).json()) as { reports: { reporter: string | null }[] }
    expect(asReviewer.reports![0]!.reporter).not.toBeNull()
  })

  it('refuses an update that drops an answer, and sends a pushed update back to review', async () => {
    const again = await R.POST(
      req({
        action: 'share',
        guildId: gid,
        alias: 'ann',
        kind: 'quiz',
        language: 'en',
        rightsConfirmed: true,
        cards,
      }),
    )
    const id = ((await again.json()) as { item: { id: string } }).item.id
    expect(
      (
        await R.POST(
          req({
            action: 'update',
            guildId: gid,
            alias: 'ann',
            id,
            cards: [{ prompt: 'x', answer: '' }],
          }),
        )
      ).status,
    ).toBe(400)
    const pushed = await R.POST(
      req({
        action: 'update',
        guildId: gid,
        alias: 'ann',
        id,
        cards: [{ prompt: 'x', answer: 'y' }],
      }),
    )
    expect(pushed.status).toBe(200)
    expect(((await pushed.json()) as { item: { state: string } }).item.state).toBe('pending')
  })
})
