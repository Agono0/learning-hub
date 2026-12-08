/**
 * Every failure sentence names its noun with a catalog key, in both factories that take a `what`.
 *
 * `writeFailureText` and `loadFailureText` hand their `what` to `localizedFailureWords`
 * (`src/lib/failure-words.ts`), which speaks the reader's language only when `what` is a catalog key
 * that resolves in that language. A raw English noun returns null and the whole sentence stays
 * English, which on an Arabic screen is a sentence in the wrong language rather than a wrong word.
 *
 * Before this test, 171 `writeFailureText` sites and 20 `loadFailureText` sites passed English
 * nouns. Fixing them one at a time is what lets the next one in, so the rule is checked over the
 * source instead: the argument is a `failure.what.*` key, and that key exists in both catalogs.
 *
 * This reads files, it does not render. `tests/dom/failure-follows-language.test.tsx` owns what the
 * sentences actually say.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'

const WEB_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCANNED = ['app', 'src'].map((d) => join(WEB_ROOT, d))

/** Both factories take `(err, what)`: the noun is the second argument. */
const FACTORIES = ['writeFailureText', 'loadFailureText', 'reportWriteFailure']
const KEY_ARG = /^'failure\.what\.[A-Za-z0-9]+'$/
/**
 * A bare identifier is a pass-through: `databaseRefusalText` forwards its own `what` to the factory,
 * and the call sites that pass into it are scanned here too, so the noun is still policed one level
 * up. Everything else - a literal, a `t()` call, a template - has to be a key.
 */
const PASS_THROUGH = /^[A-Za-z_$][\w$]*$/

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) sourceFiles(path, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(path)
  }
  return out
}

/**
 * The argument list of the call whose `(` ends at `open`, split at top-level commas. Strings and
 * nested brackets are skipped so a call spread over several lines still yields its own arguments.
 */
function callArguments(src: string, open: number): string[] {
  const args: string[] = []
  let depth = 0
  let current = ''
  let quote: string | null = null
  for (let i = open + 1; i < src.length; i++) {
    const char = src[i]!
    if (quote) {
      current += char
      if (char === '\\') current += src[++i] ?? ''
      else if (char === quote) quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      current += char
      continue
    }
    if (char === '(' || char === '[' || char === '{') depth++
    if (char === ')' && depth === 0) {
      args.push(current)
      return args
    }
    if (char === ')' || char === ']' || char === '}') depth--
    if (char === ',' && depth === 0) {
      args.push(current)
      current = ''
      continue
    }
    current += char
  }
  args.push(current)
  return args
}

interface Site {
  where: string
  what: string
}

function sites(): Site[] {
  const found: Site[] = []
  for (const file of SCANNED.flatMap((d) => sourceFiles(d))) {
    const src = readFileSync(file, 'utf8')
    if (!FACTORIES.some((f) => src.includes(f))) continue
    const pattern = new RegExp(`(?<![\\w.$])(${FACTORIES.join('|')})\\s*\\(`, 'g')
    for (const match of src.matchAll(pattern)) {
      const lineStart = src.lastIndexOf('\n', match.index) + 1
      const before = src.slice(lineStart, match.index)
      // An import and a doc comment mention the name without calling it.
      if (/^\s*(import|export)\b/.test(before) || /\bfrom\s+$/.test(before)) continue
      if (/^\s*(\*|\/\/)/.test(before)) continue
      const open = match.index + match[0].length - 1
      const what = (callArguments(src, open)[1] ?? '').trim()
      const line = src.slice(0, match.index).split('\n').length
      found.push({ where: `${relative(WEB_ROOT, file)}:${line}`, what })
    }
  }
  return found
}

const ALL = sites()

function report(bad: Site[]): string {
  return bad.map((s) => `  ${s.where} passes ${s.what}`).join('\n')
}

describe('the noun in a failure sentence is a catalog key', () => {
  it('finds the call sites it is meant to police', () => {
    // A rename or a move that hides the calls would otherwise turn every assertion below green.
    expect(ALL.length).toBeGreaterThan(200)
  })

  it('every call site passes a failure.what.* key', () => {
    const offenders = ALL.filter((s) => !KEY_ARG.test(s.what) && !PASS_THROUGH.test(s.what))
    expect(
      offenders,
      `${offenders.length} sites still pass a noun that is not a key:\n${report(offenders)}`,
    ).toEqual([])
  })

  it('every key a call site uses exists in both catalogs', () => {
    const missing: Site[] = []
    for (const site of ALL) {
      if (!KEY_ARG.test(site.what)) continue
      const key = site.what.slice(1, -1)
      if (!(key in en) || !(key in ar)) missing.push(site)
    }
    expect(missing, `keys missing from a catalog:\n${report(missing)}`).toEqual([])
  })
})
