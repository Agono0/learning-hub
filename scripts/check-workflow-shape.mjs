/**
 * Workflow shape check. Run via `npm run check:workflow-shape`.
 *
 * An expression that reads something nobody sets does not fail in GitHub Actions: it evaluates to
 * an empty string, an `if` compares that to 'true', the job skips, and the run still concludes
 * successfully. This scanner catches the five shapes of that this repository has actually hit:
 *
 *   1. `needs.<job>` naming a job the file does not define.
 *   2. `needs.<job>.outputs.<name>` naming an output that job does not declare under `outputs:`.
 *   3. `steps.<id>.outputs.<name>` naming a step id the job does not have.
 *   4. An expression that never closes: `${{` without `}}`, or `}}` without `${{`.
 *   5. A `run:` line that runs `npm run <x>` (or bun, pnpm, yarn) where no package.json defines the
 *      script `<x>`. For `bun run <x>` and the like, a name that is a dependency is a binary and is
 *      left alone: `bun run next build` is not a missing script.
 *
 * It is a purpose-built scanner over the shape these files are written in, not a YAML parser, and
 * it is not actionlint. It proves references resolve and scripts exist; it does not prove a job
 * succeeds on a runner. If a real linter is ever acceptable as a dependency, that replaces this.
 *
 * A workflow with no jobs fails rather than passing on nothing, and the CLI fails when it finds no
 * workflow files at all: a check that can find nothing to check must not report success.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

const indentOf = (line) => line.length - line.trimStart().length
const isComment = (line) => line.trimStart().startsWith('#')

/** Line numbers are 1-based. Comment lines are blanked so they can never be scanned as content. */
function stripComments(text) {
  return text.split('\n').map((line) => (isComment(line) ? '' : line))
}

/** Jobs: name, first line, last line (exclusive), declared outputs, step ids. */
function readJobs(lines) {
  const jobsAt = lines.findIndex((l) => /^jobs:\s*$/.test(l))
  if (jobsAt < 0) return []
  const jobs = []
  let current = null
  for (let i = jobsAt + 1; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '') continue
    const ind = indentOf(line)
    if (ind === 0) break
    const header = /^ {2}([A-Za-z_][\w-]*):\s*$/.exec(line)
    if (ind === 2 && header) {
      if (current) current.end = i
      current = {
        name: header[1],
        start: i,
        end: lines.length,
        outputs: new Set(),
        steps: new Set(),
      }
      jobs.push(current)
      continue
    }
    if (!current) continue
    if (ind === 4 && /^ {4}outputs:\s*$/.test(line)) {
      for (let j = i + 1; j < lines.length; j++) {
        const o = lines[j]
        if (o.trim() === '') continue
        if (indentOf(o) <= 4) break
        const m = /^ {6}([A-Za-z_][\w-]*):/.exec(o)
        if (m) current.outputs.add(m[1])
      }
    }
    const step = /^\s*(?:- )?id:\s*['"]?([A-Za-z_][\w-]*)['"]?\s*$/.exec(line)
    if (step) current.steps.add(step[1])
  }
  return jobs
}

/** The parts of a line that are expressions: every `${{ ... }}` body, and a bare `if:` value. */
function expressionsIn(line) {
  const out = []
  for (const m of line.matchAll(/\$\{\{([^}]*)\}\}/g)) out.push(m[1])
  const bare = /^\s*(?:- )?if:\s*(.+)$/.exec(line)
  if (bare && !bare[1].includes('${{')) out.push(bare[1])
  return out
}

/**
 * @param {string} text workflow file text
 * @param {{ scripts?: Set<string>, deps?: Set<string> }} known script names and dependency names
 * @returns {{ line: number, rule: string, message: string }[]}
 */
export function scanWorkflow(text, known = {}) {
  const scripts = known.scripts ?? new Set()
  const deps = known.deps ?? new Set()
  const lines = stripComments(text)
  const findings = []
  const add = (i, rule, message) => findings.push({ line: i + 1, rule, message })

  const jobs = readJobs(lines)
  if (jobs.length === 0) {
    add(0, 'no-jobs', 'the file defines no jobs, so there is nothing to check and it must not pass')
    return findings
  }
  const byName = new Map(jobs.map((j) => [j.name, j]))
  const jobAt = (i) => jobs.find((j) => i >= j.start && i < j.end)

  // 4. Unclosed expressions, tracked across lines in file order.
  let open = -1
  lines.forEach((line, i) => {
    let rest = line
    for (;;) {
      if (open < 0) {
        const o = rest.indexOf('${{')
        const c = rest.indexOf('}}')
        if (c >= 0 && (o < 0 || c < o)) {
          add(i, 'unclosed-expression', '`}}` with no `${{` before it')
          rest = rest.slice(c + 2)
          continue
        }
        if (o < 0) break
        open = i
        rest = rest.slice(o + 3)
      } else {
        const c = rest.indexOf('}}')
        if (c < 0) break
        open = -1
        rest = rest.slice(c + 2)
      }
    }
  })
  if (open >= 0) add(open, 'unclosed-expression', '`${{` that is never closed')

  lines.forEach((line, i) => {
    for (const expr of expressionsIn(line)) {
      // 1 and 2: needs.<job> and needs.<job>.outputs.<name>
      for (const m of expr.matchAll(
        /\bneeds\.([A-Za-z_][\w-]*)(?:\.outputs\.([A-Za-z_][\w-]*))?/g,
      )) {
        const job = byName.get(m[1])
        if (!job) add(i, 'needs-unknown-job', `needs.${m[1]} names a job this file does not define`)
        else if (m[2] && !job.outputs.has(m[2])) {
          add(
            i,
            'needs-unknown-output',
            `needs.${m[1]}.outputs.${m[2]} is not declared under that job's outputs`,
          )
        }
      }
      // 3: steps.<id>.outputs.<name> against the step ids of the job the line sits in
      const here = jobAt(i)
      for (const m of expr.matchAll(
        /\bsteps\.([A-Za-z_][\w-]*)\.(?:outputs|outcome|conclusion)\b/g,
      )) {
        if (here && !here.steps.has(m[1])) {
          add(
            i,
            'steps-unknown-id',
            `steps.${m[1]} names a step id that job "${here.name}" does not have`,
          )
        }
      }
    }
  })

  // 5. run: lines naming a package script nobody defines.
  let runIndent = -1
  lines.forEach((line, i) => {
    if (runIndent >= 0) {
      if (line.trim() === '' || indentOf(line) > runIndent) {
        checkRun(line, i)
        return
      }
      runIndent = -1
    }
    const m = /^(\s*)(?:- )?run:\s*(.*)$/.exec(line)
    if (!m) return
    const value = m[2].trim()
    if (/^[|>][+-]?$/.test(value)) {
      runIndent = indentOf(line) + (line.trimStart().startsWith('- ') ? 2 : 0)
      return
    }
    checkRun(value, i)
  })

  function checkRun(command, i) {
    for (const m of command.matchAll(/\b(npm|bun|pnpm|yarn)\s+run\s+([^;&|)\n]*)/g)) {
      const tool = m[1]
      const tokens = m[2].trim().split(/\s+/)
      // Flags come first; these take a value, the rest do not.
      let k = 0
      while (k < tokens.length && tokens[k].startsWith('-')) {
        const takesValue = /^(?:-w|--workspace|--filter|--prefix|-C|--cwd)$/.test(tokens[k])
        k += takesValue ? 2 : 1
      }
      const name = tokens[k]
      if (!name || name.includes('$') || name.includes('/')) continue
      if (name.endsWith('.mjs') || name.endsWith('.ts')) continue
      if (scripts.has(name)) continue
      // npm run only ever runs a script. The others fall back to a binary, so a dependency name is one.
      if (tool !== 'npm' && deps.has(name)) continue
      add(
        i,
        'run-unknown-script',
        `${tool} run ${name}: no package.json defines a script named "${name}"`,
      )
    }
  }

  return findings
}

/** Script names and dependency names from the root package.json and every workspace. */
export function readKnown(root = ROOT) {
  const scripts = new Set()
  const deps = new Set()
  const files = [join(root, 'package.json')]
  for (const group of ['packages', 'apps']) {
    const dir = join(root, group)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) files.push(join(dir, name, 'package.json'))
  }
  for (const file of files) {
    if (!existsSync(file)) continue
    const pkg = JSON.parse(readFileSync(file, 'utf8'))
    for (const s of Object.keys(pkg.scripts ?? {})) scripts.add(s)
    for (const d of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) deps.add(d)
  }
  return { scripts, deps }
}

function main() {
  const dir = join(ROOT, '.github', 'workflows')
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)) : []
  if (files.length === 0) {
    console.error(
      'check-workflow-shape: no workflow files found under .github/workflows, so nothing was checked.',
    )
    process.exit(1)
  }
  const known = readKnown()
  let bad = 0
  for (const file of files.sort()) {
    for (const f of scanWorkflow(readFileSync(join(dir, file), 'utf8'), known)) {
      bad++
      console.error(`.github/workflows/${file}:${f.line}  ${f.rule}  ${f.message}`)
    }
  }
  if (bad > 0) {
    console.error(`check-workflow-shape: ${bad} finding(s) in ${files.length} workflow file(s).`)
    process.exit(1)
  }
  console.log(`check-workflow-shape: ok (${files.length} workflow files)`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
