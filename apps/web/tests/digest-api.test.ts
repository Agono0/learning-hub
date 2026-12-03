/**
 * The digest run route (spec 09 COL-039): a run reads the period's mentions, replies and resolutions,
 * groups them, records the run, and marks what it carried so the next run never repeats it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'digest-api-')), 'digest.db')

let store: typeof import('@learning-hub/db')
let H: { digest: typeof import('@/server/handlers/notifications/digest/route') }

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = { digest: await import('@/server/handlers/notifications/digest/route') }
})

/** A page, a thread the person opened, and a comment that mentions them. */
function seed(name: string) {
  const workspace = store.createPageWorkspace(name)
  const page = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Plans',
    markdown: 'Body.',
  })
  const now = Date.now()
  const threadId = `thread-${name}`
  store.createCommentThread(
    {
      id: threadId,
      workspaceId: workspace.id,
      pageId: page.id,
      createdBy: ownerActorId(),
    },
    { now: now - 1_000 },
  )
  return { workspace, page, threadId, now }
}

describe('POST /api/notifications/digest', () => {
  it('answers 401 without an owner session', async () => {
    const { workspace } = seed('Digest auth')
    const res = await H.digest.POST(
      req(`notifications/digest?workspaceId=${workspace.id}`, 'POST', { frequency: 'daily' }, {}),
    )
    expect(res.status).toBe(401)
  })

  it('sends nothing when the person has no digest set, and nothing when the period is empty', async () => {
    const { workspace } = seed('Digest off')
    const off = await (
      await H.digest.POST(req(`notifications/digest?workspaceId=${workspace.id}`, 'POST', {}))
    ).json()
    expect(off).toMatchObject({ sent: false, reason: 'digest.off' })

    const empty = await (
      await H.digest.POST(
        req(`notifications/digest?workspaceId=${workspace.id}`, 'POST', { frequency: 'daily' }),
      )
    ).json()
    expect(empty).toMatchObject({ sent: false, reason: 'digest.empty' })
  })

  it('records a run for the events it carried and never repeats them', async () => {
    const { workspace, page, now } = seed('Digest run')
    store.addThreadComment(
      {
        id: 'comment-1',
        threadId: `thread-Digest run`,
        body: 'Can you check the rollout numbers before Friday?',
        authorId: 'nour',
        mentionedUserIds: [ownerActorId()],
      },
      { now: now - 500 },
    )

    const first = await (
      await H.digest.POST(
        req(`notifications/digest?workspaceId=${workspace.id}`, 'POST', {
          frequency: 'daily',
          since: now - 10_000,
          until: now,
        }),
      )
    ).json()
    expect(first.sent).toBe(true)
    expect(first.digest.sections[0]).toMatchObject({ section: 'mentions' })
    expect(first.digest.sections[0].items[0].preview).toContain('rollout numbers')
    expect(first.run.eventCount).toBeGreaterThan(0)
    expect(first.inApp).toBe(true)

    // The same period again carries nothing: every event was delivered.
    const second = await (
      await H.digest.POST(
        req(`notifications/digest?workspaceId=${workspace.id}`, 'POST', {
          frequency: 'daily',
          since: now - 10_000,
          until: now,
        }),
      )
    ).json()
    expect(second).toMatchObject({ sent: false, reason: 'digest.empty' })

    // GET serves the newest run as the in-app entry.
    const entry = await (
      await H.digest.GET(req(`notifications/digest?workspaceId=${workspace.id}`))
    ).json()
    expect(entry.run).toMatchObject({ id: first.run.id, eventCount: first.run.eventCount })
    expect(entry.run.periodEnd).toBe(now)
    expect(page.id).toBeTruthy()
  })
})
