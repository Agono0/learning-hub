/**
 * The seat refusal on the remaining `pageScope` routes (#5172).
 *
 * Batch 8 of the refusal sweep. The tail after the directory batches was grouped by guard rather
 * than by directory, and this is the `pageScope` group: eleven routes outside the `pages`, `graph`,
 * `vault`, `links` and `templates` directories that resolve their workspace through
 * `pageScope` (`apps/web/src/server/handlers/pages/route.ts:91`), which calls
 * `requireWorkspaceMember` (`apps/web/src/lib/auth.ts:268`) and refuses 403 `wrong_workspace` at
 * `:276-277`.
 *
 * Two shapes inside the group, and each case names its own:
 *
 * - **seat check decides** (7): `bookmarks/groups`, `bookmarks/groups/[id]`, `home/landing`,
 *   `home/layout`, `note-properties/[id]`, `resurface/notes`, `share/bulk` pass `allowMember: true`
 *   (some before `pageScope`, some after), so the member arm lets them through and the seat check is
 *   what refuses.
 * - **member arm refuses first** (4): `blocks/[id]`, `note-templates/[id]`,
 *   `notifications/digest/due` and `settings/history` call `requirePrincipal` without `allowMember`
 *   before `pageScope`, so a member session is refused 403 `not_owner` at `lib/auth.ts:163` and the
 *   seat check is unreachable on those four.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/pagescope-seat-refusals.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-pagescope-seat-refusals-')),
  'db.sqlite',
)

const MEMBER = 'actor-pagescope-seat-refusal-1'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    blocks: (await import('@/server/handlers/blocks/[id]/route')) as unknown as RouteModule,
    bookmarkGroups: (await import('@/server/handlers/bookmarks/groups/route')) as unknown as RouteModule,
    bookmarkGroup: (await import('@/server/handlers/bookmarks/groups/[id]/route')) as unknown as RouteModule,
    homeLanding: (await import('@/server/handlers/home/landing/route')) as unknown as RouteModule,
    homeLayout: (await import('@/server/handlers/home/layout/route')) as unknown as RouteModule,
    noteProperties: (await import('@/server/handlers/note-properties/[id]/route')) as unknown as RouteModule,
    noteTemplates: (await import('@/server/handlers/note-templates/[id]/route')) as unknown as RouteModule,
    digestDue: (await import('@/server/handlers/notifications/digest/due/route')) as unknown as RouteModule,
    resurface: (await import('@/server/handlers/resurface/notes/route')) as unknown as RouteModule,
    settingsHistory: (await import('@/server/handlers/settings/history/route')) as unknown as RouteModule,
    shareBulk: (await import('@/server/handlers/share/bulk/route')) as unknown as RouteModule,
  }
})

function twoWorkspaces() {
  const home = store.createPageWorkspace('PageScope seat home').id
  const other = store.createPageWorkspace('PageScope seat other').id
  addPageWorkspaceMember({ workspaceId: home, principalId: MEMBER, role: 'editor' })
  const token = issueMemberSession({ workspaceId: home, principalId: MEMBER }).token
  return { other, token }
}

const memberReq = (token: string, path: string, method: string) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    },
    body: method === 'GET' ? undefined : '{}',
  })

const codeOf = async (res: Response): Promise<unknown> =>
  ((await res.json()) as { code?: unknown }).code

const ROW = 'pagescope-probe-1'

interface SeatCase {
  route: string
  mod: string
  method: string
  path: string
  params?: Record<string, string>
  code: string
  guard: string
}

const CASES: SeatCase[] = [
  { route: '/api/blocks/[id]', mod: 'blocks', method: 'PATCH', path: `blocks/${ROW}`, params: { id: ROW }, code: 'not_owner', guard: 'requirePrincipal without allowMember, blocks/[id]/route.ts:39, before pageScope at :41' },
  { route: '/api/bookmarks/groups', mod: 'bookmarkGroups', method: 'POST', path: 'bookmarks/groups', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, bookmarks/groups/route.ts:22' },
  { route: '/api/bookmarks/groups/[id]', mod: 'bookmarkGroup', method: 'DELETE', path: `bookmarks/groups/${ROW}`, params: { id: ROW }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, bookmarks/groups/[id]/route.ts:22' },
  { route: '/api/home/landing', mod: 'homeLanding', method: 'GET', path: 'home/landing', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, home/landing/route.ts:23' },
  { route: '/api/home/layout', mod: 'homeLayout', method: 'GET', path: 'home/layout', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, home/layout/route.ts:57' },
  { route: '/api/note-properties/[id]', mod: 'noteProperties', method: 'GET', path: `note-properties/${ROW}`, params: { id: ROW }, code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, note-properties/[id]/route.ts:54' },
  { route: '/api/note-templates/[id]', mod: 'noteTemplates', method: 'GET', path: `note-templates/${ROW}`, params: { id: ROW }, code: 'not_owner', guard: 'requirePrincipal without allowMember, note-templates/[id]/route.ts:36, before pageScope at :39' },
  { route: '/api/notifications/digest/due', mod: 'digestDue', method: 'POST', path: 'notifications/digest/due', code: 'not_owner', guard: 'requirePrincipal without allowMember, notifications/digest/due/route.ts:27, before pageScope at :28' },
  { route: '/api/resurface/notes', mod: 'resurface', method: 'GET', path: 'resurface/notes', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, resurface/notes/route.ts:71' },
  { route: '/api/settings/history', mod: 'settingsHistory', method: 'GET', path: 'settings/history', code: 'not_owner', guard: 'requirePrincipal without allowMember, settings/history/route.ts:58, before pageScope at :59' },
  { route: '/api/share/bulk', mod: 'shareBulk', method: 'POST', path: 'share/bulk', code: 'wrong_workspace', guard: 'requireWorkspaceMember through pageScope, share/bulk/route.ts:54' },
]

describe('a member naming a workspace they hold no seat in (#5172, pageScope group)', () => {
  for (const c of CASES) {
    it(`${c.route} answers 403 ${c.code}`, async () => {
      const { other, token } = twoWorkspaces()
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, `${c.path}?workspaceId=${other}`, c.method), {
        params: Promise.resolve(c.params ?? {}),
      })

      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe(c.code)
    })
  }
})
