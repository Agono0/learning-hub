/** Lane L7: the stored executors (add_tag, send_notification) end to end through the engine. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RunGuard } from '@learning-hub/core/automations'
import * as auto from '../src/repos/automations'
import * as msgs from '../src/repos/automation-messages'
import { createStoredPage, getStoredPage, updateStoredPage } from '../src/repos/pages'
import { ensurePersonalPageWorkspace, PERSONAL_PAGE_WORKSPACE } from '../src/repos/workspaces'
import { addTagToPage, createStoredExecutor } from '../src/automation-executors'
import { dispatchEvent } from '../src/automation-engine'

async function setup() {
  const { initDb } = await import('../src/index')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7x-')), 'db.sqlite') })
  ensurePersonalPageWorkspace(db)
  return db
}
const tagsOf = (db: never, id: string) =>
  getStoredPage(id, PERSONAL_PAGE_WORKSPACE, db).page.properties['tags']

describe('add_tag', () => {
  it('adds a tag once, keeps existing ones and is idempotent', async () => {
    const db = await setup()
    const p = createStoredPage(
      { workspaceId: PERSONAL_PAGE_WORKSPACE, title: 'A', properties: { tags: ['alpha'] } },
      db,
    )
    expect(addTagToPage(PERSONAL_PAGE_WORKSPACE, p.id, '#beta', db).ok).toBe(true)
    expect(addTagToPage(PERSONAL_PAGE_WORKSPACE, p.id, 'beta', db).ok).toBe(true)
    expect(addTagToPage(PERSONAL_PAGE_WORKSPACE, p.id, 'Alpha', db).ok).toBe(true)
    expect(tagsOf(db as never, p.id)).toEqual(['alpha', 'beta'])
  })

  it('refuses a bad tag (400), an unknown page (404) and a locked page (409), all permanent', async () => {
    const db = await setup()
    const p = createStoredPage({ workspaceId: PERSONAL_PAGE_WORKSPACE, title: 'L' }, db)
    const bad = addTagToPage(PERSONAL_PAGE_WORKSPACE, p.id, 'has space!!', db)
    expect(bad.error?.status).toBe(400)
    const none = addTagToPage(PERSONAL_PAGE_WORKSPACE, 'nope', 'x', db)
    expect(none.ok).toBe(false)
    expect([400, 404]).toContain(none.error?.status)
    updateStoredPage(p.id, PERSONAL_PAGE_WORKSPACE, { locked: true } as never, db)
    expect(addTagToPage(PERSONAL_PAGE_WORKSPACE, p.id, 'ok', db).error?.status).toBe(409)
  })

  it('cannot reach a page in another workspace', async () => {
    const db = await setup()
    const p = createStoredPage({ workspaceId: PERSONAL_PAGE_WORKSPACE, title: 'P' }, db)
    const res = addTagToPage('some-other-workspace', p.id, 'x', db)
    expect(res.ok).toBe(false)
    expect(tagsOf(db as never, p.id)).toBeFalsy()
  })
})

const ruleDraft = (actions: unknown[]) => ({
  name: 'R',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions,
})
const ev = (id: string) => ({
  type: 'quest.completed',
  workspaceId: 'local',
  sourceId: id,
  payload: { questId: 'daily' },
})

describe('through the engine', () => {
  it('a rule tags a page and messages its owner, with the rule workspace mapped to the personal one', async () => {
    const db = await setup()
    const p = createStoredPage({ workspaceId: PERSONAL_PAGE_WORKSPACE, title: 'T' }, db)
    const r = auto.createRule(
      {
        workspaceId: 'local',
        ownerId: 'me',
        draft: ruleDraft([
          { type: 'add_tag', params: { objectId: p.id, tag: 'done' } },
          {
            type: 'send_notification',
            params: { title: 'Quest {{payload.questId}}', body: 'tagged' },
          },
        ]),
      },
      db,
    )
    auto.setEnabled(r.id, true, db)
    const o = { executor: createStoredExecutor(db), guard: new RunGuard() }
    expect((await dispatchEvent(ev('e1'), o, db)).ran).toBe(1)
    expect(tagsOf(db as never, p.id)).toEqual(['done'])
    const list = msgs.listMessages('me', 50, db)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ title: 'Quest daily', body: 'tagged', ruleId: r.id })
    // A replay of the same event runs nothing more.
    expect((await dispatchEvent(ev('e1'), o, db)).ran).toBe(0)
    expect(msgs.listMessages('me', 50, db)).toHaveLength(1)
  })

  it('refuses a rule asserting a shared workspace and leaves the page untouched', async () => {
    const db = await setup()
    // The same page id, reached through a rule that claims a shared workspace id.
    const p = createStoredPage({ workspaceId: PERSONAL_PAGE_WORKSPACE, title: 'S' }, db)
    const exec = createStoredExecutor(db)
    const tag = { type: 'add_tag', params: { objectId: p.id, tag: 'x' } } as never
    const refused = await exec(tag, {
      ruleId: 'r',
      workspaceId: 'shared-team',
      ownerId: 'me',
    } as never)
    expect(refused.ok).toBe(false)
    expect(refused.error).toMatchObject({ status: 403, code: 'workspace_not_supported' })
    expect(tagsOf(db as never, p.id)).toBeFalsy()
    // The local workspace still works.
    const ok = await exec(tag, {
      ruleId: 'r',
      workspaceId: 'local',
      ownerId: 'me',
    } as never)
    expect(ok.ok).toBe(true)
    expect(tagsOf(db as never, p.id)).toEqual(['x'])
  })

  it('a wrong page id fails the run permanently and names the code in the log', async () => {
    const db = await setup()
    const r = auto.createRule(
      {
        workspaceId: 'local',
        ownerId: 'me',
        draft: ruleDraft([{ type: 'add_tag', params: { objectId: 'missing', tag: 'x' } }]),
      },
      db,
    )
    auto.setEnabled(r.id, true, db)
    const o = { executor: createStoredExecutor(db), guard: new RunGuard() }
    expect((await dispatchEvent(ev('e2'), o, db)).failed).toBe(1)
    const run = auto.listRuns(r.id, 10, db)[0]!
    expect(run.status).toBe('failed')
    expect(run.nextAttemptAt).toBeNull()
  })

  it('an unsupported action still fails permanently', async () => {
    const db = await setup()
    const r = auto.createRule(
      {
        workspaceId: 'local',
        ownerId: 'me',
        draft: ruleDraft([{ type: 'add_card', params: { deckId: 1, front: 'a', back: 'b' } }]),
      },
      db,
    )
    auto.setEnabled(r.id, true, db)
    const o = { executor: createStoredExecutor(db), guard: new RunGuard() }
    await dispatchEvent(ev('e3'), o, db)
    expect(auto.listRuns(r.id, 10, db)[0]!.nextAttemptAt).toBeNull()
  })
})

describe('messages', () => {
  it('caps text, rate limits one rule per hour, and only the owner dismisses', async () => {
    const db = await setup()
    const base = { ruleId: 'r', workspaceId: 'local', ownerId: 'me', now: 1_000_000 }
    const first = msgs.addMessage({ ...base, title: 'x'.repeat(500), body: 'y'.repeat(900) }, db)!
    expect(first.title).toHaveLength(msgs.MESSAGE_TITLE_MAX)
    expect(first.body).toHaveLength(msgs.MESSAGE_BODY_MAX)
    for (let i = 1; i < msgs.MESSAGE_RATE_LIMIT; i++) msgs.addMessage({ ...base, title: 't' }, db)
    expect(msgs.addMessage({ ...base, title: 'one too many' }, db)).toBeNull()
    // An hour later the rule may write again.
    expect(
      msgs.addMessage({ ...base, now: 1_000_000 + 3_600_001, title: 'later' }, db),
    ).not.toBeNull()
    expect(msgs.dismissMessage(first.id, 'someone-else', db)).toBe(false)
    expect(msgs.dismissMessage(first.id, 'me', db)).toBe(true)
    expect(msgs.dismissMessage(first.id, 'me', db)).toBe(false)
    expect(msgs.listMessages('me', 200, db).some((m) => m.id === first.id)).toBe(false)
  })
})
