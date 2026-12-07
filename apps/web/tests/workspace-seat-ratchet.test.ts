/**
 * The ratchet: no handler takes a workspace id from the request without passing it to something
 * that proves the caller belongs to that workspace.
 *
 * The handlers in the baseline reached main reading a workspace id without a seat check, and none of
 * them was a slip: the rule was not enforced anywhere. A list in a document is enforced by people
 * remembering, so this is the list, executable. The number has moved every time the scanner learned
 * to recognise a guard it had been counting as absent, so it is read from the fixture rather than
 * repeated here, and `measuredAt` says which tree it describes.
 *
 * Baseline first: the tree as it stands is recorded in `fixtures/workspace-seat-baseline.json`, and
 * the test fails only on a violation that is not in it. A ratchet that cannot land until every old
 * violation is fixed protects nothing. Each entry is a handler to fix and a line to delete from the
 * baseline when it is fixed.
 *
 * Entries key on file and method, not line. A guarded handler that moves down its file is not a new
 * violation, and a check that fires on line shifts is one people re-baseline without reading.
 *
 * What the number is not. It counts one thing: handlers the scanner reads as taking a workspace id
 * from the request and asking for no seat in it. It is not a count of exploits, and reading it as one
 * is the mistake this comment exists to prevent.
 *
 * Where the id comes from decides whether a handler is in the list at all. Until this branch the
 * scanner flagged a handler when `workspaceId` appeared anywhere in it, so a route that passed the
 * principal's own workspace to a guard - `requireDeckInWorkspace(body.deckId, principal.workspaceId)`
 * - counted as taking an id from the request. Thirty-four of the fifty-four entries were that: the
 * principal's own id, a row the route resolved (`workspaceId: form.workspaceId`), a literal the route
 * chose, or a value it derived from the principal. The scanner now asks where the id came from, and
 * only an id the caller named is a finding.
 *
 * The twenty that remain are four kinds, and each entry says which in its own `removedBy`:
 *
 * - Three are a missing seat check at the call site: the id the caller named reaches a repo that
 *   takes no principal, so the entry names the repo and the check to add. These are the queue.
 * - Fourteen are no-ops, and the entry records the check that already answers the question - the
 *   repo resolves the caller's seat or scope in the named workspace itself (`sharer(workspaceId,
 *   actorId)` in access-grants, `resolveAuditViewer` in workspace-audit-read, the capability check
 *   against the member the body names in the workspaces family). The scanner cannot see inside a
 *   repo, so the entry stays and says where the check is.
 * - One is a machine webhook authenticated by a shared secret with no principal at all, kept rather
 *   than cleared because the rule has no seat to ask for.
 * - Two are limits of the scanner: an arrow parameter and a local helper's own parameter, which
 *   clearing would need a sharper rule than "a bare workspaceId reaches a call".
 *
 * What the file does guarantee: the number cannot go up silently. A new handler that reads a
 * workspace id and checks no seat fails the test the day it is written.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { scanSeatViolations, type Violation } from './helpers/seat-scan'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const ROOT = join(WEB, 'src/server/handlers')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (name.endsWith('.ts')) out.push(p)
  }
  return out
}

const files = Object.fromEntries(
  walk(ROOT).map((p) => [p.slice(ROOT.length + 1), readFileSync(p, 'utf8')]),
)

type BaselineEntry = { file: string; method: string; removedBy?: string }

/**
 * The baseline carries where it was measured. A count measured on a branch, or on a tree some
 * commits behind main, is not this count: it certifies a shape that does not exist, which is how
 * this file spent an evening saying 18 while main had 20. `measuredAt` is asserted below so it
 * cannot be dropped quietly.
 */
type BaselineFile = {
  measuredAt: { sha: string; date: string; command: string; note?: string }
  entries: BaselineEntry[]
}

const baselineFile: BaselineFile = JSON.parse(
  readFileSync(join(WEB, 'tests/fixtures/workspace-seat-baseline.json'), 'utf8'),
)
const baseline = baselineFile.entries

const key = (v: Violation | BaselineEntry) => `${v.file}:${v.method}`

it('fails on a handler that reads a workspace id and does not check the seat', () => {
  const known = new Set(baseline.map(key))
  const fresh = scanSeatViolations(files).filter((v) => !known.has(key(v)))
  expect(
    fresh.map(key),
    'a handler reads a workspace id from the request without a seat check - pass that id to requireSeat, or to one of the checks listed in helpers/seat-scan.ts',
  ).toEqual([])
})

it('the baseline says which tree it was measured on, and how', () => {
  const { sha, date, command } = baselineFile.measuredAt
  expect(sha, 'name the commit the count was measured at').toMatch(/^[0-9a-f]{7,40}$/)
  expect(date, 'name the date it was measured').toMatch(/^\d{4}-\d{2}-\d{2}$/)
  expect(command.length, 'name the command that measured it').toBeGreaterThan(20)
})

it('the baseline is not stale: every entry still names a handler in the tree', () => {
  const found = new Set(scanSeatViolations(files).map(key))
  const stale = baseline.filter((v) => !found.has(key(v)))
  expect(stale.map(key), 'these are fixed - delete them from the baseline').toEqual([])
})

it('asks where the workspace id came from before flagging the handler', () => {
  // A workspace id the route resolved from a row is not the caller naming a workspace. The share link
  // is the case: the token is the credential and the workspace is the link's own, so there is no seat
  // question to answer. Before this case the scanner flagged it because `workspaceId` appeared in the
  // handler at all, which rewards the wrong shape.
  const rowResolved = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {',
      '  const { token } = await ctx.params',
      '  const resolved = await resolveShareLink(token)',
      '  return Response.json({ workspaceId: resolved.workspaceId, token })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(rowResolved)).toHaveLength(0)

  // A literal the route chose, and an id the block derives from the principal itself.
  const literal = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(req, bodySchema)',
      "  return Response.json({ workspaceId: 'dry-run', ok: body.ok })",
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(literal)).toHaveLength(0)

  const fromThePrincipal = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(req, bodySchema)',
      '  const workspaceId = examDatesWorkspace(principal)',
      '  return Response.json({ workspaceId, ok: body.ok })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(fromThePrincipal)).toHaveLength(0)

  // The same id taken from the query object is the caller's, and the read is not always awaited.
  const fromTheQuery = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  const q = readQuery(req, querySchema)',
      '  return Response.json({ workspaceId: q.workspaceId })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(fromTheQuery)).toHaveLength(1)

  const fromSearch = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      "  const workspaceId = url.searchParams.get('workspaceId') ?? principal.workspaceId",
      '  return Response.json({ workspaceId })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(fromSearch)).toHaveLength(1)
})

it('says what the rule says: flags the unguarded handler, passes the guarded one', () => {
  const bad = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  requirePrincipal(req)',
      '  const { workspaceId } = readQuery(req, querySchema)',
      '  return Response.json({ rules: automationsRepo.listRules(workspaceId) })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(bad)).toHaveLength(1)

  const good = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  const principal = requirePrincipal(req)',
      '  const { workspaceId } = readQuery(req, querySchema)',
      '  requireSeat(principal, workspaceId)',
      '  return Response.json({ rules: automationsRepo.listRules(workspaceId) })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(good)).toHaveLength(0)

  // A self-only read names a workspace to filter by and passes the caller's own member row as the
  // other column, so the named id cannot widen what comes back.
  const selfOnly = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  const principal = requirePrincipal(req, { allowMember: true })',
      '  const { workspaceId } = readQuery(req, querySchema)',
      '  return Response.json(queryWorkspaceAudit({ workspaceId, selfOnly: true }))',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(selfOnly)).toHaveLength(0)

  const pinned = {
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  const { workspaceId } = readQuery(req, querySchema)',
      '  requirePrincipal(req, { workspaceId })',
      '  return Response.json({ rules: automationsRepo.listRules(workspaceId) })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(pinned)).toHaveLength(0)
})
