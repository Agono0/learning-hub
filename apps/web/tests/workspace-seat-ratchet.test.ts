/**
 * The ratchet: no handler takes a workspace id from the request without passing it to something
 * that proves the caller belongs to that workspace.
 *
 * Thirty-four handlers reached main reading a workspace id without a seat check, and none of them
 * was a slip: the rule was not enforced anywhere. A list in a document is enforced by people
 * remembering, so this is the list, executable.
 *
 * Baseline first: the tree as it stands is recorded in `fixtures/workspace-seat-baseline.json`, and
 * the test fails only on a violation that is not in it. A ratchet that cannot land until every old
 * violation is fixed protects nothing. Each entry is a handler to fix and a line to delete from the
 * baseline when it is fixed.
 *
 * Entries key on file and method, not line. A guarded handler that moves down its file is not a new
 * violation, and a check that fires on line shifts is one people re-baseline without reading.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { NOT_A_SEAT_CHECK, scanSeatViolations, type Violation } from './helpers/seat-scan'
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

it('recognises a guard by its name shape, and never by the four names that answer something else', () => {
  // The shapes: a helper whose name states the question the rule asks.
  const byShape = (name: string) => ({
    'demo/route.ts': [
      'export const GET = withRoute(async (req: Request) => {',
      '  const principal = requirePrincipal(req)',
      '  const { workspaceId } = readQuery(req, querySchema)',
      `  ${name}(principal, workspaceId)`,
      '  return Response.json({ ok: true })',
      '})',
      '',
    ].join('\n'),
  })
  expect(scanSeatViolations(byShape('getOwnedThing'))).toHaveLength(0)
  expect(scanSeatViolations(byShape('requireCardInCallerWorkspace'))).toHaveLength(0)

  // The exclusions: every one of these looks like a guard and answers a different question, so a
  // handler that calls one and checks no seat is still a violation. Deleting an exclusion from the
  // list breaks this test rather than quietly widening the rule.
  for (const name of NOT_A_SEAT_CHECK) {
    expect(
      scanSeatViolations(byShape(name.slice(0, -1))),
      `${name} must not discharge the rule`,
    ).toHaveLength(1)
  }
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
