/**
 * A5: an automation event's workspace comes from the event, not from a constant.
 *
 * The bus payloads carry no workspace (`HubEventMap`), so the workspace is read from the row the
 * event names, and only the personal study events answer with the install's own workspace. These
 * cases pin both halves, and the `local` fallback a tree with no workspace row still needs.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { installWorkspaceId, resolveEventWorkspace } from '../src/repos/event-workspace'
import * as hooks from '../src/repos/webhooks'
import { createWorkspace } from '../src/repos/workspace-admin'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'evws-')), 'db.sqlite') })
}

describe('the workspace an automation event belongs to', () => {
  it('takes the workspace the payload carries', async () => {
    const db = await setup()
    expect(resolveEventWorkspace({ workspaceId: 'w2', pageId: 'p1' }, db)).toEqual({
      workspaceId: 'w2',
      from: 'payload',
    })
  })

  it('takes the workspace of the endpoint a webhook event names', async () => {
    const db = await setup()
    const { endpoint } = hooks.createEndpoint(
      { workspaceId: 'w-endpoint', url: 'https://example.test/hook', events: ['review.completed'] },
      db,
    )
    expect(resolveEventWorkspace({ endpointId: endpoint.id }, db)).toEqual({
      workspaceId: 'w-endpoint',
      from: 'row',
    })
  })

  it('answers with the install workspace for a personal event, not a constant', async () => {
    const db = await setup()
    const created = createWorkspace(
      { name: 'Install', creatorId: 'u1', creatorEmail: 'u1@example.test', creatorLanguage: 'en' },
      { db },
    )
    expect(installWorkspaceId(db)).toBe(created.workspaceId)
    expect(resolveEventWorkspace({ cardId: 1, grade: 3 }, db)).toEqual({
      workspaceId: created.workspaceId,
      from: 'install',
    })
  })

  it('falls back to `local` when the tree holds no workspace row', async () => {
    const db = await setup()
    expect(resolveEventWorkspace({ questId: 'daily' }, db)).toEqual({
      workspaceId: 'local',
      from: 'install',
    })
  })

  it('falls back to the install when the endpoint the event names is gone', async () => {
    const db = await setup()
    expect(resolveEventWorkspace({ endpointId: 'evt-gone' }, db)).toEqual({
      workspaceId: 'local',
      from: 'install',
    })
  })
})
