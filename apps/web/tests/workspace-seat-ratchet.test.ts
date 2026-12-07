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
 * and asking for no seat in it. It is not a count of exploits, and reading it as one is the mistake
 * this comment exists to prevent. Three kinds of entry sit in the list and they are worth different
 * amounts:
 *
 * - Fixed, and proved live. A real key, pinned to another workspace, drove the route and read the
 *   other workspace's row before the fix: `cards/[id]` PATCH (200, and it rewrote the content),
 *   `capture/items/[id]/accept` POST (200), `decks/[id]/reset-settings` GET and POST (200). Each
 *   carries a PR with the before and the after.
 * - Pin-only. `requireDeckInWorkspace(deckId, principal.workspaceId)` compares the row's workspace
 *   against the caller's pin. That refuses a key pinned elsewhere, but it never asks for a seat, so
 *   it does not cover a session whose workspace label and seat disagree. Eight entries, all in the
 *   deck family.
 * - Unclassified. The other forty-one. No probe has been run on any of them. They may be reachable
 *   cross-tenant, or guarded by a shape the scanner does not recognise - it has learned
 *   `requireVaultHistoryScope` by name, and that is the only helper it recognises for this rule - or
 *   they may name a workspace in the request and check membership by some other means. Until each one
 *   is read, the count says only that that many handlers look alike to a regex.
 *
 *   This paragraph used to say the scanner had also learned `getOwnedForm` and
 *   `requireInstallRowSessionOnly` that way. Neither is recognised: the names are in neither
 *   `SEAT_CHECKS` nor any other shape this scanner knows, and the handlers that call them are rows in
 *   the baseline because of it. A row discharged on the strength of a name that might check a session
 *   rather than a seat is the `requireKeyHolds` mistake, so the rows stay until a probe or a shape
 *   proves them.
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
