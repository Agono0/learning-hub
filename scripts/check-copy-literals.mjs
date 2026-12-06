#!/usr/bin/env node
/**
 * Copy-literal ratchet: a test that types a sentence the catalog already owns fails here, and the
 * fix is to import the string instead of typing it.
 *
 * Why this exists: 829 assertions in this repo write a live catalog string as a literal. Every one
 * of them is correct today and none of them can catch a copy change - the test keeps asserting the
 * old sentence and stays green while the app says something else. Rewriting those 829 is a project
 * with no payoff; the payoff is that the 830th cannot be added.
 *
 * The check is diff-scoped on purpose. A whole-repo run reports 829 findings, which is noise, and a
 * gate that is noise gets muted within a day. So this only looks at the lines this branch added, in
 * the test files it changed. Scanning a whole changed file reports every literal it already had, so
 * a one-character edit to a legacy test would collect its file's whole backlog and the gate would be
 * wrong about which branch introduced what.
 *
 * Three limits, because the next person will assume it covers more:
 * - Inline component copy is invisible. This only sees strings that match a catalog entry.
 * - A single lowercase word is exempt as a status value (`'failed'`, `'failing'`), so a one-word
 *   button label is invisible to this gate too. That is the deliberate cost: the alternative is a
 *   ratchet that fires on enum values and JSDoc prose, and a gate that fires on noise gets muted,
 *   after which it protects nothing. If one-word copy starts mattering, the exemption is the place
 *   to tighten, and `isCopyShaped` is where it lives.
 * - A tie between two templates that share a token set is not a finding.
 * - Class 1 (a test literal that is a prefix of, or embedded in, a catalog string) is out of scope.
 *
 * Usage:
 *   node scripts/check-copy-literals.mjs [--base origin/main] [--quiet]
 *
 * Exit 1 when a changed test file adds a literal equal to a live catalog string.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '..')
export const BASELINE_PATH = join(HERE, 'copy-literal-baseline.json')

const TEST_FILE = /\.test\.(?:ts|tsx|mjs|js)$/

/** Catalog values, keyed by nothing: the gate cares whether a literal is a live string at all. */
export function catalogStrings(root = REPO) {
  const values = new Map()
  const walk = (dir, out = []) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) walk(p, out)
      else if (/\.ts$/.test(name) && !TEST_FILE.test(name)) out.push(p)
    }
    return out
  }
  const dir = join(root, 'packages/core/src/i18n/catalogs')
  for (const file of walk(dir)) {
    const src = readFileSync(file, 'utf8')
    // Catalog entries are `'key': 'value'` (or the same with double quotes); nothing else in these
    // files is a key/value pair with a quoted key.
    for (const m of src.matchAll(/['"]([\w.-]+)['"]\s*:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/g)) {
      values.set(unescape(m[3]), m[1])
    }
  }
  return values
}

function unescape(s) {
  return s.replace(/\\(['"\\`])/g, '$1').replace(/\\n/g, '\n')
}

/**
 * Blank every comment, keeping the source's length and line breaks so line numbers still line up.
 *
 * A `//` strip per line is not enough: the ratchet counted `{n}` inside a JSDoc paragraph and
 * reported it as a typed assertion. Strings are walked so a `//` inside one is not a comment.
 */
export function stripComments(src) {
  const out = src.split('')
  const blank = (from, to) => {
    for (let k = from; k < to && k < out.length; k += 1) if (out[k] !== '\n') out[k] = ' '
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '/' && n === '/') {
      const start = i
      while (i < src.length && src[i] !== '\n') i += 1
      blank(start, i)
      continue
    }
    if (c === '/' && n === '*') {
      const start = i
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i += 1
      i = Math.min(i + 2, src.length)
      blank(start, i)
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      const quote = c
      i += 1
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2
          continue
        }
        if (src[i] === quote) {
          i += 1
          break
        }
        // A single or double quoted string cannot span a line; an unpaired apostrophe in JSX
        // text must not swallow the rest of the file.
        if (quote !== '`' && src[i] === '\n') break
        i += 1
      }
      continue
    }
    i += 1
  }
  return out.join('')
}

/**
 * Whether a literal is shaped like copy the catalog could own.
 *
 * Three things equal a catalog value without being copy, and counting them is noise that gets the
 * gate muted:
 * - a bare enum or status word: one lowercase token, no whitespace (`'failed'`, `'failing'`);
 * - a pure placeholder: the whole literal is one `{token}` (`'{n}'`);
 * - anything in a comment, which `stripComments` has already removed.
 *
 * A placeholder with words around it is copy and still counts: `'{n} due'` is a sentence the
 * catalog owns, and it must trip. So must any string with a space in it that is not a placeholder.
 */
export function isCopyShaped(text) {
  if (/^[a-z][a-z0-9_-]*$/.test(text)) return false
  if (/^\{[a-zA-Z0-9_.]+\}$/.test(text)) return false
  return true
}

/** String literals in a test file, with the line they start on. */
export function literalsIn(src) {
  const out = []
  const stripped = stripComments(src)
  stripped.split('\n').forEach((line, i) => {
    // Second pass, unchanged from before: a line comment is prose about the law, not the law.
    const code = line.replace(/\/\/.*$/, '')
    for (const m of code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      out.push({ line: i + 1, text: unescape(m[2]) })
    }
  })
  return out
}

/**
 * The lines this branch added, per changed test file: `{ 'packages/core/tests/x.test.ts': Set([12,13]) }`.
 * A modified line counts as added, which is what a changed assertion is.
 */
export function changedTestLines(base, root = REPO) {
  const diff = execFileSync(
    'git',
    [
      'diff',
      '--unified=0',
      '--diff-filter=AM',
      `${base}...HEAD`,
      '--',
      'apps/web/tests',
      'packages',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  const out = new Map()
  let file = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) {
      const path = line.slice('+++ b/'.length).trim()
      file = TEST_FILE.test(path) ? path : null
      if (file && !out.has(file)) out.set(file, new Set())
      continue
    }
    if (!file) continue
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (!hunk) continue
    const start = Number(hunk[1])
    const count = hunk[2] === undefined ? 1 : Number(hunk[2])
    for (let i = 0; i < count; i += 1) out.get(file).add(start + i)
  }
  return out
}

/** The changed test files, for the log line and for callers that do not need the line sets. */
export function changedTestFiles(base, root = REPO) {
  return [...changedTestLines(base, root).keys()]
}

/**
 * Findings for one file's source: literals that are live catalog strings and are not in the
 * baseline under this exact site.
 */
export function newFindings(file, src, catalogs, baseline, lines) {
  const found = []
  for (const { line, text } of literalsIn(src)) {
    if (lines && !lines.has(line)) continue
    if (!isCopyShaped(text)) continue
    const key = catalogs.get(text)
    if (key === undefined) continue
    if (`${file}:${line}|${text}` in baseline) continue
    found.push({ file, line, text, key })
  }
  return found
}

/**
 * The reader for `packages/core/src/motion/claims.ts` and `cues.ts` (AMB-1 of #2065). Both are rule
 * modules whose input is copy and a manifest, not a runtime value, so this gate is where they run:
 * - claims: every scene description string in the catalog (ambient `.body` / `description` keys) is
 *   reviewed for effect claims ("reduces stress", "improves focus") with `reviewSceneDescription`;
 * - cues: the cue manifest must pass `manifestErrors` (no unpaired motion, no value carried by
 *   motion, no colour-only cue).
 * Both modules import nothing, so Node loads the TypeScript directly.
 */
export const SCENE_COPY_KEY = /^ambient\..*(?:\.body|description)/i

export async function motionCopyFindings(catalogs = catalogStrings(), root = REPO) {
  const claims = await import(pathToFileURL(join(root, 'packages/core/src/motion/claims.ts')).href)
  const cues = await import(pathToFileURL(join(root, 'packages/core/src/motion/cues.ts')).href)
  const findings = []
  for (const [text, key] of catalogs) {
    if (!SCENE_COPY_KEY.test(key)) continue
    const review = claims.reviewSceneDescription(text)
    if (!review.ok)
      findings.push(`${key}: scene copy claims an effect on the person: "${review.sentence}"`)
  }
  for (const error of cues.manifestErrors()) findings.push(`cue manifest: ${error}`)
  return findings
}

async function main(argv) {
  const baseFlag = argv.indexOf('--base')
  const base = baseFlag === -1 ? 'origin/main' : argv[baseFlag + 1]
  const quiet = argv.includes('--quiet')

  // A three-dot diff against HEAD itself is an empty range, even when the caller has staged or
  // edited a new test. Refuse that unverifiable comparison instead of reporting a clean gate.
  let baseSha
  let headSha
  try {
    baseSha = execFileSync('git', ['rev-parse', '--verify', `${base}^{commit}`], {
      cwd: REPO,
      encoding: 'utf8',
    }).trim()
    headSha = execFileSync('git', ['rev-parse', '--verify', 'HEAD^{commit}'], {
      cwd: REPO,
      encoding: 'utf8',
    }).trim()
    execFileSync('git', ['merge-base', base, 'HEAD'], { cwd: REPO, encoding: 'utf8' })
  } catch {
    console.error(`copy-literals: cannot verify against ${base}: no merge base with HEAD`)
    return 2
  }
  if (baseSha === headSha) {
    console.error(`copy-literals: cannot verify against ${base}: it resolves to HEAD, so the comparison range is empty`)
    return 2
  }

  const catalogs = catalogStrings()
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
  const changed = changedTestLines(base)
  const files = [...changed.keys()]

  if (!quiet) {
    console.log(
      `copy-literals: ${catalogs.size} catalog strings, ${Object.keys(baseline).length} baselined, ${files.length} changed test files against ${base}`,
    )
  }

  const findings = files.flatMap((f) =>
    newFindings(f, readFileSync(join(REPO, f), 'utf8'), catalogs, baseline, changed.get(f)),
  )
  for (const f of findings) {
    console.log(`${f.file}:${f.line}: "${f.text}" is the catalog string for ${f.key} - import it`)
  }
  const motion = await motionCopyFindings(catalogs)
  for (const line of motion) console.log(line)
  if (findings.length > 0 || motion.length > 0) {
    if (findings.length > 0)
      console.log(
        `\n${findings.length} new copy literal(s). Import the string from the catalog instead.`,
      )
    return 1
  }
  if (!quiet) console.log('copy-literals: no new literals')
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
