/** /api/social/buddies integration: pair, switch, check, reply and end, through the handler. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-buddies-api-')), 'b.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/buddies/route')
beforeAll(async () => {
  R = await import('../src/server/handlers/social/buddies/route')
})

const post = (body: unknown) =>
  R.POST(
    new Request('http://x/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
const get = (q: string) => R.GET(new Request(`http://x/api?${q}`))

describe('buddies API', () => {
  it('runs the whole pairing flow', async () => {
    const inv = await post({ action: 'invite', alias: 'ann', buddy: 'bob', courseId: 'c1' })
    const { pairingId } = (await inv.json()) as { pairingId: string }

    const bobList = (await (await get('alias=bob')).json()) as { pairings: { incoming: boolean }[] }
    expect(bobList.pairings[0]!.incoming).toBe(true)
    expect((await post({ action: 'accept', alias: 'ann', pairingId })).status).toBe(409)
    expect((await post({ action: 'accept', alias: 'bob', pairingId })).status).toBe(200)

    const sw = await post({
      action: 'share',
      alias: 'ann',
      pairingId,
      courseName: true,
      daysStudiedThisWeek: true,
      itemsDoneThisWeek: false,
      streak: true,
    })
    expect(sw.status).toBe(200)
    const detail = (await (await get(`alias=ann&pairingId=${pairingId}`)).json()) as {
      share: { itemsDoneThisWeek: boolean }
    }
    expect(detail.share.itemsDoneThisWeek).toBe(false)

    const chk = await post({ action: 'check', alias: 'ann', pairingId, text: 'my answer is 42' })
    const { checkId } = (await chk.json()) as { checkId: string }
    expect(
      (await post({ action: 'reply', alias: 'ann', checkId, verdict: 'unclear', comment: '' }))
        .status,
    ).toBe(422)
    expect(
      (
        await post({
          action: 'reply',
          alias: 'bob',
          checkId,
          verdict: 'unclear',
          comment: 'why 42',
        })
      ).status,
    ).toBe(200)

    expect((await post({ action: 'end', alias: 'bob', pairingId })).status).toBe(200)
    expect((await get('alias=ann')).status).toBe(200)
    expect(((await (await get('alias=ann')).json()) as { pairings: unknown[] }).pairings).toEqual(
      [],
    )
    expect((await post({ action: 'check', alias: 'ann', pairingId, text: 'x' })).status).toBe(422)
  })
  it('hides a pairing from a stranger', async () => {
    expect((await get('alias=zed&pairingId=nope')).status).toBe(404)
  })
})
