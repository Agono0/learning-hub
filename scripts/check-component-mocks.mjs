#!/usr/bin/env node
/**
 * Component-mock gate - run via `npm run check:component-mocks` (#3826).
 *
 * Two components were dead on mount in every locale and no test noticed, because the only tests
 * that mentioned them mocked them to `() => null` first: `FormFieldsEditor` and
 * `FormSettingsPanel` both called a translator they never bound, and
 * `apps/web/tests/dom/s43-forms-i18n-ar.test.tsx` stubbed both panels out before rendering the
 * workspace around them. A stub that cannot render is not a test of that component, so a component
 * whose only appearance in the suite is such a stub is a component nothing exercises.
 *
 * One rule, and it is about the component rather than the stub, because isolating a page from a
 * heavy child is legitimate and the suite does it 50 times:
 *
 *   component-stubbed-only: a module under `apps/web/src/components` that at least one test stubs
 *   with a factory that cannot render it (`() => null`, `null`, `{}`, or an object whose export is
 *   one of those), and that no test imports without stubbing. The component renders nowhere, and
 *   the stub is what keeps that invisible.
 *
 * A second, smaller rule guards the case a static check cannot read at all:
 *
 *   dynamic-mock-specifier: `vi.mock`/`vi.doMock` whose module specifier is a template literal that
 *   names a component path. The s43 test above mocks nine panels inside a `for` loop with a
 *   template, so a scan of literal specifiers misses exactly the mock that hid this. The finding
 *   says the mock cannot be checked, which is the honest verdict.
 *
 * Read with a balanced-argument scanner over the call text, not the compiler API: `typescript` in
 * this repo is an alias whose install ships the CLI only, so a gate that imported it could not run
 * where the check has to run. The scanner tracks quotes, template substitutions and nesting, so a
 * `vi.mock` inside a string or a comment is not a mock. What it cannot see is a stub built through
 * an intermediate const (`const stub = () => null; vi.mock(m, () => ({ X: stub }))`); that shape is
 * named here rather than guessed at.
 *
 * Baseline: `scripts/component-mocks-baseline.json` is a list of `{ key, stubbedBy, why }`, one
 * written reason per entry, the same shape the other gates use. A finding not in the baseline
 * fails. An entry that is no longer a finding fails (a stale allowance absorbs the next real one,
 * the rule `docs/known-red-baseline.md` states), and an entry with no `why` fails, because an
 * allowance nobody can read is not reviewable. `--write-baseline` records the current set with the
 * reasons already written preserved and new entries empty, so a fresh entry has to be given one
 * before the gate passes.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gateRoot } from './lib/baseline-paths.mjs'

const root = gateRoot(dirname(dirname(fileURLToPath(import.meta.url))))
const BASELINE = join(root, 'scripts', 'component-mocks-baseline.json')
const COMPONENT_ROOT = 'apps/web/src/components'
const TEST_ROOT = 'apps/web/tests'
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', 'coverage'])
const NOTE =
  'A component under apps/web/src/components that only ever appears in the suite as a stub that cannot render it, named by module path, or a vi.mock whose specifier is a template. One entry per key with a written reason. A run fails on a key that is not here, on an entry whose finding is gone, and on an entry with no why. `npm run check:component-mocks -- --write-baseline` records the current set.'

const slash = (p) => p.split('\\').join('/')

function walk(dir, match, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, match, out)
    else if (match.test(entry.name)) out.push(path)
  }
  return out
}

/** The file a specifier names, or null when it is a package, an alias this repo does not own, or nothing on disk. */
export function resolveSpecifier(spec, fromFile, rootDir) {
  let base = null
  if (spec.startsWith('@/')) base = join(rootDir, 'apps/web/src', spec.slice(2))
  else if (spec.startsWith('.')) base = join(dirname(fromFile), spec)
  if (!base) return null
  for (const candidate of [
    base,
    `${base}.tsx`,
    `${base}.ts`,
    `${base}.mts`,
    join(base, 'index.tsx'),
    join(base, 'index.ts'),
  ]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/**
 * The same text with comments blanked out, so a `vi.mock` written in a comment is not a mock. Same
 * length, so every offset and line number still points at the real file. Quotes are tracked, so a
 * `//` inside a string is left alone.
 */
export function stripComments(text) {
  const out = text.split('')
  let quote = null
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === quote) quote = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c
      continue
    }
    if (c === '/' && text[i + 1] === '/') {
      let j = i
      while (j < text.length && text[j] !== '\n') out[j++] = ' '
      i = j - 1
      continue
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      const stop = end === -1 ? text.length : end + 2
      let j = i
      while (j < stop) out[j++] = ' '
      i = stop - 1
      continue
    }
  }
  return out.join('')
}

/**
 * The text between the parenthesis that follows `open` and its match, or null when the call is not
 * closed. Quotes, template substitutions, comments and every kind of bracket are skipped, so a
 * comma inside a string does not split an argument.
 */
export function callArguments(text, open) {
  let depth = 0
  let i = open + 1
  let start = open + 1
  const args = []
  let quote = null
  for (; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === quote) quote = null
      continue
    }
    if (c === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i)
      if (nl === -1) return null
      i = nl
      continue
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      if (end === -1) return null
      i = end + 1
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c
      continue
    }
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) {
        if (c === ')') {
          const last = text.slice(start, i).trim()
          if (last) args.push(last)
          return args
        }
        return null
      }
      depth--
    } else if (c === ',' && depth === 0) {
      args.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  return null
}

/** `'…'` or `"…"` with nothing else in the argument: the specifier a static scan can follow. */
export function staticSpecifier(argument) {
  const match = /^(['"])([^'"\\]+)\1$/.exec(argument.trim())
  return match ? match[2] : null
}

/**
 * True when the factory hands back something that cannot render the real component: `() => null`,
 * `() => ({})`, `() => ({ Panel: () => null })`, `() => ({ Panel: null })`, or the block form
 * returning one of those.
 */
export function factoryIsStub(factory) {
  const text = String(factory ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return false
  if (/^(?:async )?\(\s*\)\s*=>\s*(?:null|undefined)\s*$/.test(text)) return true
  if (/^(?:async )?\(\s*\)\s*=>\s*\(?\s*\{\s*\}\s*\)?\s*$/.test(text)) return true
  if (/^(?:async )?\(\s*\)\s*=>\s*\{\s*return\s+(?:null|undefined|\{\})\s*;?\s*\}\s*$/.test(text))
    return true
  if (/^(?:async )?\(\s*\)\s*=>\s*\(\s*(?:null|undefined|\{\s*\})\s*\)\s*$/.test(text)) return true
  // an object factory whose export is a stub, or a literal null
  if (/(?::|,)\s*\(\s*\)\s*=>\s*(?:null|undefined)\b/.test(text)) return true
  if (/(?::|,)\s*(?:null|undefined)\s*(?:,|\}|$)/.test(text) && /\{/.test(text)) return true
  return false
}

/**
 * Every finding on the tree, plus the counts the verdict line reports. Exported so the gate's own
 * test can drive it over a scratch tree.
 */
export function scan(rootDir = root) {
  const findings = []
  // A module here that exports nothing capitalised is a hook or a helper, not a component: the
  // rule is about components, and `ui/use-confirm.tsx` is a hook the database tests stub on purpose.
  const componentFiles = new Set(
    walk(join(rootDir, COMPONENT_ROOT), /\.(tsx?|mts)$/)
      .filter((path) =>
        /^export\s+(?:default\s+)?(?:function|const|class)\s+[A-Z]|^export\s*\{[^}]*\b[A-Z]/m.test(
          readFileSync(path, 'utf8'),
        ),
      )
      .map((p) => slash(relative(rootDir, p))),
  )
  const tests = walk(join(rootDir, TEST_ROOT), /\.test\.tsx?$/)
  const stubbedBy = new Map()
  const importedBy = new Map()
  const add = (map, key, value) => {
    if (!map.has(key)) map.set(key, new Set())
    map.get(key).add(value)
  }
  const MOCK_CALL = /\bvi\s*\.\s*(?:mock|doMock)\s*\(/g

  for (const file of tests) {
    const rel = slash(relative(rootDir, file))
    const text = stripComments(readFileSync(file, 'utf8'))
    const imports = new Set()
    const stubs = new Set()

    for (const match of text.matchAll(/^[ \t]*import\s[^;]*?from\s*(['"])([^'"]+)\1/gm)) {
      const target = resolveSpecifier(match[2], file, rootDir)
      if (target) imports.add(slash(relative(rootDir, target)))
    }
    // A dynamic import mounts the real module too: `const { Panel } = await import('@/components/...')`.
    for (const match of text.matchAll(/\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g)) {
      const target = resolveSpecifier(match[2], file, rootDir)
      if (target) imports.add(slash(relative(rootDir, target)))
    }

    MOCK_CALL.lastIndex = 0
    let call
    while ((call = MOCK_CALL.exec(text))) {
      const open = call.index + call[0].length - 1
      const args = callArguments(text, open)
      if (!args || args.length === 0) continue
      const line = text.slice(0, call.index).split('\n').length
      const spec = staticSpecifier(args[0])
      if (spec) {
        const target = resolveSpecifier(spec, file, rootDir)
        if (target && factoryIsStub(args[1])) {
          const module = slash(relative(rootDir, target))
          stubs.add(module)
          add(stubbedBy, module, rel)
        }
      } else if (/^`/.test(args[0]) && /components/.test(args[0])) {
        findings.push({
          rule: 'dynamic-mock-specifier',
          key: `dynamic|${rel}`,
          at: `${rel}:${line}`,
        })
      }
    }

    for (const target of imports) if (!stubs.has(target)) add(importedBy, target, rel)
  }

  for (const [module, by] of stubbedBy) {
    if (!componentFiles.has(module)) continue
    if (importedBy.has(module)) continue
    findings.push({
      rule: 'component-stubbed-only',
      key: module,
      at: module,
      stubbedBy: [...by].sort(),
    })
  }

  findings.sort((a, b) => a.at.localeCompare(b.at))
  return { findings, files: tests.length, components: componentFiles.size }
}

function readBaseline() {
  if (!existsSync(BASELINE)) return requireBaseline(BASELINE, 'baseline')
  try {
    const parsed = JSON.parse(readFileSync(BASELINE, 'utf8'))
    return {
      note: parsed.note ?? NOTE,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    }
  } catch {
    return { note: NOTE, entries: [] }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { findings, files, components } = scan()
  const baseline = readBaseline()
  const byKey = new Map(baseline.entries.map((entry) => [entry.key, entry]))

  if (process.argv.includes('--write-baseline')) {
    const entries = findings.map((finding) => {
      const previous = byKey.get(finding.key)
      const entry = { key: finding.key, why: previous?.why ?? '' }
      if (finding.stubbedBy) entry.stubbedBy = finding.stubbedBy
      return entry
    })
    writeFileSync(BASELINE, `${JSON.stringify({ note: baseline.note, entries }, null, 2)}\n`)
    console.log(
      `component-mocks: wrote ${entries.length} entr(ies) to scripts/component-mocks-baseline.json`,
    )
    process.exit(0)
  }

  const fresh = findings.filter((finding) => !byKey.has(finding.key))
  const current = new Set(findings.map((finding) => finding.key))
  const stale = baseline.entries.filter((entry) => !current.has(entry.key))
  const unreasoned = baseline.entries.filter((entry) => !String(entry.why ?? '').trim())
  const missingFiles = baseline.entries.filter(
    (entry) =>
      entry.key.includes('/') &&
      !entry.key.startsWith('dynamic|') &&
      !existsSync(join(root, entry.key)),
  )

  let failed = false
  for (const finding of findings) {
    if (byKey.has(finding.key)) continue
    failed = true
    const by = finding.stubbedBy ? ` (stubbed by ${finding.stubbedBy.join(', ')})` : ''
    console.error(`${finding.rule}: ${finding.at}${by}`)
  }
  for (const entry of stale) {
    failed = true
    console.error(`baselined entry no longer a finding: ${entry.key}`)
  }
  for (const entry of unreasoned) {
    failed = true
    console.error(`baselined entry has no why: ${entry.key}`)
  }
  for (const entry of missingFiles) {
    failed = true
    console.error(`baselined entry names a file that is not there: ${entry.key}`)
  }

  if (failed) {
    console.error(
      `component-mocks: ${findings.length} finding(s), ${fresh.length} not in the baseline, ${stale.length} stale, ${unreasoned.length} without a why (${files} test file(s), ${components} component file(s))`,
    )
    process.exit(1)
  }
  console.log(
    `component-mocks: ok (${findings.length} baselined finding(s), 0 new, ${files} test file(s), ${components} component file(s))`,
  )
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-component-mocks: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
