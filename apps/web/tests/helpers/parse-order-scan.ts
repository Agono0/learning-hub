/**
 * The scanner behind `parse-before-principal.test.ts`: a handler that reads its query or body before
 * it asks who is calling answers a malformed anonymous request with a 400 that names the parameters
 * it expects. Nothing secret leaves, and the order is still wrong: identity first, then the request,
 * so the shape of a protected route is not readable by anyone who can send it a bad body.
 *
 * Kept as a pure function over a map of file contents, the same way `seat-scan.ts` is, so the ratchet
 * runs on the real tree and a unit test runs it on sources written for the case.
 */
export interface ParseOrderViolation {
  file: string
  method: string
  line: number
}

const HANDLER = /^export (?:const|async function) (GET|POST|PATCH|PUT|DELETE)\b/

/** Where a request is read. */
const PARSES = /readQuery\(|readJson\(/

/**
 * Calls that consult the caller. A route may name a capability or a workspace on the call; what
 * matters here is only that identity is asked for before the request is parsed.
 */
const CONSULTS =
  /requirePrincipal\(|requireSessionPrincipal\(|requireSessionOnly\(|requireOwner\w*\(|examRequest\(|requireWorkspaceMember\(|requireWorkspaceOwner\(|requireVaultHistoryScope\(/

export function scanParseOrder(files: Record<string, string>): ParseOrderViolation[] {
  const out: ParseOrderViolation[] = []
  for (const [file, src] of Object.entries(files)) {
    const lines = src.split('\n')
    const starts = lines.map((l, i) => (HANDLER.test(l) ? i : -1)).filter((i) => i >= 0)
    starts.push(lines.length)
    for (let s = 0; s < starts.length - 1; s++) {
      const from = starts[s] as number
      const block = lines.slice(from, starts[s + 1]).join('\n')
      const parses = PARSES.exec(block)
      if (!parses) continue
      const consults = CONSULTS.exec(block)
      if (consults && consults.index < parses.index) continue
      const method = (HANDLER.exec(lines[from] as string)?.[1] ?? '?') as string
      out.push({ file, method, line: from + 1 })
    }
  }
  return out.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
}
