/**
 * The contributor guide against the owner's gate (spec 22.22 neighbour, AGENTS.md rule 17).
 *
 * `AGENTS.md` states what may run locally: type check, lint and format check, and nothing else —
 * tests and builds run in CI. `CONTRIBUTING.md` told contributors the opposite, to run
 * `npm run check`, `npm run test:e2e` and `npm run build` before a PR, which is the exact set the
 * owner rule forbids. A contributor following the guide breaks the rule the guide does not mention,
 * and nothing in the repo compared the two documents.
 *
 * Three rules live here, all pure text work over files a caller hands in:
 *
 * 1. the gate AGENTS.md states is the gate the contributor docs teach — a command the rule forbids
 *    must not appear as an instruction anywhere a contributor reads;
 * 2. every command the rule allows is named in those docs;
 * 3. every top-level doc under `docs/` is reachable from the docs index by following links, so a
 *    document nobody links to is not silently invisible.
 *
 * All three are measured on every run. Rule 3 is skipped rather than enforced, because most of the
 * top-level docs under `docs/` are unreachable from the index today: a ratchet at that number would
 * lock a wrong index in place instead of keeping it from getting worse. The skip carries the reason
 * and the follow-up that removes it, and `CONTRIBUTOR_SKIPPED` is where both live. The count itself
 * is in the baseline and in `--check`, not in this comment, because a number written here goes stale
 * on the next landing.
 */

/** One file as the caller read it. `path` is relative to the folder the check was pointed at. */
export interface DocFile {
  readonly path: string
  readonly text: string
}

/** What may and may not run locally, as AGENTS.md states it. */
export interface LocalGate {
  /** Commands the rule allows locally, in the order it names them. */
  readonly allowed: readonly string[]
  /** Commands the rule forbids locally. */
  readonly forbidden: readonly string[]
  /** True when both lists were read from the manual rather than from the fallback below. */
  readonly stated: boolean
}

/**
 * The gate as it stands when `AGENTS.md` cannot be read. It is the same list rule 17 has carried
 * since it was written, and `stated: false` makes the caller say so rather than pretend it read it.
 */
export const FALLBACK_GATE: LocalGate = {
  allowed: ['npm run typecheck', 'npm run lint', 'npm run format:check', 'npm test'],
  forbidden: ['npm run build', 'app:build', 'android:build', 'web:tauri', 'worker:deploy'],
  stated: false,
}

/** Backticked commands on a line, in order. */
const TICKED = /`([^`\n]+)`/g

function commandsOn(line: string): string[] {
  const found: string[] = []
  for (const match of line.matchAll(TICKED)) {
    const command = match[1]?.trim()
    if (command) found.push(command)
  }
  return found
}

/**
 * Read the local gate out of the operating manual. Rule 17 states the allowed set in the sentence that
 * begins "It is:" and runs up to "Never build locally", and the forbidden set from "Never build
 * locally" to the sentence about a check that cannot complete. The older wording ("Local verification
 * is" and "NEVER run locally", one line each) is still read, so a manual that goes back to it works.
 */
export function readLocalGate(agents: string): LocalGate {
  const lines = agents.split('\n')
  const allowed: string[] = []
  const forbidden: string[] = []
  // The older wording: one line each, with the commands on that line or the next.
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    const next = lines[index + 1] ?? ''
    if (/local verification is/i.test(line)) allowed.push(...commandsOn(line), ...commandsOn(next))
    if (/never run locally/i.test(line)) forbidden.push(...commandsOn(line), ...commandsOn(next))
  }
  // Rule 17 states the gate inside one paragraph: the allowed set runs from "It is:" to "Never build
  // locally", and the forbidden set from there to the sentence about a check that cannot complete.
  const start = lines.findIndex(
    (line, index) =>
      /\bit is:/i.test(line) &&
      lines.slice(index, index + 8).some((later) => /never build locally/i.test(later)),
  )
  if (start !== -1) {
    let section: 'allowed' | 'forbidden' | null = null
    for (let index = start; index < lines.length; index += 1) {
      const line = lines[index] ?? ''
      if (line.trim() === '') break
      if (/never build locally/i.test(line)) section = 'forbidden'
      else if (/a check that cannot complete/i.test(line)) section = null
      else if (section === null) section = 'allowed'
      if (section === 'allowed') allowed.push(...commandsOn(line))
      if (section === 'forbidden') forbidden.push(...commandsOn(line))
    }
  }
  const clean = (list: readonly string[]): string[] =>
    [...new Set(list.filter((command) => command.startsWith('npm') || command.includes(':')))].map(
      (command) => command.replace(/\s+/g, ' ').trim(),
    )
  const statedAllowed = clean(allowed)
  const statedForbidden = clean(forbidden)
  if (statedAllowed.length === 0 || statedForbidden.length === 0) return FALLBACK_GATE
  return { allowed: statedAllowed, forbidden: statedForbidden, stated: true }
}

export type ContributorProblemKind =
  'forbidden-command-taught' | 'allowed-command-not-taught' | 'gate-not-stated' | 'doc-unreachable'

export interface ContributorProblem {
  readonly kind: ContributorProblemKind
  readonly severity: 'block' | 'warn'
  readonly path: string
  readonly line: number
  readonly detail: string
  readonly params: Readonly<Record<string, string | number>>
}

/**
 * A line that forbids a command is not an instruction to run it: the manual's own prose, and the
 * README's "— CI ONLY" markers, both name a command in order to rule it out.
 */
const PROHIBITION =
  /\b(never|not|don't|do not|forbidden|instead of|rather than|must not|no local|ci[ -]?only|in ci|by ci|on ci)\b/i

/**
 * Commands a document teaches that the gate forbids, skipping lines that forbid them in words.
 * `npm run check:i18n` is a different command from `npm run check`, so the match ends at a boundary.
 */
export function forbiddenInstructions(
  docs: readonly DocFile[],
  gate: LocalGate,
): readonly ContributorProblem[] {
  const problems: ContributorProblem[] = []
  for (const doc of docs) {
    const lines = doc.text.split('\n')
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? ''
      if (PROHIBITION.test(line)) continue
      for (const command of gate.forbidden) {
        const pattern = new RegExp(`${escape(command)}(?![\\w:.-])`)
        if (!pattern.test(line)) continue
        problems.push({
          kind: 'forbidden-command-taught',
          severity: 'block',
          path: doc.path,
          line: index + 1,
          detail: `teaches ${command}, which AGENTS.md rule 17 forbids locally`,
          params: { command },
        })
      }
    }
  }
  return problems
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Commands the gate allows that a contributor document never names. */
export function missingAllowedCommands(
  docs: readonly DocFile[],
  gate: LocalGate,
): readonly ContributorProblem[] {
  const text = docs.map((doc) => doc.text).join('\n')
  const problems: ContributorProblem[] = []
  for (const command of gate.allowed) {
    if (text.includes(command)) continue
    problems.push({
      kind: 'allowed-command-not-taught',
      severity: 'warn',
      path: docs[0]?.path ?? '',
      line: 0,
      detail: `the local gate allows ${command} and the contributor docs never name it`,
      params: { command },
    })
  }
  return problems
}

const LINK = /\]\(([^)\s#]+)(?:#[^)\s]*)?\)/g

/** A relative link target resolved against the file it appears in. */
export function resolveDocLink(base: string, target: string): string {
  const parts = [...base.split('/').slice(0, -1), ...target.split('/')]
  const out: string[] = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

/** Markdown files reachable from the index by following relative links, transitively. */
export function reachableDocs(docs: readonly DocFile[], entry: string): ReadonlySet<string> {
  const byPath = new Map(docs.map((doc) => [doc.path, doc.text]))
  const seen = new Set<string>()
  const stack = [entry]
  while (stack.length > 0) {
    const current = stack.pop()
    if (!current || seen.has(current)) continue
    seen.add(current)
    for (const match of (byPath.get(current) ?? '').matchAll(LINK)) {
      const target = match[1]
      if (!target || target.startsWith('http') || target.startsWith('mailto:')) continue
      const resolved = resolveDocLink(current, target)
      if (byPath.has(resolved) && !seen.has(resolved)) stack.push(resolved)
    }
  }
  return seen
}

/** Top-level docs the index never reaches, in path order. */
export function unreachableDocs(
  docs: readonly DocFile[],
  entry = 'README.md',
): readonly ContributorProblem[] {
  const reached = reachableDocs(docs, entry)
  return docs
    .filter((doc) => !doc.path.includes('/') && doc.path !== entry && !reached.has(doc.path))
    .map((doc) => ({
      kind: 'doc-unreachable' as const,
      severity: 'warn' as const,
      path: doc.path,
      line: 1,
      detail: 'no link from the docs index reaches this file',
      params: {},
    }))
}

export interface ContributorAnalysis {
  readonly gate: LocalGate
  readonly problems: readonly ContributorProblem[]
  readonly counts: {
    readonly gateStated: number
    readonly forbiddenTaught: number
    readonly allowedMissing: number
    readonly topLevelDocs: number
    readonly unreachableDocs: number
  }
}

/** Run both rules over the files a caller read: the manual, the contributor docs, and the docs tree. */
export function analyseContributorDocs(input: {
  readonly agents: string
  readonly guides: readonly DocFile[]
  readonly docs: readonly DocFile[]
  readonly docsEntry?: string
}): ContributorAnalysis {
  const gate = readLocalGate(input.agents)
  const problems: ContributorProblem[] = []
  if (!gate.stated) {
    problems.push({
      kind: 'gate-not-stated',
      severity: 'warn',
      path: 'AGENTS.md',
      line: 0,
      detail: 'the local gate is not stated in the wording this check reads',
      params: {},
    })
  }
  problems.push(...forbiddenInstructions(input.guides, gate))
  problems.push(...missingAllowedCommands(input.guides, gate))
  const unreachable = unreachableDocs(input.docs, input.docsEntry ?? 'README.md')
  problems.push(...unreachable)
  const topLevel = input.docs.filter((doc) => !doc.path.includes('/')).length
  return {
    gate,
    problems,
    counts: {
      gateStated: gate.stated ? 1 : 0,
      forbiddenTaught: problems.filter((problem) => problem.kind === 'forbidden-command-taught')
        .length,
      allowedMissing: problems.filter((problem) => problem.kind === 'allowed-command-not-taught')
        .length,
      topLevelDocs: topLevel,
      unreachableDocs: unreachable.length,
    },
  }
}

/**
 * A rule that cannot pass today, kept and measured rather than deleted.
 *
 * A skipped key stays in `CONTRIBUTOR_RATCHETED`, so its count is still computed and reported; the
 * skip only stops that count from failing the check. The entry is the whole record: `reason` says why
 * the rule cannot hold yet, `followUp` names the work that removes the skip. Deleting an entry is the
 * follow-up's job, not a later cleanup, and a test fails when a skipped count reaches zero so the skip
 * cannot outlive the problem it was written for.
 */
export interface SkippedRule {
  readonly key: (typeof CONTRIBUTOR_RATCHETED)[number]
  readonly reason: string
  readonly followUp: string
}

export const CONTRIBUTOR_SKIPPED: readonly SkippedRule[] = [
  {
    key: 'unreachableDocs',
    reason:
      'Top-level docs under docs/ are not all reachable from README.md. ' +
      'The rule is right and the tree is not: reaching them is an edit across docs/README.md that ' +
      'this change does not make, so the count is measured and reported here and does not fail. ' +
      'Run `npx tsx scripts/rebaseline-ratchets.ts --check` for the current numbers.',
    followUp:
      'Docs lane: link every top-level doc under docs/ from docs/README.md, then delete this entry so ' +
      'the ratchet enforces the rule at zero.',
  },
]

const SKIPPED_KEYS: ReadonlySet<string> = new Set(CONTRIBUTOR_SKIPPED.map((rule) => rule.key))

/** Counts that may not grow without the baseline being raised on purpose. */
export const CONTRIBUTOR_RATCHETED = [
  'forbiddenTaught',
  'allowedMissing',
  'unreachableDocs',
] as const satisfies readonly (keyof ContributorAnalysis['counts'])[]

export function contributorGrowth(
  analysis: ContributorAnalysis,
  baseline: ContributorAnalysis['counts'],
): readonly { key: keyof ContributorAnalysis['counts']; was: number; now: number }[] {
  const grown: { key: keyof ContributorAnalysis['counts']; was: number; now: number }[] = []
  for (const key of CONTRIBUTOR_RATCHETED) {
    if (SKIPPED_KEYS.has(key)) continue
    if (analysis.counts[key] > baseline[key]) {
      grown.push({ key, was: baseline[key], now: analysis.counts[key] })
    }
  }
  return grown
}
