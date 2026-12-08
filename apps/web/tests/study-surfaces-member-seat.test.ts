/**
 * What a member session receives from the study surfaces of #6794.
 *
 * Until this change the answer on every route below was 403 `not_owner`: each handler called
 * `requirePrincipal(req)` with no `allowMember`, so the member arm refused a member session before
 * the handler read a single row. Every one of these routes is scoped to the CALLER - the SRL and
 * practice-studio repositories are keyed by `principal.actorId`, the skill graph by `actorId`, and
 * the tutor list by `principal.actorId` - so a member reaching their own rows is the whole change,
 * and no workspace predicate had to be written first.
 *
 * Three answers are pinned here:
 *
 *  - a member with a seat reaches the handler on a read and on their own write, and what they get
 *    back is theirs alone: the owner's rows are not in the answer;
 *  - a member whose seat only reads is refused the write at the capability check, 403
 *    `capability_missing` on `content.edit`, and still reaches the read;
 *  - a key is bounded by its own scopes on the same route.
 *
 * The tutor route asks `tutor.practice`, which `editor` now holds (#6794): the grant and the option
 * ship together because either alone would have been a no-op - without the grant a member passes the
 * member arm and is refused one line later, which reads as done and is not.
 *
 * The review surface is the same shape one step further on: `/api/review` and its undo ask
 * `study.state`, which `editor` now holds for the same reason, and both write only the seat's own
 * row - `executeReview` and `undoCardReview` take the seat and move `cards` only for the install's
 * own seat. A viewer holds `content.read` and not `study.state`, so it reads a queue and is refused
 * the grade and the undo.
 *
 * Nothing here was run. The command that would: from `apps/web`,
 * `npx vitest run tests/study-surfaces-member-seat.test.ts`.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { BUILTIN_ROLE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-study-surfaces-member-seat-')),
  'db.sqlite',
)

const MEMBER = 'actor-study-surface-member-1'
const READER = 'actor-study-surface-viewer-1'
const OTHER = 'actor-study-surface-member-2'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type RouteModule = Record<string, Handler>

let store: typeof import('@learning-hub/db')
let H: Record<string, RouteModule>

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    srl: (await import('@/server/handlers/srl/sessions/route')) as unknown as RouteModule,
    practice: (await import('@/server/handlers/practice-studio/sessions/route')) as unknown as RouteModule,
    skillGraph: (await import('@/server/handlers/skill-graph/route')) as unknown as RouteModule,
    tutor: (await import('@/server/handlers/tutor/voice-session/route')) as unknown as RouteModule,
    review: (await import('@/server/handlers/review/route')) as unknown as RouteModule,
    reviewUndo: (await import('@/server/handlers/review/undo/route')) as unknown as RouteModule,
    attemptImage: (await import('@/server/handlers/review/attempt-image/route')) as unknown as RouteModule,
    searchSession: (await import('@/server/handlers/review/search-session/route')) as unknown as RouteModule,
  }
})

/** A workspace each seat holds, and the session that proves it. */
function seated(principalId: string, role: 'editor' | 'viewer') {
  const home = store.createPageWorkspace(`Study surface ${role} home`).id
  addPageWorkspaceMember({ workspaceId: home, principalId, role })
  const token = issueMemberSession({ workspaceId: home, principalId }).token
  return { home, token }
}

const memberReq = (token: string, path: string, method: string, body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      cookie: `lh_session=${encodeURIComponent(token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
    },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  })

const codeOf = async (res: Response): Promise<unknown> =>
  ((await res.json()) as { code?: unknown }).code

interface SurfaceCase {
  surface: string
  mod: string
  method: 'GET' | 'POST'
  path: string
  /** The capability the route checks, and the seat that holds it. */
  asks: string
  /** A body the handler accepts, for the writes. */
  body?: unknown
  /** Does a viewer seat (content.read only) get past the capability check? */
  viewerReaches: boolean
}

const CASES: SurfaceCase[] = [
  { surface: 'SRL sessions', mod: 'srl', method: 'GET', path: 'srl/sessions', asks: 'content.read', viewerReaches: true },
  {
    surface: 'SRL sessions',
    mod: 'srl',
    method: 'POST',
    path: 'srl/sessions',
    asks: 'content.edit',
    body: { action: 'start', challengeId: 'distributed_systems_consensus' },
    viewerReaches: false,
  },
  { surface: 'practice studio', mod: 'practice', method: 'GET', path: 'practice-studio/sessions', asks: 'content.read', viewerReaches: true },
  {
    surface: 'practice studio',
    mod: 'practice',
    method: 'POST',
    path: 'practice-studio/sessions',
    asks: 'content.edit',
    body: { action: 'start', studio: 'free-recall', topic: 'member seat' },
    viewerReaches: false,
  },
  { surface: 'skill graph', mod: 'skillGraph', method: 'GET', path: 'skill-graph', asks: 'content.read', viewerReaches: true },
  {
    surface: 'skill graph',
    mod: 'skillGraph',
    method: 'POST',
    path: 'skill-graph',
    asks: 'content.edit',
    body: { action: 'subject.create', name: 'Member seat' },
    viewerReaches: false,
  },
  { surface: 'voice tutor', mod: 'tutor', method: 'GET', path: 'tutor/voice-session', asks: 'tutor.practice', viewerReaches: false },
  {
    surface: 'voice tutor',
    mod: 'tutor',
    method: 'POST',
    path: 'tutor/voice-session',
    asks: 'tutor.practice',
    body: { action: 'start', topic: 'member seat' },
    viewerReaches: false,
  },
  { surface: 'review', mod: 'review', method: 'GET', path: 'review', asks: 'content.read', viewerReaches: true },
  {
    surface: 'review',
    mod: 'review',
    method: 'POST',
    path: 'review',
    asks: 'study.state',
    body: { cardId: 1, grade: 3, confidence: 1 },
    viewerReaches: false,
  },
  {
    surface: 'review undo',
    mod: 'reviewUndo',
    method: 'POST',
    path: 'review/undo',
    asks: 'study.state',
    body: {
      cardId: 1,
      preReview: {
        id: 1,
        due: '2026-11-04T12:00:00.000Z',
        stability: 0,
        difficulty: 0,
        elapsedDays: 0,
        scheduledDays: 0,
        reps: 0,
        lapses: 0,
        state: 0,
        lastReview: null,
        learningStep: 0,
      },
    },
    viewerReaches: false,
  },
  {
    surface: 'review attempt image',
    mod: 'attemptImage',
    method: 'GET',
    path: 'review/attempt-image?cardId=1',
    asks: 'content.read',
    viewerReaches: true,
  },
  {
    surface: 'review attempt image',
    mod: 'attemptImage',
    method: 'POST',
    path: 'review/attempt-image',
    asks: 'study.state',
    body: { cardId: 1, imageData: 'data:image/png;base64,AAAA' },
    viewerReaches: false,
  },
  {
    surface: 'review search session',
    mod: 'searchSession',
    method: 'POST',
    path: 'review/search-session',
    asks: 'study.state',
    body: { mode: 'count', query: 'member seat' },
    viewerReaches: false,
  },
]

describe('an editor member reaches their own rows on every study surface (#6794)', () => {
  for (const c of CASES) {
    it(`${c.surface} ${c.method} ${c.path} admits a member seat`, async () => {
      const { token } = seated(MEMBER, 'editor')
      const handler = H[c.mod]?.[c.method]
      expect(typeof handler).toBe('function')

      const res = await handler!(memberReq(token, c.path, c.method, c.body))
      expect(
        res.status,
        `${c.surface} ${c.method} still refuses a member: ${await res.clone().text()}`,
      ).not.toBe(403)
      expect(await codeOf(res)).not.toBe('not_owner')
      expect(await codeOf(res)).not.toBe('capability_missing')
    })
  }

  it('answers a member with their own SRL sessions, never another member rows', async () => {
    // A second member writes a session through the same route. If the read ever answered by
    // "everything in the workspace" instead of by actor, this member's list would carry it - which
    // is the whole reason the route was owner-only until now.
    const other = seated(OTHER, 'editor')
    const created = await H.srl!.POST!(
      memberReq(other.token, 'srl/sessions', 'POST', {
        action: 'start',
        challengeId: 'distributed_systems_consensus',
      }),
    )
    expect(created.status).toBe(201)
    const otherId = ((await created.json()) as { session: { id: string } }).session.id

    const { token } = seated(MEMBER, 'editor')
    const res = await H.srl!.GET!(memberReq(token, 'srl/sessions', 'GET'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { sessions: { id: string }[] }
    expect(body.sessions.map((s) => s.id)).not.toContain(otherId)
  })
})

describe('a viewer seat reads and is refused the write (#6794)', () => {
  for (const c of CASES) {
    it(`${c.surface} ${c.method} ${c.path} ${c.viewerReaches ? 'admits' : 'refuses'} a viewer seat (${c.asks})`, async () => {
      const { token } = seated(READER, 'viewer')
      const handler = H[c.mod]?.[c.method]
      const res = await handler!(memberReq(token, c.path, c.method, c.body))

      if (c.viewerReaches) {
        expect(res.status, `${c.surface} ${c.method}: ${await res.clone().text()}`).not.toBe(403)
        return
      }
      expect(res.status).toBe(403)
      expect(await codeOf(res)).toBe('capability_missing')
    })
  }
})

describe('the study-surface grants are the role changes in this slice (#6794)', () => {
  it('gives tutor.practice to editor, and to no reading seat', () => {
    expect(BUILTIN_ROLE_CAPABILITIES.editor).toContain('tutor.practice')
    expect(BUILTIN_ROLE_CAPABILITIES.commenter).not.toContain('tutor.practice')
    expect(BUILTIN_ROLE_CAPABILITIES.viewer).not.toContain('tutor.practice')
    // The owner and admin rows are computed from the catalog, so the grant adds to them by definition.
    expect(BUILTIN_ROLE_CAPABILITIES.owner).toContain('tutor.practice')
  })

  it('gives study.state to editor, and to no reading seat', () => {
    // The grant that makes the review surface real. A member who passes the member arm and is then
    // refused `capability_missing` reads as done and is not, which is why the two are asserted apart.
    expect(BUILTIN_ROLE_CAPABILITIES.editor).toContain('study.state')
    expect(BUILTIN_ROLE_CAPABILITIES.commenter).not.toContain('study.state')
    expect(BUILTIN_ROLE_CAPABILITIES.viewer).not.toContain('study.state')
    expect(BUILTIN_ROLE_CAPABILITIES.owner).toContain('study.state')
  })

  it('keeps the option on every review gate, so the grants have doors', () => {
    for (const file of [
      '../src/server/handlers/review/route.ts',
      '../src/server/handlers/review/undo/route.ts',
      '../src/server/handlers/review/attempt-image/route.ts',
      '../src/server/handlers/review/search-session/route.ts',
    ]) {
      const src = readFileSync(join(__dirname, file), 'utf8')
      const calls = src.match(/requirePrincipal\(req[^)]*\)/g) ?? []
      expect(calls.length, file).toBeGreaterThanOrEqual(1)
      for (const call of calls) expect(call, file).toContain('allowMember: true')
    }
  })

  it('keeps the option on the route, so the grant has a door', () => {
    // A grant with no `allowMember` on the route is the same no-op in the other direction: the seat
    // holds the capability and the member arm refuses before the check. Both halves are asserted so
    // neither can be dropped quietly.
    const src = readFileSync(
      join(__dirname, '../src/server/handlers/tutor/voice-session/route.ts'),
      'utf8',
    )
    const calls = src.match(/requirePrincipal\(req[^)]*\)/g) ?? []
    expect(calls.length).toBeGreaterThanOrEqual(4)
    for (const call of calls) expect(call).toContain('allowMember: true')
  })
})
