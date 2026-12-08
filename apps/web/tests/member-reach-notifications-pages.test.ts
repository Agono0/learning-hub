/**
 * The member door on the notification routes and on applying a template to a page.
 *
 * These routes called `requirePrincipal(req)` with no options, so every non-owner session was
 * refused 403 `not_owner` before any capability was read: a member could not read their own
 * notification policy, their own digest, or their own digest settings, and a member holding
 * `content.edit` could not apply a template to a page in their own workspace. The seat checks
 * inside (`pageScope`, `requireKeyHolds`) were never reached, so nothing was decided by them.
 *
 * The door is the only thing changed here: `allowMember` is passed, and the checks behind it are
 * what answer. A member whose role holds the capability gets the route's own answer; the last case
 * is a member who does not hold it, refused on the capability rather than at the door.
 *
 * Every request goes through the real handler with a real session.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-notify-')), 'm.db')

let PREFS: typeof import('../src/server/handlers/notifications/prefs/route')
let DIGEST: typeof import('../src/server/handlers/notifications/digest/route')
let SETTINGS: typeof import('../src/server/handlers/notifications/digest/settings/route')
let ROUTES: typeof import('../src/server/handlers/notifications/routes/route')
let TEMPLATE: typeof import('../src/server/handlers/pages/[id]/apply-template/route')
let member: TestMember
let editor: TestMember

beforeAll(async () => {
  // `viewer` holds `content.read` and `editor` holds `content.edit`, the two capabilities these
  // routes ask for, so neither case passes by accident of an owner session holding `*`.
  member = await makeTestMember({ role: 'viewer' })
  editor = await makeTestMember({ role: 'editor' })
  PREFS = await import('../src/server/handlers/notifications/prefs/route')
  DIGEST = await import('../src/server/handlers/notifications/digest/route')
  SETTINGS = await import('../src/server/handlers/notifications/digest/settings/route')
  ROUTES = await import('../src/server/handlers/notifications/routes/route')
  TEMPLATE = await import('../src/server/handlers/pages/[id]/apply-template/route')
})

const scope = (m: TestMember) => `?workspaceId=${m.workspaceId}`

describe('a member session on the notification routes', () => {
  it('reads their own notification policy', async () => {
    const res = await PREFS.GET(member.request('/api/notifications/prefs'))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('runs the digest for themselves in the workspace they are seated in', async () => {
    const res = await PREFS.POST(
      member.request(`/api/notifications/prefs${scope(member)}`, {
        method: 'POST',
        json: { action: 'run-if-due' },
      }),
    )
    expect(res.status).toBe(200)
  })

  it('reads their own digest', async () => {
    const res = await DIGEST.GET(member.request(`/api/notifications/digest${scope(member)}`))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('runs their own digest', async () => {
    const res = await DIGEST.POST(
      member.request(`/api/notifications/digest${scope(member)}`, {
        method: 'POST',
        json: {},
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { ok: boolean }).ok).toBe(true)
  })

  it('reads and saves their own digest settings', async () => {
    const read = await SETTINGS.GET(
      member.request(`/api/notifications/digest/settings${scope(member)}`),
    )
    expect(read.status).toBe(200)
    const saved = await SETTINGS.PUT(
      member.request(`/api/notifications/digest/settings${scope(member)}`, {
        method: 'PUT',
        json: { frequency: 'daily' },
      }),
    )
    expect(saved.status).toBe(200)
  })
})

describe('a member session on the per-content notification overrides', () => {
  // The rows are keyed by the caller's own actor id on read, write and delete, the shape
  // `/api/preferences` already admits a member for: own data, no capability asked at the door.
  it('sets their own override, and another member does not see it', async () => {
    const set = await ROUTES.PUT(
      editor.request('/api/notifications/routes', {
        method: 'PUT',
        json: { contentKind: 'deck', contentKey: 'deck_member_reach', channel: 'none' },
      }),
    )
    expect(set.status).toBe(200)

    const mine = await ROUTES.GET(editor.request('/api/notifications/routes?contentKind=deck'))
    expect(mine.status).toBe(200)
    const mineBody = (await mine.json()) as { routes: { contentKey: string }[] }
    expect(mineBody.routes.map((r) => r.contentKey)).toContain('deck_member_reach')

    const theirs = await ROUTES.GET(member.request('/api/notifications/routes?contentKind=deck'))
    expect(theirs.status).toBe(200)
    const theirsBody = (await theirs.json()) as { routes: { contentKey: string }[] }
    expect(theirsBody.routes.map((r) => r.contentKey)).not.toContain('deck_member_reach')
  })

  it('clears their own override', async () => {
    const res = await ROUTES.DELETE(
      editor.request('/api/notifications/routes?contentKind=deck&contentKey=deck_member_reach', {
        method: 'DELETE',
      }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { removed: boolean }).removed).toBe(true)
  })

  it('admits a viewer on their own override, and still keyed to them', async () => {
    const set = await ROUTES.PUT(
      member.request('/api/notifications/routes', {
        method: 'PUT',
        json: { contentKind: 'deck', contentKey: 'deck_viewer_own', channel: 'push' },
      }),
    )
    expect(set.status).toBe(200)
    const mine = await ROUTES.GET(member.request('/api/notifications/routes?contentKind=deck'))
    const mineBody = (await mine.json()) as { routes: { contentKey: string }[] }
    expect(mineBody.routes.map((r) => r.contentKey)).toContain('deck_viewer_own')
    const others = await ROUTES.GET(editor.request('/api/notifications/routes?contentKind=deck'))
    const othersBody = (await others.json()) as { routes: { contentKey: string }[] }
    expect(othersBody.routes.map((r) => r.contentKey)).not.toContain('deck_viewer_own')
  })
})

describe('a member session applying a template to a page', () => {
  it('is judged on the page and the seat, not refused at the door', async () => {
    // A page id in the shape the route parses and no such page: the refusal has to come from the
    // page check behind the door (404), which it cannot do if the door refuses first.
    const pageId = `${'0'.repeat(25)}A`
    const res = await TEMPLATE.POST(
      editor.request(`/api/pages/${pageId}/apply-template${scope(editor)}`, {
        method: 'POST',
        json: { templateId: 'tpl_missing', mode: 'insert' },
      }),
      { params: Promise.resolve({ id: pageId }) },
    )
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe('not_found')
  })

  it('refuses a member who does not hold content.edit on the capability', async () => {
    const pageId = `${'0'.repeat(25)}A`
    const res = await TEMPLATE.POST(
      member.request(`/api/pages/${pageId}/apply-template${scope(member)}`, {
        method: 'POST',
        json: { templateId: 'tpl_missing', mode: 'insert' },
      }),
      { params: Promise.resolve({ id: pageId }) },
    )
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
