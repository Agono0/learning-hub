/**
 * Every admin method refuses a key that does not hold the capability it needs (#4958).
 *
 * The sweep behind #4958 found two shapes: routes with no capability check at all, and routes whose
 * check reads the caller's member row and that row's ROLE. A key minted by the owner carries the
 * owner's role whatever scopes it was issued with (`packages/core/src/auth/principal.ts:223`), so
 * the second shape always passes for a key, and every suite that only used the owner's session - which
 * holds `*` - could not tell the two apart from a correct check.
 *
 * This file is the mechanism that stops the next one:
 *
 * 1. DRIVEN lists every admin method that must refuse a real `page:read` key, with the side effect
 *    asserted unchanged where the route writes. A refusal after the write is not a fix.
 * 2. NOT_COVERED names every other admin route file with the reason it is not here yet. The
 *    completeness test walks the admin directory and fails if a route file is in neither list, so a
 *    new route cannot slip in silently.
 * 3. The owner's own session drives two of them as the negative control, so a route that refuses
 *    everybody cannot pass by accident.
 *
 * The key is minted for real (`mintRestrictedKey`): the refusal is the route refusing a credential
 * the app issued, not a stub standing in for authentication.
 */
import { mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-console-')), 'test.db')

const ORIGIN = 'http://localhost'
const SECOND = 'member-fixture-second'
const SUSPENDED = 'member-fixture-suspended'
const SUSPENDED_AT = '2026-11-01T09:00:00.000Z'

interface Ctx {
  workspaceId: string
  ownerMemberId: string
  keyHeaders: Record<string, string>
}

interface Row {
  /** The route id the completeness test matches against the admin directory. */
  id: string
  method: string
  run: (c: Ctx) => Promise<Response>
  /** What the route would change if it went through; compared before and after the refusal. */
  untouched?: () => unknown
}

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let workspaceId: string
let ownerMemberId: string

const memberRow = (id: string) =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === id)

const bundleRows = () =>
  store
    .getDb()
    .select()
    .from(store.exportBundles)
    .all()
    .filter((row) => row.workspaceId === workspaceId).length

const workspaceName = () =>
  store
    .getDb()
    .select()
    .from(store.workspaces)
    .all()
    .find((row) => row.id === workspaceId)?.name

/** Every audit row in the workspace; an export appends one (`audit.exported`, AEX-003). */
const auditRows = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceAuditLog)
    .all()
    .filter((row) => row.workspaceId === workspaceId).length

const settingValue = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceSettings)
    .all()
    .find((row) => row.workspaceId === workspaceId && row.key === 'defaultLanguage')?.value

const roleCount = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceRoles)
    .all()
    .filter((row) => row.workspaceId === workspaceId).length

/** Saved audit filters on the owner's own seat; a refused save adds none (PRM-045 rule 5). */
const savedFilterCount = () =>
  store
    .getDb()
    .select()
    .from(store.auditSavedFilters)
    .all()
    .filter((row) => row.workspaceId === workspaceId && row.principalId === ownerMemberId).length

const req = (c: Ctx, path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...c.keyHeaders, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const params = (id: string) => ({ params: Promise.resolve({ id }) })

const DRIVEN: Row[] = [
  {
    id: 'admin/members/role',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/members/role/route')
      return m.POST(req(c, '/api/admin/members/role', 'POST', {
        workspaceId: c.workspaceId,
        memberId: SECOND,
        newRole: 'admin',
      }))
    },
    untouched: () => memberRow(SECOND)?.role,
  },
  {
    id: 'admin/members/remove',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/members/remove/route')
      return m.POST(req(c, '/api/admin/members/remove', 'POST', {
        workspaceId: c.workspaceId,
        memberId: SECOND,
        branch: 'archive',
      }))
    },
    untouched: () => memberRow(SECOND)?.state,
  },
  {
    id: 'admin/ownership/transfer',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/ownership/transfer/route')
      return m.POST(req(c, '/api/admin/ownership/transfer', 'POST', {
        workspaceId: c.workspaceId,
        actorId: ownerMemberId,
        newOwnerId: SECOND,
        oldOwnerNewRole: 'admin',
      }))
    },
    untouched: () => [memberRow(ownerMemberId)?.role, memberRow(SECOND)?.role],
  },
  {
    id: 'admin/members/deactivate',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/members/deactivate/route')
      return m.POST(req(c, '/api/admin/members/deactivate', 'POST', {
        workspaceId: c.workspaceId,
        memberId: SECOND,
      }))
    },
    untouched: () => memberRow(SECOND)?.state,
  },
  {
    id: 'admin/members/reactivate',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/members/reactivate/route')
      return m.POST(req(c, '/api/admin/members/reactivate', 'POST', {
        workspaceId: c.workspaceId,
        memberId: SUSPENDED,
      }))
    },
    untouched: () => memberRow(SUSPENDED)?.state,
  },
  {
    id: 'admin/export-bundles',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-bundles/route')
      return m.GET(
        req(
          c,
          `/api/admin/export-bundles?workspaceId=${c.workspaceId}&actorId=${ownerMemberId}`,
        ),
      )
    },
  },
  {
    id: 'admin/export-bundles',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-bundles/route')
      return m.POST(req(c, '/api/admin/export-bundles', 'POST', {
        workspaceId: c.workspaceId,
        actorId: ownerMemberId,
      }))
    },
    untouched: () => bundleRows(),
  },
  {
    id: 'admin/export-bundles/[id]',
    method: 'PATCH',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-bundles/[id]/route')
      return m.PATCH(
        req(c, '/api/admin/export-bundles/bundle-fixture', 'PATCH', {
          workspaceId: c.workspaceId,
          actorId: ownerMemberId,
          pinned: true,
        }),
        params('bundle-fixture'),
      )
    },
  },
  {
    id: 'admin/export-bundles/[id]/download',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-bundles/[id]/download/route')
      return m.GET(
        req(
          c,
          `/api/admin/export-bundles/bundle-fixture/download?workspaceId=${c.workspaceId}&actorId=${ownerMemberId}`,
        ),
        params('bundle-fixture'),
      )
    },
  },
  {
    id: 'admin/export-schedule',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-schedule/route')
      return m.GET(
        req(c, `/api/admin/export-schedule?workspaceId=${c.workspaceId}&actorId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/export-schedule',
    method: 'PUT',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-schedule/route')
      return m.PUT(req(c, '/api/admin/export-schedule', 'PUT', {
        workspaceId: c.workspaceId,
        actorId: ownerMemberId,
        cadence: 'weekly',
        weekday: 1,
        hour: 3,
        timeZone: 'Africa/Cairo',
      }))
    },
  },
  {
    id: 'admin/export-schedule',
    method: 'DELETE',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-schedule/route')
      return m.DELETE(
        req(c, `/api/admin/export-schedule?workspaceId=${c.workspaceId}&actorId=${ownerMemberId}`, 'DELETE'),
      )
    },
  },
  {
    id: 'admin/members-export',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/members-export/route')
      return m.GET(
        req(c, `/api/admin/members-export?workspaceId=${c.workspaceId}&actorId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/audit/summary',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/summary/route')
      return m.GET(
        req(
          c,
          `/api/admin/audit/summary?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`,
        ),
      )
    },
  },
  {
    id: 'admin/audit/verify',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/verify/route')
      return m.POST(
        req(c, '/api/admin/audit/verify', 'POST', {
          workspaceId: c.workspaceId,
          viewerMemberId: ownerMemberId,
        }),
      )
    },
  },
  {
    id: 'admin/flags',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/flags/route')
      return m.GET(req(c, `/api/admin/flags?workspaceId=${c.workspaceId}`))
    },
  },
  {
    id: 'admin/audit',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/route')
      return m.GET(req(c, `/api/admin/audit?workspaceId=${c.workspaceId}`))
    },
  },
  {
    id: 'admin/audit-export',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit-export/route')
      return m.GET(req(c, `/api/admin/audit-export?workspaceId=${c.workspaceId}`))
    },
  },
  {
    id: 'admin/audit-export',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit-export/route')
      return m.POST(
        req(c, '/api/admin/audit-export', 'POST', {
          workspaceId: c.workspaceId,
          actorId: ownerMemberId,
          from: '2026-11-01',
          to: '2026-12-01',
        }),
      )
    },
    untouched: () => auditRows(),
  },
  {
    id: 'admin/workspace/identity',
    method: 'PATCH',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/workspace/identity/route')
      return m.PATCH(
        req(c, `/api/admin/workspace/identity?workspaceId=${c.workspaceId}`, 'PATCH', {
          name: 'Refused rename',
        }),
      )
    },
    untouched: () => workspaceName(),
  },
  {
    id: 'admin/settings',
    method: 'PATCH',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/settings/route')
      return m.PATCH(
        req(c, '/api/admin/settings', 'PATCH', {
          workspaceId: c.workspaceId,
          key: 'defaultLanguage',
          value: 'ar',
        }),
      )
    },
    untouched: () => settingValue(),
  },
  {
    // The two admin reads are owner-only (#3196 row 2, the maintainer's ruling): the session check
    // refuses a member before any seat lookup, and this is the line that refuses a key.
    id: 'admin/settings',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/settings/route')
      return m.GET(req(c, `/api/admin/settings?workspaceId=${c.workspaceId}`))
    },
  },
  {
    id: 'admin/roles',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/roles/route')
      return m.GET(req(c, `/api/admin/roles?workspaceId=${c.workspaceId}`))
    },
  },
  {
    id: 'admin/roles',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/roles/route')
      return m.POST(
        req(c, '/api/admin/roles', 'POST', {
          workspaceId: c.workspaceId,
          actorId: ownerMemberId,
          name: 'Refused role',
          baseRole: 'member',
          capabilities: [],
        }),
      )
    },
    untouched: () => roleCount(),
  },
  {
    id: 'admin/audit/filters',
    method: 'POST',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/filters/route')
      return m.POST(
        req(c, '/api/admin/audit/filters', 'POST', {
          workspaceId: c.workspaceId,
          name: 'Refused filter',
          filter: { action: 'delete' },
        }),
      )
    },
    untouched: () => savedFilterCount(),
  },
  {
    id: 'admin/audit/export',
    method: 'GET',
    // The export writes `audit.exported` into the log before it returns the file, so the refusal
    // has to leave the log as it was, not only answer 403.
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/export/route')
      return m.GET(req(c, `/api/admin/audit/export?workspaceId=${c.workspaceId}&format=json`))
    },
    untouched: () => auditRows(),
  },
  {
    id: 'admin/audit/retention',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/audit/retention/route')
      return m.GET(
        req(c, `/api/admin/audit/retention?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/export-context',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/export-context/route')
      return m.GET(
        req(c, `/api/admin/export-context?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/workspaces',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/workspaces/route')
      return m.GET(
        req(c, `/api/admin/workspaces?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/compliance',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/compliance/route')
      return m.GET(
        req(c, `/api/admin/compliance?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/agreements',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/agreements/route')
      return m.GET(
        req(c, `/api/admin/agreements?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/limit-warnings',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/limit-warnings/route')
      return m.GET(
        req(c, `/api/admin/limit-warnings?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/workspace-rules',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/workspace-rules/route')
      return m.GET(
        req(c, `/api/admin/workspace-rules?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/health',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/health/route')
      return m.GET(
        req(c, `/api/admin/health?workspaceId=${c.workspaceId}&viewerMemberId=${ownerMemberId}`),
      )
    },
  },
  {
    id: 'admin/storage',
    method: 'GET',
    run: async (c) => {
      const m = await import('@/server/handlers/admin/storage/route')
      return m.GET(req(c, `/api/admin/storage?workspaceId=${c.workspaceId}`))
    },
  },
]

/**
 * Every admin route file that is not driven above, with the reason. The completeness test below
 * fails when a route file is in neither this map nor DRIVEN, so a new route has to be added here on
 * purpose, with its reason, before it can land.
 */
const NOT_COVERED: Readonly<Record<string, string>> = {
  'admin/invite-mail': 'covered by admin-member-invite-capability.test.ts',
  'admin/invite-mail/events':
    'not principal-authenticated: shared-secret header, 503 when unset and 401 when wrong (driven, held in #4829)',
  'admin/members': 'covered by admin-member-invite-capability.test.ts',
  'admin/members/import': 'covered by admin-member-invite-capability.test.ts',
  'admin/members/import/commit': 'covered by admin-member-invite-capability.test.ts',
  'admin/restore-points': 'covered by backup-safety-restore-capability.test.ts',
  'admin/runtime': 'open, needs a capability name: #4957 — the handler asks for none at all',
  'admin/settings': 'gate in review: #4952 / PR #4953 — add the row when it lands',
  'admin/workspace-rules': 'not yet driven: no fixture written',
  'admin/workspace/delete': 'covered by admin-danger-delete-steps-capability.test.ts',
  'admin/workspace/delete/cancel': 'covered by admin-danger-delete-steps-capability.test.ts',
  'admin/workspace/delete/confirm': 'covered by admin-danger-delete-steps-capability.test.ts',
}

/**
 * Methods on a route that already has a driven row, which no row covers yet (#5224).
 *
 * These were invisible before the guard was keyed on the pair: `driven.has(id)` was satisfied by the
 * route's first row, so a second method could go undriven with the completeness test still green.
 * Nine methods sat that way. They are named here, one pair each, so the gap is countable instead of
 * silent, and the guard still fails the moment a tenth appears. Each one is owed a refusal row; this
 * map is bookkeeping, not coverage.
 */
const NOT_COVERED_METHODS: Readonly<Record<string, string>> = {
  'POST admin/agreements': 'undriven: the route has a driven GET, its POST has no refusal row (#5224)',
  'GET admin/audit/filters': 'undriven: the route has a driven POST, its GET has no refusal row (#5224)',
  'DELETE admin/audit/filters':
    'undriven: the route has a driven POST, its DELETE has no refusal row (#5224)',
  'POST admin/audit/retention':
    'undriven: the route has a driven GET, its POST has no refusal row (#5224)',
  'PATCH admin/flags': 'undriven: the route has a driven GET, its PATCH has no refusal row (#5224)',
  'POST admin/limit-warnings':
    'undriven: the route has a driven GET, its POST has no refusal row (#5224)',
  'POST admin/workspace-rules':
    'undriven: the route has a driven GET, its POST has no refusal row (#5224)',
}

const adminDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'server', 'handlers', 'admin')

function adminRouteIds(dir = adminDir, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) adminRouteIds(full, out)
    else if (entry === 'route.ts') out.push(relative(join(adminDir, '..'), dir).split(sep).join('/'))
  }
  return out
}

/**
 * The methods each admin route file actually exports, as `<METHOD> <id>` pairs (#5224).
 *
 * The table below is a row per method, so one route can appear more than once (`admin/audit-export`
 * has GET and POST). Keying the completeness guard on the id alone let a second method vanish with
 * the guard still green: `driven.has(id)` was satisfied by the first row, and the assertion the
 * second row carried disappeared without a failure. A pair cannot be satisfied twice.
 */
function adminRouteMethods(dir = adminDir, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      adminRouteMethods(full, out)
      continue
    }
    if (entry !== 'route.ts') continue
    const id = relative(join(adminDir, '..'), dir).split(sep).join('/')
    const source = readFileSync(full, 'utf8')
    const exported = new Set(
      [...source.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g)].map(
        (m) => m[1]!,
      ),
    )
    for (const method of exported) out.push(`${method} ${id}`)
  }
  return out
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Admin console refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // The storage row reads the workspace's pages, and a tenant made by `createWorkspace` holds no
  // `page_workspaces` row until it has pages, so the read answers 404 (#5234). The owner's own
  // console has one, and this row is about the capability gate rather than about that 404, so the
  // fixture gives the workspace the row a real one has.
  store
    .getDb()
    .insert(store.pageWorkspaces)
    .values({ id: workspaceId, name: 'Admin console refusals', createdAt: Date.now() })
    .run()
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values([
      {
        id: SECOND,
        workspaceId,
        email: 'second@example.test',
        displayName: 'Second Member',
        role: 'member',
        state: 'active',
        actorId: 'actor-fixture-second',
      },
      {
        id: SUSPENDED,
        workspaceId,
        email: 'suspended@example.test',
        displayName: 'Suspended Member',
        role: 'member',
        state: 'suspended',
        actorId: 'actor-fixture-suspended',
        deactivatedAt: SUSPENDED_AT,
        deactivatedBy: 'member-fixture-actor',
      },
    ])
    .run()
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
})

describe('every admin route file is accounted for', () => {
  it('drives it here, or names it with a reason', () => {
    // A row is one method, so the guard is keyed on the pair. With the id alone, a second method on
    // a route was covered by the first row and could be deleted with the guard still green (#5224).
    const driven = new Set(DRIVEN.map((row) => `${row.method} ${row.id}`))
    const unaccounted = adminRouteMethods().filter((pair) => {
      const id = pair.slice(pair.indexOf(' ') + 1)
      return !driven.has(pair) && !NOT_COVERED[id] && !NOT_COVERED_METHODS[pair]
    })
    expect(unaccounted).toEqual([])
  })
})

describe('a key holding only page:read', () => {
  for (const row of DRIVEN) {
    it(`is refused by ${row.method} /api/${row.id}`, async () => {
      const ctx: Ctx = { workspaceId, ownerMemberId, keyHeaders: key.headers }
      const before = row.untouched?.()
      const res = await row.run(ctx)
      expect(res.status).toBe(403)
      expect(await res.json()).toMatchObject({ code: 'capability_missing' })
      if (row.untouched) expect(row.untouched()).toEqual(before)
    })
  }
})

describe('the owner, whose session holds every capability', () => {
  it('still reaches the console', async () => {
    const roster = await import('@/server/handlers/admin/members-export/route')
    const res = await roster.GET(
      owner.request(
        `/api/admin/members-export?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
        { method: 'GET' },
      ),
    )
    expect(res.status).toBe(200)
    const bundles = await import('@/server/handlers/admin/export-bundles/route')
    const created = await bundles.POST(
      owner.request('/api/admin/export-bundles', {
        method: 'POST',
        json: { workspaceId, actorId: ownerMemberId },
      }),
    )
    expect(created.status).toBe(201)
  })
})

/**
 * The negative control for every read-only row. A refusal row alone cannot tell a gate that asks
 * for the capability from a route that refuses everybody (a wrong path, a body that never parses,
 * a handler that throws first): both answer 403 to the key. The owner's session holds `*`, so the
 * same request through the same `run` must get past the gate. A real key cannot stand in here:
 * no scope in SCOPE_CAPABILITIES carries audit.read, members.* or settings.*, so there is no key that
 * holds these capabilities. Write rows are not repeated as the owner because a success would change
 * the shared fixture (a role, a seat, the owner); the two owner writes above cover that shape.
 */
const OWNER_REACHES: Record<string, number> = {
  // The id names no bundle in this fixture: the owner gets past the gate and the lookup says 404.
  'admin/export-bundles/[id]/download': 404,
  // The fixture's workspace is a tenant with no page-workspace row, and since 4e96b530a this route
  // answers that as the 404 the page read gives it rather than as a 500. The owner still gets past
  // the gate, which is what this row is about; the status after the gate is the route's own answer.
  'admin/storage': 404,
}

describe('the owner session on each read-only row', () => {
  for (const row of DRIVEN.filter((r) => r.method === 'GET')) {
    it(`gets past the gate of GET /api/${row.id}`, async () => {
      const ctx: Ctx = {
        workspaceId,
        ownerMemberId,
        keyHeaders: { cookie: owner.cookie, host: new URL(ORIGIN).host, 'sec-fetch-site': 'same-origin' },
      }
      const res = await row.run(ctx)
      expect(res.status).toBe(OWNER_REACHES[row.id] ?? 200)
    })
  }
})
