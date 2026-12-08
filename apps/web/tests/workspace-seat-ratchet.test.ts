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
 * this comment exists to prevent. At 45e7c688 the list holds 32 entries, in three kinds worth
 * different amounts:
 *
 * - Proved live (2). A real key, pinned to another workspace, drove the route and read the other
 *   workspace's row before the fix. Each carries the PR in its `removedBy`.
 * - Pin-only (15). `requireDeckInWorkspace(deckId, principal.workspaceId)` - or `deckExists`, the
 *   same comparison under another name - compares the row's workspace against the caller's **label**.
 *   That refuses a key pinned elsewhere, but it never asks for a seat, so it does not cover a
 *   session whose workspace label outlived the member row that made it a seat. `writeScope` re-reads
 *   the seat; `principal.workspaceId` is what the session was minted with.
 * - Unread (15). No probe has been run on any of them. They may be reachable cross-tenant, or guarded
 *   by a shape the scanner does not recognise, or they may name a workspace in the request and check
 *   membership by some other means. Until each one is read, the count says only that that many
 *   handlers look alike to a regex.
 *
 * A fourth group is deliberately not in this file: 22 handlers on main are the pin-only shape and
 * were not in the aecc9ac32 baseline, so they are fresh and the ratchet is red on them. They stay
 * fresh until they are fixed - putting them in the baseline would take the ratchet from red to green
 * by renaming the gap. #7625 carries the list and the fix shape.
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
import { PIN_ONLY, scanSeatViolations, scanSeatViolationsDetailed, type Violation } from './helpers/seat-scan'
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

/**
 * The count reads as three shapes, not one number.
 *
 * The header above explains why: a handler that compares a row against the caller's own workspace
 * refuses a key pinned elsewhere but never asks for a seat, and a handler nobody has read may be a
 * hole or may be guarded by a shape the scanner does not know. Those are different amounts of
 * information and the baseline is the only place they are recorded, so they are counted apart:
 *
 * - **pin-only**: the code calls `requireDeckInWorkspace(<id>, principal.workspaceId)`. Read from
 *   the handler body, not from the baseline's prose, so the label cannot drift from the code.
 * - **proved live**: the row names the PR that drove the route with a key pinned to another
 *   workspace and read the refusal - the `removedBy` field carries `#<number>`.
 * - **unread**: everything else, which is the honest description.
 *
 * A row that is both pin-only and carrying a PR is a classification nobody made, and fails here.
 */
it('counts the baseline as three shapes rather than one number', () => {
  const detailed = scanSeatViolationsDetailed(files)
  const pinOnly = new Set(detailed.filter((v) => PIN_ONLY.test(v.block)).map(key))
  const proved = new Set(baseline.filter((e) => /#[0-9]+/.test(e.removedBy ?? '')).map(key))
  const unread = new Set(baseline.filter((e) => !pinOnly.has(key(e)) && !proved.has(key(e))).map(key))
  const split = `${pinOnly.size} pin-only, ${proved.size} proved live, ${unread.size} unread`

  expect(
    pinOnly.size + proved.size + unread.size,
    `the baseline splits as ${split}, against ${baseline.length} entries`,
  ).toBe(baseline.length)
  expect(
    [...pinOnly].filter((k) => proved.has(k)),
    'a pin-only row also names a PR that proved it - classify it one way',
  ).toEqual([])
  expect(
    [...pinOnly].filter((k) => !new Set(baseline.map(key)).has(k)),
    'a pin-only handler is flagged but missing from the baseline, so the split would not add up',
  ).toEqual([])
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

  // A handler that reads the request for something that is not a workspace id, and whose only
  // workspace is the caller's own, is not taking a workspace id from anyone. `ai/feynman/grade`
  // POST is this shape: `readJson(req, feynmanPostSchema)` carries no workspace id, and the handler
  // compares the deck against `principal.workspaceId`. Two independent block-level tests - "reads
  // the request" and "mentions workspaceId" - used to flag it, because two separate lines satisfied
  // both. This is the case that made them one test.
  const ownWorkspaceOnly = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(req, postSchema)',
      '  const deck = decksRepo.find(body.deckId, sameDeckWorkspace(principal.workspaceId))',
      '  return Response.json({ deck })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(ownWorkspaceOnly)).toHaveLength(0)

  // The same handler naming a workspace from the request is still a violation: the narrowing is
  // about where the id comes from, not about which checks the handler happens to call.
  const requestWorkspaceAndOwnPin = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const { workspaceId } = await readJson(req, postSchema)',
      '  const deck = decksRepo.find(workspaceId, sameDeckWorkspace(principal.workspaceId))',
      '  return Response.json({ deck })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanSeatViolations(requestWorkspaceAndOwnPin)).toHaveLength(1)
})
