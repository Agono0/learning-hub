/**
 * Unread markers on a page (spec 09 COL-1150 to COL-1155): a member sees what changed since they last
 * looked, their own edits never mark anything, marking the page seen clears it, and a young member
 * gets a count without per-block markers.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'page-unread-')), 'db.sqlite')

let store: typeof import('@learning-hub/db')
let H: {
  unread: typeof import('@/server/handlers/pages/[id]/unread/route')
  seen: typeof import('@/server/handlers/pages/[id]/seen/route')
}

const req = (path: string, method = 'GET', headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, { method, headers })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    unread: await import('@/server/handlers/pages/[id]/unread/route'),
    seen: await import('@/server/handlers/pages/[id]/seen/route'),
  }
})

function page(name: string) {
  const workspace = store.createPageWorkspace(name)
  const created = store.createStoredPage({ workspaceId: workspace.id, title: 'Shared' })
  return { scope: `workspaceId=${workspace.id}`, workspaceId: workspace.id, id: created.id }
}

/** Two blocks, one written by someone else after the member last looked. */
function seeded(name: string) {
  const seededPage = page(name)
  const firstId = `${name}-a`
  const secondId = `${name}-b`
  store.insertPageBlock({ id: firstId, pageId: seededPage.id, type: 'paragraph' })
  store.insertPageBlock({ id: secondId, pageId: seededPage.id, type: 'paragraph' })
  return { ...seededPage, first: { id: firstId }, second: { id: secondId } }
}

describe('unread markers', () => {
  it('answers 401 without an owner session', async () => {
    const target = page('Unread auth')
    expect(
      (
        await H.unread.GET(
          req(`pages/${target.id}/unread?${target.scope}`, 'GET', {}),
          ctx(target.id),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.seen.POST(
          req(`pages/${target.id}/seen?${target.scope}`, 'POST', {}),
          ctx(target.id),
        )
      ).status,
    ).toBe(401)
  })

  it('answers 404 for a page in another workspace', async () => {
    const first = page('Unread one')
    const second = page('Unread two')
    const res = await H.unread.GET(req(`pages/${first.id}/unread?${second.scope}`), ctx(first.id))
    expect(res.status).toBe(404)
  })

  it('marks what another member changed and clears it when the page is seen', async () => {
    const target = seeded('mark')
    const seenAt = Date.now() - 10_000
    store.markPageSeen({ pageId: target.id, principalId: ownerActorId() }, { now: seenAt })
    store.recordBlockEdits(
      { pageId: target.id, blockIds: [target.first.id], principalId: ownerActorId() },
      { now: seenAt + 1000 },
    )
    store.recordBlockEdits(
      { pageId: target.id, blockIds: [target.second.id], principalId: 'nour' },
      { now: seenAt + 2000 },
    )

    const before = await (
      await H.unread.GET(req(`pages/${target.id}/unread?${target.scope}`), ctx(target.id))
    ).json()
    expect(before.blockIds).toEqual([target.second.id])
    expect(before.count).toBe(1)
    expect(before.firstBlockId).toBe(target.second.id)
    expect(before.large).toBe(false)

    await H.seen.POST(req(`pages/${target.id}/seen?${target.scope}`, 'POST'), ctx(target.id))
    const after = await (
      await H.unread.GET(req(`pages/${target.id}/unread?${target.scope}`), ctx(target.id))
    ).json()
    expect(after.count).toBe(0)
    expect(after.firstBlockId).toBeNull()
  })

  it('never marks a block the member changed themselves', async () => {
    const target = seeded('own')
    const seenAt = Date.now()
    store.markPageSeen({ pageId: target.id, principalId: ownerActorId() }, { now: seenAt })
    store.recordBlockEdits(
      { pageId: target.id, blockIds: [target.first.id, target.second.id], principalId: ownerActorId() },
      { now: seenAt + 1000 },
    )
    const view = await (
      await H.unread.GET(req(`pages/${target.id}/unread?${target.scope}`), ctx(target.id))
    ).json()
    expect(view.count).toBe(0)
  })

  it('shows a young member a count with no per-block markers', async () => {
    const target = seeded('young')
    const seenAt = Date.now()
    store.markPageSeen({ pageId: target.id, principalId: ownerActorId() }, { now: seenAt })
    store.recordBlockEdits(
      { pageId: target.id, blockIds: [target.first.id, target.second.id], principalId: 'nour' },
      { now: seenAt + 1000 },
    )
    const young = await (
      await H.unread.GET(req(`pages/${target.id}/unread?${target.scope}&young=1`), ctx(target.id))
    ).json()
    expect(young.count).toBe(2)
    expect(young.blockIds).toEqual([])
    expect(young.nextBlockId).toBeNull()
  })

  it('jumps forward from where the member is, and wraps to the first', async () => {
    const target = seeded('jump')
    const seenAt = Date.now()
    store.markPageSeen({ pageId: target.id, principalId: ownerActorId() }, { now: seenAt })
    store.recordBlockEdits(
      { pageId: target.id, blockIds: [target.first.id, target.second.id], principalId: 'nour' },
      { now: seenAt + 1000 },
    )
    const first = await (
      await H.unread.GET(
        req(`pages/${target.id}/unread?${target.scope}&fromBlockId=${target.first.id}`),
        ctx(target.id),
      )
    ).json()
    expect(first.nextBlockId).toBe(target.second.id)
    const wrapped = await (
      await H.unread.GET(
        req(`pages/${target.id}/unread?${target.scope}&fromBlockId=${target.second.id}`),
        ctx(target.id),
      )
    ).json()
    expect(wrapped.nextBlockId).toBe(target.first.id)
  })
})
