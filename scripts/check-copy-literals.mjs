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
 * The baseline itself is checked whole-tree, because slack has no diff to hide in: an entry whose
 * test no longer types that literal is allowance the next one spends, so it fails the run and
 * `--prune` drops it.
 *
 * Two kinds of finding look alike and take different fixes. A test that asserts the app's own
 * sentence imports it, so a copy change reaches the test. A fixture label that merely equals a
 * catalog string (`'Live'` or `'Revoked'` used as a name, a group title, a row id) is not that
 * assertion: renaming the fixture is an accepted fix. Importing a catalog key that has nothing to do
 * with what the fixture means, only to make this check quiet, is not an accepted fix, because it
 * ties the fixture to copy it does not describe.
 *
 * What a literal is compared with, so the next person knows what "covered" means here:
 * - The raw value of every catalog entry, and of every English string in the surface string modules
 *   (`*-strings.ts`, `strings.ts` beside a page). Arabic is left out: its digits and plural forms
 *   render differently, so a matcher built from it would be a guess.
 * - A whole rendering of a template with an argument: `The last backup was 21 days ago.` for
 *   `The last backup was {days} days ago.`, plural cases included.
 * - A piece of such a rendering, as `toContain('Overdue by 3 days')` asserts a piece of
 *   `Overdue by {days} days`. The piece must carry at least 12 fixed characters of the template and
 *   at least 60% of its own length must be that fixed text.
 * - A regex literal read the same way: `getByText(/Overdue by \d+ days/)` reads as
 *   `Overdue by {days} days`, with the regex wildcard standing for the argument.
 *
 * Limits, because the next person will assume it covers more:
 * - Inline component copy is invisible. This only sees strings that a catalog or a surface string
 *   module owns.
 * - A literal has to look like copy before it is compared with anything, and `isCopyShaped` is where
 *   that lives. It needs at least one letter or digit, and then either two words or twelve characters
 *   with a letter in them. A punctuation mark (`'*'`, `'%'`) and a single short word (`'Continue'`,
 *   `'Settings'`) are an operator, a fixture value or a label, not a sentence: 60% of this gate's
 *   whole-tree findings were exactly that. The cost is that a one-word button label typed as a
 *   literal is invisible here. That is the deliberate trade: the alternative is a ratchet that fails
 *   a db lane over a `*` fixture, gets muted within a day, and protects nothing.
 * - A single lowercase word is exempt as a status value too (`'failed'`, `'failing'`), the carve-out
 *   this gate started with.
 * - A piece of an argument-less string is not matched. `toContain('the answer')` inside a sentence
 *   that has no argument is a piece of static copy, which this gate already owns whole; matching
 *   pieces of static copy would fire on every fixture label that happens to appear in a sentence.
 * - A template with fewer than 12 fixed characters is skipped: it matches unrelated strings.
 * - A tie between two templates that share a token set is not a finding.
 * - Concatenated copy, `${a} ${b}`, and text built in a component is not seen.
 *
 * Usage:
 *   node scripts/check-copy-literals.mjs [--base origin/main] [--quiet]
 *   node scripts/check-copy-literals.mjs --migrate-keys [--baseline <file>]
 *
 * Exit 1 when a changed test file adds a literal equal to a live catalog string, and when
 * `--migrate-keys` had to drop baseline entries it could not map (#3941).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadTypeScript } from './lib/typescript-tool.mjs'
import {
  buildRenderedIndex,
  fragmentHit,
  isTestTitle,
  regexText,
  renderedHit,
} from './lib/copy-templates.mjs'
import { reportSlack } from './lib/baseline-slack.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '..')
/** A failure of the check itself, not a finding: reported plainly and exits 2. */
export class GateError extends Error {}

/**
 * The most entries the baseline may hold, counting every one in the file: the 848 raw-template
 * entries plus the 274 assertions on rendered copy that were already in the tree when the gate
 * learned to see them (#3941). Legacy debt: the number may only fall. Adding an entry, of any kind,
 * needs this raised in review with a reason, and `--seed-rendered` refuses to run.
 */
export const BASELINE_CEILING = 1122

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

/**
 * Every catalog value with the file and key it came from. A baseline entry is keyed on this pair
 * rather than on the rendered text: a rewording the test follows then keeps the same entry instead
 * of turning a live one into permanent slack (issue #3751).
 */
export function catalogEntries(root = REPO) {
  const values = new Map()
  const dir = join(root, 'packages/core/src/i18n/catalogs')
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (!/\.ts$/.test(name) || TEST_FILE.test(name)) continue
      else {
        const rel = relative(root, p)
        for (const m of readFileSync(p, 'utf8').matchAll(
          /['"]([\w.-]+)['"]\s*:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/g,
        ))
          values.set(unescape(m[3]), { file: rel, key: m[1] })
      }
    }
  }
  walk(dir)
  return values
}

/**
 * Every catalog value keyed by the pair it came from, `file:key` -> text.
 *
 * `catalogEntries` above is keyed by the value, so two entries that share an English sentence keep
 * only the last descriptor and the older pair disappears - and a baseline line naming the older pair
 * then read as a key the catalog no longer has, which is a stale report for a live entry. The
 * documented remedy for a stale line is to delete it, so a false stale is the one finding this gate
 * must never produce. Keying on the pair cannot collide: two entries with the same sentence are two
 * keys here, and both stay findable.
 */
export function catalogPairs(root = REPO) {
  const pairs = new Map()
  const dir = join(root, 'packages/core/src/i18n/catalogs')
  if (!existsSync(dir)) return pairs
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) {
        walk(p)
        continue
      }
      if (!/\.ts$/.test(name) || TEST_FILE.test(name)) continue
      const rel = relative(root, p)
      for (const m of readFileSync(p, 'utf8').matchAll(
        /['"]([\w.-]+)['"]\s*:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/g,
      ))
        pairs.set(`${rel}:${m[1]}`, unescape(m[3]))
    }
  }
  walk(dir)
  return pairs
}

/**
 * English catalog templates with an argument, as `{ pair, value }`. Arabic is left out: its digits
 * and plural forms render differently, so a matcher built from it would be a guess.
 */
export function englishTemplates(root = REPO) {
  const out = []
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (!/\.ts$/.test(name) || TEST_FILE.test(name)) continue
      else if (name === 'registry.ts' || name === 'ar.ts' || /\.ar\.ts$/.test(name)) continue
      else {
        const rel = relative(root, p)
        for (const m of readFileSync(p, 'utf8').matchAll(
          /['"]([\w.-]+)['"]\s*:\s*(['"])((?:\\.|(?!\2)[^\\])*)\2/g,
        ))
          out.push({ pair: `${rel}:${m[1]}`, value: unescape(m[3]) })
      }
    }
  }
  walk(join(root, 'packages/core/src/i18n/catalogs'))
  for (const file of surfaceStringFiles(root)) {
    const rel = relative(root, file)
    for (const m of readFileSync(file, 'utf8').matchAll(SURFACE_PAIR)) {
      const value = unescape(m[4])
      // An Arabic value renders its digits and plurals its own way; only English is indexed.
      if (/[\u0600-\u06FF]/.test(value)) continue
      out.push({ pair: `${rel}:${m[1] ?? m[2]}`, value })
    }
  }
  return out
}

/**
 * The string modules that sit beside a surface instead of in the shared catalogs: `aliases-strings.ts`,
 * `form-strings.ts`, `practice-studio/strings.ts`. They are copy the same way a catalog is, so a test
 * that asserts one of their sentences has to be a finding too (#3941).
 */
const SURFACE_FILE = /(?:^|[\\/])[\w.-]*strings\.ts$/

function surfaceStringFiles(root) {
  const out = []
  const roots = [join(root, 'apps/web/src')]
  const pkgs = join(root, 'packages')
  for (const name of readdirSync(pkgs)) {
    const dir = join(pkgs, name, 'src')
    if (existsSync(dir)) roots.push(dir)
  }
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) {
        if (name === 'node_modules' || name === 'tests' || name === '__tests__') continue
        walk(p)
      } else if (
        SURFACE_FILE.test(p) &&
        !/\.test\.ts$/.test(name) &&
        !/\.d\.ts$/.test(name) &&
        !/\.ar\.ts$/.test(name)
      )
        out.push(p)
    }
  }
  for (const dir of roots) if (existsSync(dir)) walk(dir)
  return out
}

/**
 * A pair in a surface string module: `title: 'Other names for this page'`, or the same with a quoted
 * key. Anchored on the `{` or `,` before it so a colon inside a sentence is not a pair.
 */
const SURFACE_PAIR =
  /(?:^|[,{[(\n])\s*(?:['"]([\w.-]+)['"]|([A-Za-z_$][\w$]*))\s*:\s*(['"])((?:\\.|(?!\3)[^\\])*)\3/g

/** The site key a baseline entry uses for one test file and one catalog key. */
export function siteKey(hit, testFile) {
  return `${hit.file}:${hit.key}|${testFile}`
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
  // A literal has to look like copy before it is compared with anything (#3941). A punctuation mark
  // ('*', '%', ', ') and a single short word ('Continue', 'Settings') are an operator, a fixture value
  // or a label, not a sentence: 60% of this gate's whole-tree findings were exactly that, and a gate
  // that fails a db lane over a `*` fixture is a gate somebody mutes.
  if (!/[\p{L}\p{N}]/u.test(text)) return false
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  return words.length >= 2 || (text.length >= 12 && /\p{L}/u.test(text))
}

/** String literals in a test file, with the line they start on. */
/**
 * Syntax errors in a source file, as `{ line, message }`.
 *
 * The scanner below is per line, so it cannot tell a closed string from one a bare apostrophe ended
 * early: `describe('the page's own footnotes')` reads as the literal `the page`, which can match a
 * catalog value and be reported as a copy decision. A file that does not parse has no literals to
 * read, so the gate asks the compiler instead of guessing.
 */
export async function syntaxErrors(src, file = 'input.ts') {
  const ts = await loadTypeScript()
  const source = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  return (source.parseDiagnostics ?? []).map((d) => {
    const { line } = source.getLineAndCharacterOfPosition(d.start)
    return { line: line + 1, message: ts.flattenDiagnosticMessageText(d.messageText, ' ') }
  })
}

export function literalsIn(src) {
  const out = []
  const stripped = stripComments(src)
  stripped.split('\n').forEach((line, i) => {
    // Second pass, unchanged from before: a line comment is prose about the law, not the law.
    const code = line.replace(/\/\/.*$/, '')
    for (const m of code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      out.push({ line: i + 1, text: unescape(m[2]) })
    }
    // A regex literal asserts copy too when it is written where a matcher takes one
    // (`getByText(/Overdue by \d+ days/)`): read its source as a literal, wildcards kept.
    for (const m of code.matchAll(
      /(?:[(,=:[!&|?{};]|^)\s*\/((?:\\.|\[[^\]]*\]|[^/\n\\])+)\/[dgimsuvy]*/g,
    )) {
      out.push({ line: i + 1, text: regexText(m[1]), raw: `/${m[1]}/`, regex: true })
    }
  })
  return out
}

/**
 * The commits one run compares, resolved once so the log can name them (#3944): what `base`
 * resolved to, the merge base with HEAD, and HEAD itself.
 *
 * `worktree` is true when the base resolves to HEAD: that comparison is the working tree's own
 * changes, staged or not, so there is no commit range to name.
 */
export function diffRange(base, root = REPO) {
  const git = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    const head = git(['rev-parse', 'HEAD']).trim()
    const baseSha = git(['rev-parse', '--verify', `${base}^{commit}`]).trim()
    if (baseSha === head) return { base, baseSha, mergeBase: head, head, worktree: true }
    const mergeBase = git(['merge-base', base, 'HEAD']).trim()
    return { base, baseSha, mergeBase, head, worktree: false }
  } catch (error) {
    const why = String(error.stderr || error.message)
      .trim()
      .split('\n')[0]
    throw new GateError(
      `copy-literals: cannot diff against ${base} (${why}). ` +
        'Fetch it (a shallow clone has no merge base: git fetch --unshallow) or pass --base <sha>. ' +
        'The gate did not check anything.',
    )
  }
}

/**
 * The sentence to refuse with when the run has nothing to compare, or null when it does.
 *
 * `--base HEAD` is the working-tree case diffRange names: changedTestLines diffs HEAD itself, so a
 * dirty tree is compared and this returns null. Only a clean tree leaves that comparison empty, and
 * an empty pass is the thing this guard exists to stop. An unresolvable base never reaches this:
 * diffRange throws GateError with the fetch advice, which is the louder report.
 */
export function uncomparableRange(resolved, root = REPO) {
  if (!resolved.worktree) return null
  const status = execFileSync('git', ['status', '--porcelain'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (status.trim() !== '') return null
  return `copy-literals: cannot verify against ${resolved.base}: it resolves to HEAD and the working tree is clean, so the comparison range is empty`
}

/** The commit before `sha`, or null when it has no parent (a root commit). */
export function parentCommit(sha, root = REPO) {
  try {
    return execFileSync('git', ['rev-parse', '--verify', `${sha}^`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  } catch {
    return null
  }
}

/**
 * The base and range this run should compare, with the one fallback the gate needs to report on main.
 *
 * A base that resolves to HEAD on a clean tree leaves an empty range, and refusing it is right: an
 * empty pass is the thing this guard exists to stop. But on `main` itself - and on any clean
 * checkout where `origin/main` *is* HEAD - that refusal is every run, so the gate could never report
 * there at all (#6624). The change that matters on main is the commit HEAD just received, so the
 * fallback compares `HEAD^..HEAD` and says so. A root commit has no parent and still refuses,
 * because there is genuinely nothing to compare.
 */
export function resolveRange(base, { root = REPO, maintenance = false } = {}) {
  let effectiveBase = base
  let range = diffRange(effectiveBase, root)
  if (!maintenance && uncomparableRange(range, root)) {
    const parent = parentCommit(range.head, root)
    if (parent) {
      effectiveBase = parent
      range = diffRange(effectiveBase, root)
      return {
        base: effectiveBase,
        range,
        note:
          `copy-literals: ${base} resolves to HEAD and the working tree is clean, so this run ` +
          `compares the commit HEAD just received (${parent.slice(0, 12)})`,
      }
    }
  }
  return { base: effectiveBase, range, note: null }
}

/**
 * The base to compare when the caller named none.
 *
 * `origin/main` is the right base on a branch. On `main` itself it resolves to `HEAD`, the range is
 * empty, and the gate can never report: the refusal below is correct and the outcome is useless
 * (#6624). There the last commit is the change worth reading, so the base becomes `HEAD^`, which is
 * still a real comparison rather than a pass over nothing. A dirty tree keeps `origin/main`: the
 * working-tree comparison is the one the caller meant, and `uncomparableRange` lets it through.
 */
export function defaultBase(root = REPO) {
  const git = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    if (git(['status', '--porcelain']).trim() !== '') return 'origin/main'
    const head = git(['rev-parse', 'HEAD']).trim()
    const base = git(['rev-parse', '--verify', 'origin/main^{commit}']).trim()
    if (base !== head) return 'origin/main'
    git(['rev-parse', '--verify', 'HEAD^'])
    return 'HEAD^'
  } catch {
    return 'origin/main'
  }
}

/**
 * The lines this branch added, per changed test file: `{ 'packages/core/tests/x.test.ts': Set([12,13]) }`.
 * A modified line counts as added, which is what a changed assertion is.
 *
 * `resolved` is `diffRange(base)` when the caller already holds it, so one run names and uses the
 * same commits.
 */
export function changedTestLines(base, root = REPO, resolved = diffRange(base, root)) {
  const git = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  // `--base HEAD` used to diff HEAD...HEAD: empty, so the gate scanned nothing and passed.
  // Against HEAD the added lines are the working tree's, staged or not.
  const range = resolved.worktree ? ['HEAD'] : [`${base}...HEAD`]
  const diff = git([
    'diff',
    '--unified=0',
    '--diff-filter=AM',
    ...range,
    '--',
    'apps/web/tests',
    'packages',
  ])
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
export function newFindings(file, src, catalogs, baseline, lines, rendered) {
  const found = []
  const srcLines = src.split('\n')
  for (const { line, text, raw, regex } of literalsIn(src)) {
    if (lines && !lines.has(line)) continue
    if (!isCopyShaped(text)) continue
    const hit = catalogs.get(text)
    if (hit === undefined) {
      // Not a raw template. A test asserts what the user reads, so also look for a rendering of
      // one ("21 days ago" for "{days} days ago") and for a piece of one ("Overdue by 3 days" for
      // "Overdue by {days} days"); see scripts/lib/copy-templates.mjs for limits.
      const title = !regex && isTestTitle(srcLines[line - 1] ?? '', text)
      const render =
        rendered && !title && (renderedHit(rendered, text) ?? fragmentHit(rendered, text))
      if (render) {
        const site = `${render.pair}|${file}`
        if (!(site in baseline))
          found.push({
            file,
            line,
            text: raw ?? text,
            key: render.pair.split(':').slice(1).join(':'),
          })
      }
      continue
    }
    // A catalog-entry map keys the site on the catalog pair; a plain text->key map keeps the old
    // site key, so callers that only have the strings still work.
    const keyed = typeof hit === 'object' && hit !== null
    const key = keyed ? hit.key : hit
    const site = keyed ? siteKey(hit, file) : `${file}:${line}|${text}`
    if (site in baseline) continue
    found.push({ file, line, text, key })
  }
  return found
}

/**
 * Baseline entries the tree no longer justifies: the file is gone, the file no longer types that
 * literal anywhere, or the literal is no longer a live catalog string. The line in the key is not
 * part of the test: an edit above a literal moves its line without removing it, and a check that
 * failed on that would be red on every branch that touched the file. The new-finding scan is diff-scoped
 * on purpose, but slack has no diff to hide in, so this walks every file the baseline names.
 */
export function staleEntries(baseline, catalogs, root = REPO, rendered, pairs = catalogPairs(root)) {
  const byFile = new Map()
  const byCatalogKey = new Map()
  for (const [text, v] of catalogs)
    if (typeof v === 'object' && v !== null) byCatalogKey.set(`${v.file}:${v.key}`, text)
  const texts = (file) => {
    if (!byFile.has(file)) {
      const abs = join(root, file)
      byFile.set(
        file,
        existsSync(abs)
          ? new Set(literalsIn(readFileSync(abs, 'utf8')).map((literal) => literal.text))
          : null,
      )
    }
    return byFile.get(file)
  }
  const out = []
  for (const entry of Object.keys(baseline)) {
    const lastBar = entry.lastIndexOf('|')
    if (lastBar !== -1 && TEST_FILE.test(entry.slice(lastBar + 1))) {
      // `<catalog file>:<catalog key>|<test file>`: stale when the catalog key is gone, the test
      // file is gone, or the test file no longer types the value that key holds today.
      const left = entry.slice(0, lastBar)
      const testFile = entry.slice(lastBar + 1)
      const colon = left.indexOf(':')
      // The pair map first: it is the only lookup that survives two catalog entries sharing one
      // English sentence. `byCatalogKey` stays as the fallback so a caller that hands in its own
      // value-keyed map (the tests do) keeps the behaviour it was written against.
      const text = colon === -1 ? undefined : (pairs.get(left) ?? byCatalogKey.get(left))
      const matchers = rendered?.byPair.get(left) ?? []
      if (text === undefined && matchers.length === 0) {
        out.push(entry)
        continue
      }
      const typed = texts(testFile)
      const typesRaw = text !== undefined && typed?.has(text)
      const typesRendering = matchers.some((m) => [...(typed ?? [])].some((t) => m.regex.test(t)))
      if (!typed || !(typesRaw || typesRendering)) out.push(entry)
      continue
    }
    const sep = entry.indexOf(':')
    const bar = entry.indexOf('|')
    if (sep === -1 || bar === -1 || bar < sep) {
      out.push(entry)
      continue
    }
    const file = entry.slice(0, sep)
    const text = entry.slice(bar + 1)
    if (!catalogs.has(text)) {
      out.push(entry)
      continue
    }
    const typed = texts(file)
    if (!typed || !typed.has(text)) out.push(entry)
  }
  return out.sort()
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

/**
 * The reader for `packages/core/src/shells/unavailable.ts`'s `wordingCheck` (AMB-3605 rule 2, AMB-2).
 * A shell that cannot do something is disabled with the shell named and never promised a date, so
 * this runs over every catalog string rather than one key family: the first two it found were
 * `settings.world.integration.*.hint`, and nothing about that key shape made them special.
 *
 * `planned` is left out here, and enforced only where the caller knows the copy is about a feature's
 * availability. Sixty-four catalog lines say it about a block of time ("Planned now: 25 min", "past
 * the planned end"), so a substring match over the catalog would accuse the schedule and bury the
 * promise. The list is filtered rather than restated, so a phrase added to the module later is
 * enforced here by default.
 */
export const PROMISE_WORDING_EXCLUDED = ['planned']

export async function wordingCopyFindings(catalogs = catalogStrings(), root = REPO) {
  const shells = await import(
    pathToFileURL(join(root, 'packages/core/src/shells/unavailable.ts')).href
  )
  const phrases = shells.PROHIBITED_WORDING.filter(
    (phrase) => !PROMISE_WORDING_EXCLUDED.includes(phrase),
  )
  const findings = []
  for (const [text, key] of catalogs) {
    const review = shells.wordingCheck(text, phrases)
    if (!review.clean)
      findings.push(`${key}: shell copy promises a feature's arrival: "${review.found.join('", "')}"`)
  }
  return findings
}

/** One line naming the commits a run compared, so a pass can be checked against them (#3944). */
function describeRange({ base, baseSha, mergeBase, head, worktree }) {
  const short = (sha) => sha.slice(0, 12)
  if (worktree) {
    return (
      `${short(head)} plus the working tree, staged and unstaged ` +
      `(base ${base} -> ${short(baseSha)})`
    )
  }
  return `${short(mergeBase)}..${short(head)} (base ${base} -> ${short(baseSha)})`
}

async function main(argv) {
  const baseFlag = argv.indexOf('--base')
  const base = baseFlag === -1 ? defaultBase() : argv[baseFlag + 1]
  const quiet = argv.includes('--quiet')
  // A path, so a migration can be proved against a fixture instead of the tree's own baseline.
  const baselineFlag = argv.indexOf('--baseline')
  const baselinePath = baselineFlag === -1 ? BASELINE_PATH : argv[baselineFlag + 1]
  const catalogs = catalogStrings()
  const entries = catalogEntries()
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'))
  const rendered = buildRenderedIndex(englishTemplates())
  // --seed-rendered and --migrate-keys rewrite the baseline and judge their own result; neither
  // reads the comparison, so an empty one is not their problem and refusing here would stop them.
  const maintenance = argv.includes('--seed-rendered') || argv.includes('--migrate-keys')
  let range
  let changed
  let baseNote = null
  try {
    const resolved = resolveRange(base, { maintenance })
    range = resolved.range
    baseNote = resolved.note
    // A range that resolves to HEAD on a clean tree is empty: the gate would scan nothing and pass.
    // resolveRange falls back to the commit HEAD just received when there is one, so what reaches
    // here is the case where there is genuinely nothing to compare.
    const uncomparable = maintenance ? null : uncomparableRange(range)
    if (uncomparable) {
      console.error(uncomparable)
      return 2
    }
    changed = changedTestLines(resolved.base, REPO, range)
  } catch (error) {
    if (!(error instanceof GateError)) throw error
    console.log(error.message)
    return 2
  }
  const files = [...changed.keys()]

  if (!quiet) {
    console.log(
      `copy-literals: ${catalogs.size} catalog strings, ${Object.keys(baseline).length} baselined, ${files.length} changed test files against ${base}`,
    )
    console.log(`copy-literals: range ${describeRange(range)}`)
    if (baseNote) console.log(baseNote)
    // A run over no changed files is not a verdict about the tree: nothing was read. Saying which
    // it is keeps "I looked and it is clean" apart from "I was not asked to look" (#6089). The
    // stale check below still covers the whole tree, so a drifted baseline is still reported here.
    if (files.length === 0) {
      console.log(
        'copy-literals: 0 changed test files, so this run says nothing about the tree; the baseline check below still covers it',
      )
    }
  }

  // A file that does not parse is not a copy finding. Before anything is read for literals, ask the
  // compiler whether each changed file parses; if one does not, nothing here has been measured, and
  // the run says so with exit 2 rather than reporting a fragment of a broken string as copy.
  const broken = []
  for (const f of files) {
    const errors = await syntaxErrors(readFileSync(join(REPO, f), 'utf8'), f)
    if (errors.length > 0) broken.push({ file: f, errors })
  }
  if (broken.length > 0) {
    for (const { file, errors } of broken)
      for (const e of errors) console.error(`${file}:${e.line}: does not parse - ${e.message}`)
    console.error(
      `copy-literals: ${broken.length} changed file(s) do not parse, so no literal was compared. Fix the syntax and run again.`,
    )
    return 2
  }

  const findings = files.flatMap((f) =>
    newFindings(
      f,
      readFileSync(join(REPO, f), 'utf8'),
      entries,
      baseline,
      changed.get(f),
      rendered,
    ),
  )
  for (const f of findings) {
    console.log(
      `${f.file}:${f.line}: "${f.text}" is the catalog string for ${f.key} - import it if this asserts the app's sentence, rename it if it is a fixture label`,
    )
  }
  const motion = await motionCopyFindings(catalogs)
  for (const line of motion) console.log(line)
  const wording = await wordingCopyFindings(catalogs)
  for (const line of wording) console.log(line)
  const stale = staleEntries(baseline, entries, REPO, rendered)

  const total = Object.keys(baseline).length
  if (total > BASELINE_CEILING) {
    console.log(
      `copy-literals: the baseline holds ${total} entries, above its ceiling of ${BASELINE_CEILING}. ` +
        'Use the catalog string in the test (copy(key, params)) instead of adding an entry.',
    )
    return 1
  }
  if (argv.includes('--seed-rendered')) {
    if (total > 0) {
      console.log(
        'copy-literals: the rendered seed was taken once; remove entries, do not add them',
      )
      return 1
    }
    // One-off: baseline every assertion on rendered copy already in the tree, so the gate starts
    // green and only new ones fail. Each entry is `<catalog file>:<key>|<test file>`.
    const next = { ...baseline }
    let added = 0
    const walkTests = (dir) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === '.git') continue
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walkTests(p)
        else if (TEST_FILE.test(name)) {
          const rel = relative(REPO, p)
          const src = readFileSync(p, 'utf8')
          const lines = src.split('\n')
          for (const { line, text } of literalsIn(src)) {
            if (entries.has(text) || isTestTitle(lines[line - 1] ?? '', text)) continue
            const hit = renderedHit(rendered, text)
            if (!hit) continue
            const site = `${hit.pair}|${rel}`
            if (!(site in next)) {
              next[site] = `rendered:${hit.pair.split(':').slice(1).join(':')}`
              added += 1
            }
          }
        }
      }
    }
    for (const top of ['apps', 'packages']) walkTests(join(REPO, top))
    writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`)
    console.log(`copy-literals: baselined ${added} assertion(s) on rendered copy`)
    return 0
  }
  if (argv.includes('--migrate-keys')) {
    const next = {}
    const lost = []
    let collapsed = 0
    for (const [entry, value] of Object.entries(baseline)) {
      const bar = entry.indexOf('|')
      const sep = entry.indexOf(':')
      const text = bar === -1 ? '' : entry.slice(bar + 1)
      const testFile = sep === -1 ? '' : entry.slice(0, sep)
      const hit = entries.get(text)
      if (!hit || !testFile || !TEST_FILE.test(testFile)) {
        lost.push(entry)
        continue
      }
      const key = siteKey(hit, testFile)
      if (key in next) collapsed += 1
      next[key] = value
    }
    writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`)
    console.log(
      `copy-literals: migrated ${Object.keys(next).length} entries to catalog keys, ${collapsed} collapsed onto an entry already there, ${lost.length} could not be mapped and were dropped`,
    )
    for (const entry of lost.slice(0, 20)) console.log(`  unmapped: ${entry}`)
    // Dropping an entry is the one thing this mode does that nobody reads: it reports the count and
    // used to exit 0 anyway, so a migration that lost 50 entries looked like a clean one (#3941).
    return lost.length > 0 ? 1 : 0
  }
  if (argv.includes('--prune')) {
    if (stale.length === 0) {
      console.log('copy-literals: no stale baseline entries')
      return 0
    }
    const kept = Object.fromEntries(
      Object.entries(baseline).filter(([entry]) => !stale.includes(entry)),
    )
    writeFileSync(baselinePath, `${JSON.stringify(kept, null, 2)}\n`)
    console.log(`copy-literals: dropped ${stale.length} stale baseline entries`)
    return 0
  }
  if (findings.length > 0 || motion.length > 0 || wording.length > 0) {
    if (findings.length > 0)
      console.log(
        `\n${findings.length} new copy literal(s). If the test asserts the app's sentence, import the string from the catalog. If it is a fixture label that happens to equal a catalog string ('Live', 'Revoked' used as a name), renaming the fixture is an accepted fix; importing an unrelated key just to satisfy this check is not.`,
      )
    return 1
  }
  if (
    reportSlack({
      gate: 'copy-literals',
      entries: stale,
      command: 'node scripts/check-copy-literals.mjs --prune',
      unit: 'baselined literal(s)',
    })
  ) {
    return 1
  }
  if (!quiet) {
    console.log(
      `copy-literals: no new literals in ${files.length} changed test file${files.length === 1 ? '' : 's'}`,
    )
  }
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
