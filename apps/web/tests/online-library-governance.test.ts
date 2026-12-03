/**
 * /api/online/library/manage: the admin list sorts and pages, the export matches the columns, and
 * unpublishing needs a reason of at least ten characters and leaves an audit entry.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gov-')), 'g.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: { GET: (r: Request) => Promise<Response>; POST: (r: Request) => Promise<Response> }
let author = ''

interface ListAnswer {
  ok: boolean
  items: { id: string; name: string; license: string; state: string; installCount: number }[]
  pageCount: number
  columns: string[]
}

async function seed(id: string, licence: string, copyCount: number) {
  const { getDb } = await import('@learning-hub/db')
  const { communityItems } = await import('@learning-hub/db/schema')
  getDb()
    .insert(communityItems)
    .values({
      id,
      kind: 'deck',
      author,
      language: 'en',
      licenceLine: licence,
      snapshot: '[]',
      copyCount,
      state: 'listed',
      createdAt: 1,
      updatedAt: 1,
    })
    .run()
}

const post = (body: unknown) =>
  R.POST(
    new Request('http://localhost/api/online/library/manage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )

beforeAll(async () => {
  const { getOnlineIdentity } = await import('@learning-hub/db')
  author = getOnlineIdentity().alias
  R = await import('../src/server/handlers/online/library/manage/route')
  await seed('ci_beta', 'CC-BY-4.0', 7)
  await seed('ci_alpha', 'CC0', 2)
})

describe('admin list', () => {
  it('lists my items with their licence and install count, sorted by name', async () => {
    const json = (await (
      await R.GET(new Request('http://localhost/api/online/library/manage'))
    ).json()) as ListAnswer
    expect(json.ok).toBe(true)
    expect(json.items.map((item) => item.id)).toEqual(['ci_alpha', 'ci_beta'])
    expect(json.items[0].license).toBe('CC0')
    expect(json.items[1].installCount).toBe(7)
    expect(json.columns).toContain('contrast')
  })

  it('sorts the other way when asked', async () => {
    const json = (await (
      await R.GET(
        new Request('http://localhost/api/online/library/manage?sort=installCount&dir=desc'),
      )
    ).json()) as ListAnswer
    expect(json.items.map((item) => item.id)).toEqual(['ci_beta', 'ci_alpha'])
  })

  it('exports exactly the columns the table shows', async () => {
    const res = await R.GET(new Request('http://localhost/api/online/library/manage?format=csv'))
    const csv = await res.text()
    expect(csv.split('\n')[0]).toBe('name,authorHandle,version,installCount,contrast,state')
    expect(csv.split('\n')).toHaveLength(3)
  })
})

describe('unpublish', () => {
  it('refuses a missing or short reason', async () => {
    const missing = await post({ action: 'unpublish', itemId: 'ci_beta', reason: '   ' })
    expect(missing.status).toBe(422)
    expect(((await missing.json()) as { code: string }).code).toBe('reason_required')

    const short = await post({ action: 'unpublish', itemId: 'ci_beta', reason: 'too short' })
    expect(short.status).toBe(422)
    expect(((await short.json()) as { code: string }).code).toBe('reason_too_short')
  })

  it('puts a restored item back into review rather than into discovery', async () => {
    const res = await post({
      action: 'restore',
      itemId: 'ci_beta',
      reason: 'Contrast fixed in the next version; send it back through review',
    })
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      item: { state: string }
      effect: { pendingReview?: boolean; newInstalls: boolean }
      audit: { action: string }
    }
    // It returns, but only as far as the review queue.
    expect(json.item.state).toBe('listed')
    expect(json.effect.pendingReview).toBe(true)
    expect(json.effect.newInstalls).toBe(false)
    expect(json.audit.action).toBe('restore')
  })

  it('takes the item down, keeps installed copies, and records the audit entry', async () => {
    const res = await post({
      action: 'unpublish',
      itemId: 'ci_beta',
      reason: 'Palette contrast fails the check for the dark theme',
    })
    expect(res.status).toBe(200)
    const json = (await res.json()) as {
      item: { state: string }
      effect: { installedCopies: string; newInstalls: boolean; removedFromDiscovery: boolean }
      audit: { action: string; itemId: string; actorHandle: string; reason: string }
    }
    expect(json.item.state).toBe('unpublished')
    expect(json.effect).toEqual({
      removedFromDiscovery: true,
      newInstalls: false,
      installedCopies: 'stay',
      noticeKey: 'library.workspace.unpublishedNotice',
    })
    expect(json.audit.action).toBe('unpublish')
    expect(json.audit.itemId).toBe('ci_beta')
    expect(json.audit.actorHandle).toBe(author)
    expect(json.audit.reason).toContain('contrast')
  })
})
