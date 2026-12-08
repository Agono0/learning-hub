/**
 * The scanner behind `workspace-seat-ratchet.test.ts`: a handler that reads a workspace id from the
 * request must pass it to something that proves the caller belongs to that workspace.
 *
 * Kept as a pure function over a map of file contents so the ratchet can run on the real tree and a
 * unit test can run it on sources written for the case, which is the only way to know the scanner
 * says what the rule says.
 */

/**
 * Calls that answer "does the caller belong to this workspace", and so discharge the rule.
 *
 * Two names that used to be here are deliberately not: `assertMemberClaim(` and
 * `memberIdForActor(`. Neither answers the question the rule asks. `assertMemberClaim(principal,
 * workspaceId, memberId)` compares the member row to `principal.actorId` and returns without checking
 * when the member id is null or unknown; it never reads `principal.workspaceId`, so an owner key
 * pinned to workspace A passes it on workspace B. `memberIdForActor(workspaceId, actorId)` is a
 * lookup that takes no principal at all. A handler may still call either one, but it only discharges
 * the rule when the same method also reaches a workspace-pinned check from this list (#3461).
 */
/**
 * One name is deliberately absent, and the reason is worth keeping here rather than in a review
 * thread: `requireRowInCallerScope(rowWorkspaceId, principal)` (apps/web/src/server/row-workspace.ts,
 * #7623) is a real seat check - it compares the row's workspace against `writeScope(principal)` and
 * so asks for a seat rather than trusting the caller's label. It is not in this list because the
 * joined request-workspace rule cannot see the handlers that call it: a route that addresses a row
 * by its path id reads no workspace id from the request, so it is not flagged with or without the
 * name. If path-id rows are ever brought back into this ratchet, that name becomes mandatory here
 * first, or every handler guarded by it reads as unguarded. Until then the same ground is
 * `check:row-scope`'s (#7560), not this file's.
 */
export const SEAT_CHECKS = [
  'requireSeat(',
  'requireWorkspaceMember(',
  'requireWorkspaceOwner(',
  'requireWorkspaceWriteSeat(',
  'requireRuleWorkspace(',
  'requireEndpointWorkspace(',
  'requirePageAccess(',
  'pageScope(',
  'scopedPage(',
  'scopedWorkspace(',
  'assertSiteWorkspace(',
  'resolveWorkspace(',
  'resolveBillingWorkspace(',
  'boardWorkspace(',
  'loadMemberCapabilities(',
  'courseActor(',
  'authorityRefusal(',
  // Helpers that carry the check in a sibling file. Each was proved by driving the route with a key
  // pinned to another workspace and reading the refusal it returned.
  'databaseScope(',
  'examRequest(',
  'requireSessionPrincipal(',
  // The reading surfaces: `sourcesWorkspace` resolves the one workspace a request acts in (a pin
  // wins, the unpinned owner gets 'local', anyone else is refused), and `sourceFor` answers "may this
  // caller act on this row" from the row's own workspace and their seat there. Both are proved by
  // tests/sources-workspace-scope-api.test.ts, which drives list, open, patch and delete with a key
  // pinned to another workspace and reads the refusal.
  'sourcesWorkspace(',
  'sourceFor(',
  // The vault history family: `requireVaultHistoryScope(req, capability, workspaceId)` resolves the
  // caller's own seat in the named workspace, so a name it does not hold answers 403 rather than an
  // empty list. Proved by tests/vault-history-routes.test.ts, which drives the family with a caller
  // who holds no seat there.
  'requireVaultHistoryScope(',
  // The path-id shape: a deck addressed by its own id has no workspace in the request, so the route
  // asks the row's own workspace for the seat. Proved by
  // tests/decks-reset-settings-workspace-scope.test.ts, which resets another workspace's deck with a
  // key pinned to this one and reads the refusal.
  'requireDeckRowInCallerWorkspace(',
  // The domain join: the address in the body has to be one of the caller's own, proved by
  // tests/domains-join-own-address.test.ts, which posts someone else's address and reads the refusal.
  'requireOwnAddress(',
]

const HANDLER = /^export (?:const|async function) (GET|POST|PATCH|PUT|DELETE)\b/

/**
 * Where a workspace id comes from the request.
 *
 * This used to be two independent block-level tests - "the handler reads the request somewhere" and
 * "the handler mentions workspaceId somewhere" - and two separate lines satisfied both. The case
 * that proved it: `ai/feynman/grade` POST reads its body with `readJson(req, feynmanPostSchema)`,
 * whose schema carries no workspace id, and the only workspace in the handler is the caller's own
 * `sameDeckWorkspace(principal.workspaceId)`. It was a baseline row for months while doing exactly
 * what the rule asks. The rule is about an id read *from the request*, so the read has to be of a
 * workspace id: an identifier bound from one, or one reached through the parsed query, body or
 * params. A handler that reads `limit` and uses the caller's own workspace is not taking a
 * workspace id from anyone.
 */
const READS_REQUEST_WORKSPACE = [
  // const { workspaceId } = readQuery(req, schema) / readJson(req, schema)
  /const\s*\{[^}]*\bworkspaceId\b[^}]*\}\s*=\s*(?:await\s+)?read(?:Query|Json)\(/,
  // const { workspaceId } = await req.json() / req.body
  /const\s*\{[^}]*\bworkspaceId\b[^}]*\}\s*=\s*(?:await\s+)?(?:req\.json\(\)|req\.body)/,
  // const workspaceId = <anything that reads the request>
  /const\s+workspaceId\s*=\s*[^\n]*(?:readQuery\(|readJson\(|searchParams\.get\(|query\.parse\(|req\.json\(\))/,
  // an id read inline rather than bound first
  /searchParams\.get\(\s*['"]workspaceId['"]\s*\)/,
  /\b(?:query|body|parsed|input)\.workspaceId\b/,
]

/**
 * A parsed request bound to a name and read through it: `const q = readQuery(req, schema)` and then
 * `q.workspaceId`.
 *
 * Without this the joined test has a hole exactly where the old one had a false positive:
 * `access/links` DELETE reads `const q = readQuery(req, querySchema)` and acts on `q.workspaceId`,
 * and `workspaces/invites` GET does the same, so a pattern that only knows `query.workspaceId`
 * would stop flagging both. A narrowing that trades a false positive for a false negative is not a
 * fix, so the alias is read from the binding rather than guessed from the name.
 */
function requestWorkspaceAliases(block: string): string[] {
  const names = new Set<string>()
  for (const m of block.matchAll(/const\s+(\w+)\s*=\s*(?:await\s+)?read(?:Query|Json)\(/g)) {
    names.add(m[1] as string)
  }
  return [...names]
}

/** True when the handler takes a workspace id from the request rather than using its own. */
const readsRequestWorkspace = (block: string) =>
  READS_REQUEST_WORKSPACE.some((re) => re.test(block)) ||
  requestWorkspaceAliases(block).some((name) =>
    new RegExp(`\\b${name}\\.workspaceId\\b`).test(block),
  )

export interface Violation {
  file: string
  method: string
  line: number
}

/**
 * A violation with the handler body it was read from.
 *
 * The ratchet labels its rows by shape - pin-only, proved live, unread - and two of those are facts
 * about the code rather than about the baseline's prose, so the label has to come from the same
 * slice the scanner judged.
 */
export interface ScannedViolation extends Violation {
  block: string
}

/**
 * The pin-only idiom: a row addressed by its own id, compared against the caller's own workspace.
 *
 * `requireDeckInWorkspace(deckId, principal.workspaceId)` refuses a key pinned elsewhere, but it
 * compares a label against a row and never asks for a seat, so it does not cover a session whose
 * workspace label outlived the member row that made it a seat. Eight deck rows are this shape and
 * they stay reported: accepting it here would delete the only record of that gap.
 */
export const PIN_ONLY = /(?:requireDeckInWorkspace|deckExists)\(\s*[^,]+,\s*\w+\.workspaceId\s*\)/

/** Local functions in the same file whose body holds a seat check. */
function guardedHelpers(src: string): string[] {
  const out: string[] = []
  const re = /(?:export )?function (\w+)\s*\(/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src)) !== null) {
    const body = src.slice(m.index, m.index + 800)
    if (SEAT_CHECKS.some((c) => body.includes(c))) out.push(m[1] as string)
  }
  return out
}

export function scanSeatViolations(files: Record<string, string>): Violation[] {
  return scanSeatViolationsDetailed(files).map(({ block: _block, ...violation }) => violation)
}

export function scanSeatViolationsDetailed(files: Record<string, string>): ScannedViolation[] {
  const out: ScannedViolation[] = []
  for (const [file, src] of Object.entries(files)) {
    const lines = src.split('\n')
    const helpers = guardedHelpers(src)
    const starts = lines.map((l, i) => (HANDLER.test(l) ? i : -1)).filter((i) => i >= 0)
    starts.push(lines.length)
    for (let s = 0; s < starts.length - 1; s++) {
      const from = starts[s] as number
      const block = lines.slice(from, starts[s + 1]).join('\n')
      if (!readsRequestWorkspace(block)) {
        // The pin-only shape is its own rule, not a hole in this one: a row addressed by its own id
        // and compared against the caller's own workspace label refuses a key pinned elsewhere but
        // never asks for a seat, so a session whose label outlived its member row passes it. It is
        // reported here rather than dropped when the request-workspace test stops matching it.
        if (PIN_ONLY.test(block))
          out.push({
            file,
            method: (HANDLER.exec(lines[from] as string)?.[1] ?? '?') as string,
            line: from + 1,
            block,
          })
        continue
      }
      // The id has to reach something: a bare mention in a comment or a schema is not a use.
      if (!/workspaceId\s*[:,)]/.test(block)) continue
      // Per handler, not per file: `src.includes(c)` let one seat check anywhere in a file
      // discharge every handler in it, which is how a file with one guarded route hid the rest.
      const discharged =
        SEAT_CHECKS.some((c) => block.includes(c)) ||
        helpers.some((h) => new RegExp(`\\b${h}\\s*\\(`).test(block)) ||
        // A requirePrincipal that is handed the workspace id uses a key's pin.
        /requirePrincipal\(\s*req\s*,[^)]*workspaceId/s.test(block) ||
        // A self-only read filters on the caller's own member row (`selfOnly: true`), so the
        // workspace the request names cannot widen it: the answer is the caller's rows in that
        // workspace or none. `me/audit` is the case that showed this - its schema does not even
        // accept a member id, so a named workspace buys nothing but the filter's other column.
        /selfOnly:\s*true/.test(block) ||
        // The id from the request is only a fallback behind the principal's own workspace, and a key
        // always carries one, so a key can never name another workspace through this shape.
        /principal\.workspaceId\s*\?\?\s*[^\n]*(?:workspaceId|LOCAL_WORKSPACE_ID|['"]local['"])/.test(
          block,
        )
      if (discharged) continue
      const method = (HANDLER.exec(lines[from] as string)?.[1] ?? '?') as string
      out.push({ file, method, line: from + 1, block })
    }
  }
  return out.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
}
