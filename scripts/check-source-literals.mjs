#!/usr/bin/env node
/**
 * Source-literal gate: a change that adds user-visible English to a component or a page fails here,
 * and the fix is to put the sentence in the catalog and render it through `t()`.
 *
 * Why this exists: nothing in this repository fails on English copy that was never a key.
 * `check-copy-literals` reads test files only, and `check-i18n-keys-used` can only speak about keys
 * that already exist, so a hardcoded sentence in a `.tsx` file is invisible to both. The worked
 * example is `apps/web/app/audio-commute/page.tsx`, which carried six such strings in a surface that
 * was otherwise keyed.
 *
 * The check is diff-scoped on purpose, and it carries no baseline. A whole-tree run reports the
 * existing backlog - a heuristic count of it is in the thousands - and a gate that is noise gets
 * muted within a day. So this reads only the lines a branch added or changed, in the source files it
 * touched. Nothing already in the tree is reported, and no baseline file is needed, which also means
 * no baseline can go stale.
 *
 * What it reads on a line:
 * - a JSX text node whose text sits between `>` and `<` on the same line;
 * - a line of bare JSX text, which is the multi-line shape: no `<`, `>`, `{`, `}`, `=` or `;` on it,
 *   and prose rather than code;
 * - the attribute literals `placeholder`, `aria-label`, `title`, `alt` and `label`, with a boundary
 *   so that `subtitle=` is not read as `title=`.
 *
 * What it will not catch, stated because the next person will assume otherwise:
 * - a sentence built by interpolation or assembled from fragments, because a `{` in the literal
 *   makes it a template rather than copy;
 * - copy passed as a prop or a config value from another module;
 * - a one-word label (`'Save'`), because a single token is indistinguishable from an enum value and
 *   firing on those is what gets a gate muted;
 * - a developer-facing string that happens to read like copy (a log line, a test id);
 * - class-name strings, which are excluded by shape: a run of lowercase hyphenated tokens with no
 *   capital letter and no sentence punctuation is a Tailwind class list, not a sentence;
 * - a prose line inside a multi-line template literal, which reads as JSX text to this heuristic.
 *
 * Two shapes are read as constructs rather than as lines, because a line that is part of one is not a
 * literal however much it reads like prose:
 * - a member of a multi-line `import { ... }` list (`type ArenaChallenge,`), and
 * - a property of a multi-line object or options object (`count: d?.reviews ?? 0,`), which is a key
 *   and a value, not a sentence.
 *
 * A line that starts with a JavaScript statement keyword is not read as prose either: `return
 * formatAppSize(bytes)` is a statement, and no JSX text node begins with `return` or `const`.
 *
 * Two modes, and the second one is a fallback, not a feature:
 * - with git able to answer, only added or changed lines in `apps/web/app` and `apps/web/src` are
 *   read, against `--base` (default `origin/main`, or `CI_BASE`);
 * - when git cannot answer (no such ref, a shallow clone, a tree that is not a repository), the gate
 *   says so on stdout and reads every source file instead. That is what lets the gate be exercised
 *   against a scratch tree in its own test; in a checkout with history it never runs.
 *
 * Usage:
 *   node scripts/check-source-literals.mjs [--base origin/main] [--quiet]
 *
 * Exit 1 when a changed source line adds a hardcoded string, and when a file named by the diff
 * cannot be read.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))

/** The tree the gate reads: the real one, or a scratch tree when the harness sets LH_GATE_ROOT. */
export const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : resolve(HERE, '..')

const TEST_FILE = /\.test\.(?:ts|tsx|mjs|js)$/
const SOURCE_DIRS = ['apps/web/app', 'apps/web/src']

/** The attributes whose literal is rendered to a reader. */
export const COPY_ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'label']

const ATTR_LITERAL = new RegExp(
  `(?<![-\\w])(?:${COPY_ATTRS.join('|')})\\s*=\\s*(["'])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`,
  'g',
)

/** The text between `>` and `<` on one line, which is a JSX text node when it carries no braces. */
const TEXT_NODE = />([^<>{}]+)</g

function unescape(text) {
  return text.replace(/\\(['"\\`])/g, '$1').replace(/\\n/g, '\n')
}

/**
 * Whether a string is copy a catalog could own.
 *
 * The exclusions are the whole point of this function; each one is a category that equals
 * user-visible text without being copy:
 * - fewer than two words, or no space at all: a status value, a test id, a single-word label;
 * - braces: a template with an interpolation in it, which this gate cannot judge;
 * - a URL, a path or an import specifier;
 * - a class list: every token lowercase, hyphenated or punctuated like a utility class, and no
 *   capital letter and no sentence punctuation anywhere, which is what separates `text-sm
 *   font-medium` from `Save your changes`;
 * - a call or an expression that leaked through the text-node match (`t('x')`, `format(n)`).
 */
export function isHardcodedCopy(raw) {
  const text = raw.trim()
  if (text.length < 3 || text.length > 300) return false
  if (!/\s/.test(text)) return false
  if (/[{}]/.test(text)) return false
  if (/https?:\/\/|^\/|^\.\/|^@\//.test(text)) return false
  if (/^\$|^&/.test(text)) return false
  if (/\b(?:t|k|c)\(/.test(text)) return false
  const words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []
  if (words.length < 2) return false
  if (!/[A-Z]/.test(text) && !/[.,!?;:]/.test(text)) return false
  if (/^[a-z0-9:\-.[\]/%(]+(?:\s+[a-z0-9:\-.[\]/%(]+)+$/.test(text)) return false
  return true
}

/** The words that start a JavaScript statement, which no JSX text node can start with. */
const STATEMENT_START = /^(?:return|const|let|var|if|for|while|await|throw|export|import|type|interface|function|switch|case|default|else|try|catch|finally|do|new|delete|yield|async|class|enum|declare|break|continue)\b/

/** Whether a whole line is bare JSX text rather than code. */
export function isProseLine(line) {
  const text = line.trim()
  if (!text || text.length < 3) return false
  if (STATEMENT_START.test(text)) return false
  if (/[<>{};=]/.test(text)) return false
  if (/^\/\/|^\*|^\/\*|^\)|^\]|^\}|^,/.test(text)) return false
  return isHardcodedCopy(text)
}

/** A line inside a multi-line `import { ... }` list: a member name, never copy. */
export function opensImportBlock(line) {
  const text = line.trim()
  if (!/^import\b/.test(text)) return false
  return !/\bfrom\s+['"]/.test(text) && !/;\s*$/.test(text)
}

/** A line that can be a member of an import list: `name,`, `type Name,`, `x as y,`, `}`. */
const IMPORT_MEMBER = /^(?:\}|\*|(?:type\s+)?[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?)\s*,?$/

/**
 * Whether a line closes the import block it is in.
 *
 * Three ways, and the third is the one that matters: the block closes on its own specifier
 * (`} from 'x'`), on a `;`, and on any line that could not be a member of an import list. That last
 * one is the cap. Without it an import that never closes - a truncated file, a stray `{` in a
 * comment - would swallow every line after it and turn findings into silence, which is worse than
 * the false positives this change exists to remove.
 */
export function closesImportBlock(line) {
  const text = line.trim()
  if (/\bfrom\s+['"]/.test(text) || /^['"]/.test(text) || /;\s*$/.test(text)) return true
  return !IMPORT_MEMBER.test(text)
}

/** A property line in an object or an options object: `key: value,` is a key, not a sentence. */
export function isPropertyLine(line) {
  return /^[A-Za-z_$][\w$]*\s*:\s*\S/.test(line.trim())
}

/** The hardcoded strings on one source line. */
export function literalsOnLine(line, options = {}) {
  const found = []
  const code = line.replace(/\/\/.*$/, '')
  for (const match of code.matchAll(ATTR_LITERAL)) {
    const text = unescape(match[2])
    if (isHardcodedCopy(text)) found.push({ text })
  }
  for (const match of code.matchAll(TEXT_NODE)) {
    const text = unescape(match[1]).replace(/\s+/g, ' ').trim()
    if (isHardcodedCopy(text)) found.push({ text })
  }
  if (found.length === 0 && !options.inConstruct && isProseLine(line)) found.push({ text: line.trim() })
  return found
}

/** Whether a path is a source file this gate reads: `.tsx`, not a test. */
export function isSourcePath(path) {
  return path.endsWith('.tsx') && !TEST_FILE.test(path)
}

/**
 * The lines this branch added, per changed source file:
 * `{ 'apps/web/src/components/X.tsx': Set([12, 13]) }`.
 *
 * Returns `null` when git cannot answer, which the caller treats as "read the whole tree" rather
 * than "nothing changed": a gate that reads a failed diff as an empty one is a report, not a gate.
 */
export function changedSourceLines(base, root = ROOT) {
  let diff
  try {
    diff = execFileSync(
      'git',
      ['diff', '--unified=0', '--diff-filter=AM', `${base}...HEAD`, '--', ...SOURCE_DIRS],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    )
  } catch {
    return null
  }
  const out = new Map()
  let file = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ b/')) {
      const path = line.slice('+++ b/'.length).trim()
      file = isSourcePath(path) ? path : null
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

/** Every source file under the two source roots, relative to the tree. */
export function sourceFiles(root = ROOT) {
  const out = []
  const walk = (dir) => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === '.next' || name === 'out') continue
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (isSourcePath(path)) out.push(path.slice(root.length + 1))
    }
  }
  for (const dir of SOURCE_DIRS) walk(join(root, dir))
  return out
}

/** Findings for one file: hardcoded strings on the given lines, or on every line when none given. */
export function findingsFor(file, src, lines) {
  const found = []
  let inImport = false
  src.split('\n').forEach((line, index) => {
    const lineNumber = index + 1
    let inConstruct = false
    if (inImport) {
      inConstruct = true
      if (closesImportBlock(line)) inImport = false
    } else if (opensImportBlock(line)) {
      inConstruct = true
      inImport = true
    } else if (isPropertyLine(line)) {
      inConstruct = true
    }
    if (lines && !lines.has(lineNumber)) return
    for (const hit of literalsOnLine(line, { inConstruct })) {
      found.push({ file, line: lineNumber, text: hit.text })
    }
  })
  return found
}

function main(argv) {
  const baseFlag = argv.indexOf('--base')
  const base = baseFlag === -1 ? process.env.CI_BASE || 'origin/main' : argv[baseFlag + 1]
  const quiet = argv.includes('--quiet')

  const changed = changedSourceLines(base)
  const wholeTree = changed === null
  const files = wholeTree ? sourceFiles() : [...changed.keys()]

  if (!quiet) {
    console.log(
      wholeTree
        ? 'source-literals: git did not answer, so every source file is read (no diff scope)'
        : `source-literals: ${files.length} changed source file(s) against ${base}`,
    )
  }

  const findings = files.flatMap((file) => {
    const path = join(ROOT, file)
    if (!existsSync(path)) return [{ file, line: 0, text: '(named by the diff, but not readable)' }]
    return findingsFor(file, readFileSync(path, 'utf8'), wholeTree ? null : changed.get(file))
  })

  for (const finding of findings) {
    console.log(
      `${finding.file}:${finding.line}: hardcoded string "${finding.text}" - key it and render it through t()`,
    )
  }
  if (findings.length > 0) {
    console.log(
      `\nsource-literals: ${findings.length} hardcoded string(s) added. Put the sentence in the catalog and render it through t().`,
    )
    return 1
  }
  if (!quiet) console.log('source-literals: no new hardcoded strings')
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  process.exit(main(process.argv.slice(2)))
}
