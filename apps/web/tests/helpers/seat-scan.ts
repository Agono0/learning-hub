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
  // The domain join: the address in the body has to be one of the caller's own, proved by
  // tests/domains-join-own-address.test.ts, which posts someone else's address and reads the refusal.
  'requireOwnAddress(',
]

/**
 * Guard helpers recognised by name shape rather than by a growing literal list, because the list
 * cannot keep up: `getOwnedForm` was a false positive for a year of route writing, and the next
 * `getOwnedThing` is already coming. A shape is only worth recognising when the name states the
 * question it answers - "get the row this caller owns" and "check the seat this caller holds in the
 * row's workspace" are both that question.
 */
export const GUARD_SHAPES: RegExp[] = [/\bgetOwned[A-Z]\w*\(/, /\b\w+InCallerWorkspace\(/]

/**
 * Names that look like a guard and answer something else. They are not in `SEAT_CHECKS` and no shape
 * may reach them: `requirePrincipal(req)` and `requireKeyHolds(principal, scope)` answer "who is
 * asking" and "does the key hold this scope", neither of which is a seat, and `assertClaim` and
 * `memberIdForActor` take no principal at all (#3461). One test case below pins each of the four, so
 * deleting an exclusion breaks a test rather than silently widening the rule.
 */
export const NOT_A_SEAT_CHECK = [
  'requirePrincipal(',
  'requireKeyHolds(',
  'assertClaim(',
  'memberIdForActor(',
]

const HANDLER = /^export (?:const|async function) (GET|POST|PATCH|PUT|DELETE)\b/

/** Where a workspace id comes from the request. */
const READS_REQUEST = /readQuery\(|readJson\(|searchParams\.get\(|query\.parse\(|ctx\.params/

export interface Violation {
  file: string
  method: string
  line: number
}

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
  const out: Violation[] = []
  for (const [file, src] of Object.entries(files)) {
    const lines = src.split('\n')
    const helpers = guardedHelpers(src)
    const starts = lines.map((l, i) => (HANDLER.test(l) ? i : -1)).filter((i) => i >= 0)
    starts.push(lines.length)
    for (let s = 0; s < starts.length - 1; s++) {
      const from = starts[s] as number
      const block = lines.slice(from, starts[s + 1]).join('\n')
      if (!READS_REQUEST.test(block)) continue
      // The id has to reach something: a bare mention in a comment or a schema is not a use.
      if (!/workspaceId\s*[:,)]/.test(block)) continue
      // Per handler, not per file: `src.includes(c)` let one seat check anywhere in a file
      // discharge every handler in it, which is how a file with one guarded route hid the rest.
      const discharged =
        SEAT_CHECKS.some((c) => block.includes(c)) ||
        GUARD_SHAPES.some((shape) => shape.test(block)) ||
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
      out.push({ file, method, line: from + 1 })
    }
  }
  return out.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
}
