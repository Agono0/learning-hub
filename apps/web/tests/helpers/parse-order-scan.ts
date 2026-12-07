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
  /requirePrincipal\(|requireSessionPrincipal\(|requireSessionOnly\(|requireOwner\w*\(|examRequest\(|requireWorkspaceMember\(|requireWorkspaceOwner\(|requireVaultHistoryScope\(|withSessionAlias\(|callerOf\(|callerAlias\(/
// The three social identity helpers consult in their first act (`callerOf` -> `requirePrincipal`), so a
// route that names one is a consult even when the name appears inside the read's own arguments:
// `readJson(await withSessionAlias(req), schema)` evaluates that argument before it reads the body.

/**
 * Whether the block consults identity before it first reads the request.
 *
 * A consult inside the read's argument list counts as before it, because the argument is evaluated
 * first: `readJson(await withSessionAlias(req), schema)` resolves the caller before `readJson` runs.
 * Reading the two positions as text alone called that shape a violation, which is what put 22 social
 * handlers in the baseline while their identity call ran first.
 */
function consultsBeforeParse(block: string): boolean {
  const parses = PARSES.exec(block)
  if (!parses) return true
  const consult = CONSULTS.exec(block)
  if (!consult) return false
  if (consult.index < parses.index) return true
  const open = block.indexOf('(', parses.index)
  const close = open === -1 ? -1 : matchingParen(block, open)
  return close !== -1 && consult.index < close
}

/** The index of the `)` closing the `(` at `open`, skipping quoted and template text, or -1. */
function matchingParen(src: string, open: number): number {
  let depth = 0
  for (let i = open; i < src.length; i++) {
    const c = src[i]
    if (c === "'" || c === '"' || c === '`') {
      const quote = c
      i++
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\') i++
        i++
      }
      continue
    }
    if (c === '(') depth++
    else if (c === ')') {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

export function scanParseOrder(files: Record<string, string>): ParseOrderViolation[] {
  const out: ParseOrderViolation[] = []
  for (const [file, src] of Object.entries(files)) {
    const lines = src.split('\n')
    const starts = lines.map((l, i) => (HANDLER.test(l) ? i : -1)).filter((i) => i >= 0)
    starts.push(lines.length)
    for (let s = 0; s < starts.length - 1; s++) {
      const from = starts[s] as number
      const block = lines.slice(from, starts[s + 1]).join('\n')
      if (consultsBeforeParse(block)) continue
      const method = (HANDLER.exec(lines[from] as string)?.[1] ?? '?') as string
      out.push({ file, method, line: from + 1 })
    }
  }
  return out.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
}
