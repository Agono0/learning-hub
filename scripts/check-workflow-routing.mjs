/**
 * Every workflow a router names must exist.
 *
 * Why this exists: `ci.yml`'s routing comment, `native.yml`'s header, `docs/ci.md` and
 * `docs/decisions/DECISIONS.md` all named `.github/workflows/native-check.yml` for months while the
 * file was not in the tree. A comment that routes work to a workflow that does not run is worse than
 * no comment: it reads as coverage, so a Rust-only change looked gated and was not. The same shape
 * appears one layer out in the scoped typecheck, where a partition reported what it read and a reader
 * took it for what it covered.
 *
 * The rule: a reference to `<name>.yml` in a workflow, in `docs/ci.md` or in DECISIONS.md must
 * resolve to a file under `.github/workflows/`, unless the line says the workflow was removed,
 * retired or parked. Those words are how a document records history without claiming a check.
 *
 * Exit codes: 0 every reference resolves, 1 a reference does not resolve, 2 the scan could not run.
 *
 * Run: node scripts/check-workflow-routing.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const WORKFLOWS = join(ROOT, '.github', 'workflows')

/** Files whose prose routes work to a workflow. */
export const SOURCES = ['docs/ci.md', 'docs/decisions/DECISIONS.md']

/** A line that says the workflow is gone may name it; that is history, not a claim. */
const HISTORY = /\b(removed|retired|parked|deleted|not restored)\b/i

/** `<name>.yml`, with or without the directory, so both the routing comment and the docs match. */
const REF = /(?:\.github\/workflows\/)?([A-Za-z0-9][A-Za-z0-9._-]*\.ya?ml)/g

/** Workflow file names that exist under `.github/workflows`. */
export function workflowNames(dir = WORKFLOWS) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
}

/** Every unresolved reference in one text, as `{ line, name, text }`. */
export function unresolvedIn(text, names, { skipHistory = true } = {}) {
  const have = new Set(names)
  const out = []
  text.split('\n').forEach((line, i) => {
    if (skipHistory && HISTORY.test(line)) return
    for (const m of line.matchAll(REF)) {
      if (!have.has(m[1])) out.push({ line: i + 1, name: m[1], text: line.trim() })
    }
  })
  return out
}

/** Every source file the check reads, repo-relative, workflows first. */
export function sources(root = ROOT) {
  const wf = workflowNames(join(root, '.github', 'workflows')).map((f) => `.github/workflows/${f}`)
  const docs = SOURCES.filter((p) => existsSync(join(root, p)))
  return [...wf, ...docs]
}

function main() {
  const names = workflowNames()
  if (names.length === 0) {
    console.error('check-workflow-routing: no workflows under .github/workflows')
    return 2
  }
  const files = sources()
  let bad = 0
  for (const rel of files) {
    const text = readFileSync(join(ROOT, rel), 'utf8')
    for (const hit of unresolvedIn(text, names)) {
      bad += 1
      console.log(`${rel}:${hit.line}  names ${hit.name}, which is not in .github/workflows`)
      console.log(`  ${hit.text.slice(0, 160)}`)
    }
  }
  console.log(
    `checked ${files.length} files against ${names.length} workflows (${names.join(', ')}): ` +
      `${bad} unresolved reference${bad === 1 ? '' : 's'}`,
  )
  return bad > 0 ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main())
