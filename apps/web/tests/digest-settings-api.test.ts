/**
 * Digest settings and the scheduler's entry point (spec 09 COL-039): the settings screen reads and
 * saves a person's frequency, hour and quiet window, and the cron route runs every digest that is
 * due. Both require an owner session.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'digest-settings-')), 'digest.db')

let store: typeof import('@learning-hub/db')
let H: {
  settings: typeof import('@/server/handlers/notifications/digest/settings/route')
  due: typeof import('@/server/handlers/notifications/digest/due/route')
}

const req = (path: string, method = 'GET', body?: unknown, headers = ownerHeaders()) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    settings: await import('@/server/handlers/notifications/digest/settings/route'),
    due: await import('@/server/handlers/notifications/digest/due/route'),
  }
})

const seedWorkspace = (name: string) => store.createPageWorkspace(name)

describe('digest settings route', () => {
  it('answers 401 without an owner session', async () => {
    const workspace = seedWorkspace('Settings auth')
    const read = await H.settings.GET(
      req(`notifications/digest/settings?workspaceId=${workspace.id}`, 'GET', undefined, {}),
    )
    expect(read.status).toBe(401)
    const save = await H.settings.PUT(
      req(
        `notifications/digest/settings?workspaceId=${workspace.id}`,
        'PUT',
        { frequency: 'daily' },
        {},
      ),
    )
    expect(save.status).toBe(401)
  })

  it('reads defaults, then saves a subset and keeps the rest', async () => {
    const workspace = seedWorkspace('Settings save')
    const before = await (
      await H.settings.GET(req(`notifications/digest/settings?workspaceId=${workspace.id}`))
    ).json()
    expect(before.settings).toMatchObject({ frequency: null, localHour: 8, emailEnabled: false })

    await H.settings.PUT(
      req(`notifications/digest/settings?workspaceId=${workspace.id}`, 'PUT', {
        frequency: 'hourly',
        quietStart: 1320,
        quietEnd: 420,
      }),
    )
    const saved = await (
      await H.settings.PUT(
        req(`notifications/digest/settings?workspaceId=${workspace.id}`, 'PUT', { localHour: 7 }),
      )
    ).json()
    expect(saved.settings).toMatchObject({
      frequency: 'hourly',
      localHour: 7,
      quietStart: 1320,
      quietEnd: 420,
    })
  })
})

describe('POST /api/notifications/digest/due', () => {
  it('answers 401 without an owner session', async () => {
    const workspace = seedWorkspace('Due auth')
    const res = await H.due.POST(
      req(`notifications/digest/due?workspaceId=${workspace.id}`, 'POST', {}, {}),
    )
    expect(res.status).toBe(401)
  })

  it('runs only the digests that are due and leaves the rest for later', async () => {
    const workspace = seedWorkspace('Due run')
    const page = store.createStoredPage({
      workspaceId: workspace.id,
      title: 'Launch',
      markdown: 'Body.',
    })
    const now = Date.now()
    store.createCommentThread(
      { id: 'thread-due', workspaceId: workspace.id, pageId: page.id, createdBy: ownerActorId() },
      { now: now - 2_000 },
    )
    store.addThreadComment(
      {
        id: 'comment-due',
        threadId: 'thread-due',
        body: 'Do we ship the migration on Thursday?',
        authorId: 'nour',
        mentionedUserIds: [ownerActorId()],
      },
      { now: now - 1_000 },
    )
    await H.settings.PUT(
      req(`notifications/digest/settings?workspaceId=${workspace.id}`, 'PUT', {
        frequency: 'daily',
      }),
    )

    const first = await (
      await H.due.POST(req(`notifications/digest/due?workspaceId=${workspace.id}`, 'POST', {}))
    ).json()
    expect(first.ok).toBe(true)
    expect(first.ran).toBeGreaterThan(0)
    expect(first.results.some((result: { sent: boolean }) => result.sent)).toBe(true)

    // A second sweep the same minute finds the next run has not arrived.
    const second = await (
      await H.due.POST(req(`notifications/digest/due?workspaceId=${workspace.id}`, 'POST', {}))
    ).json()
    expect(second.results.some((result: { sent: boolean }) => result.sent)).toBe(false)
  })
})
