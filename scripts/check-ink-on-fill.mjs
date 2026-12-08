#!/usr/bin/env node
/**
 * White ink on a fill, as a measured ratio — the question the hardcoded-white gate assumed away.
 *
 * `check-hardcoded-white.mjs` asks whether a white word sits on a surface at all, and for a fill it
 * answered with a shade: `bg-<hue>-<shade>` at 500 or darker counted as a solid surface, so
 * `bg-amber-600 text-white` passed without anyone computing what a reader sees. Measured through the
 * real compiler, white on `amber-600` is 3.20:1 — under AA at every size this app uses it at. That
 * proxy is how 37 sites shipped between 2.15:1 and 4.40:1 in a tree whose gates were green: a shade
 * is not a ratio.
 *
 * So this gate reads the same class lists and asks the contrast question directly:
 *
 *  - a finding is a light-palette `text-white` in the same class list as a `bg-<hue>-<shade>`;
 *  - the ratio comes from WHITE_ON_FILL, measured per palette, because the status steps are
 *    mode-scoped: `bg-emerald-500` is #047857 (5.48:1) in light and #10b981 (2.54:1) in dark, and a
 *    rule that measured one palette would pass the other one's defect;
 *  - under 4.5:1 fails; under 3.0:1 fails for large text (`text-2xl` and up, or `text-xl font-bold`,
 *    which are the two shapes WCAG counts as large — `text-lg` at 18px is not one of them);
 *  - a hue fill under 100% alpha is a wash, and a wash cannot be measured against white, so it fails
 *    as `white-on-tint`. Neutral and black washes (`bg-slate-900/80`, `bg-neutral-900/90`) are the
 *    glass-on-dark scrim idiom and are left to the hardcoded-white gate;
 *  - a fill that is not in the table reports as `unmeasured`, which is a could-not-run (exit 2) and
 *    not a pass: the next fill someone reaches for gets a measurement instead of a guess.
 *
 * How the numbers were taken: `apps/web/app/globals.css` through the Tailwind v4 compiler in both
 * palettes, each fill painted into a 1x1 canvas and read back in Chrome (a computed colour comes
 * back as `oklab()`, and an `rgb()` parser over it silently yields nothing), white composited over
 * the resolved colour. Re-measure rather than edit a number when a palette moves.
 *
 * What it reads besides a JSX `className`: every string literal that carries a fill and a white
 * word, wherever it sits, because a fill does not stop being a fill when it arrives through a
 * lookup. `components/consistency/ConsistencyView.tsx:88` held `amulet: 'bg-violet-500 text-white'`
 * in a `Record<DayMark, string>`, which is 4.40:1 under white; the sweep that fixed the 600 steps
 * walked past it, and this header used to promise that the 23 runtime-built lists "were read by
 * hand and are correct". That promise was wrong once, at that line.
 *
 * The first mechanism that replaced it keyed on the variable's name: a map was read only when the
 * name contained CLASS. That was the same promise in a smaller box. `const MARK_LABEL: Record<
 * DayMark, string>` reads exactly like `const MARK_CLASS` to the compiler, and the gate stayed green
 * on the fill inside it - the companion test asserted that silence until this change inverted it. A
 * variable's name is not evidence about its contents, so the rule is the contents: a literal that
 * carries a fill token and a white word is a class list, and the element it reports is the nearest
 * enclosing declaration, so a reader lands on the entry that fails rather than on the declaration.
 *
 * What it still cannot see: a class list built by concatenation, a template literal with `${...}`
 * (the fill and the word cannot both be read from the source), and a class string that arrives from
 * another module at runtime. That makes this gate a floor on the count, not a claim that the count
 * is zero.
 *
 * The accent has a fill role of its own. `--ac-mid` is the identity colour - text, icons, rings and
 * washes - and `data-theme` re-values it per palette, so white on it measured 4.47:1 on the default
 * and 2.54:1 to 4.23:1 on the six alternates. Fills paint `--ac-fill` instead, which is the
 * per-palette step one darker; the two table entries carry the WORST palette rather than light and
 * dark, because these two tokens are palette-scoped and mode-invariant: 4.60:1 for the fill
 * (blossom, clearing by 0.10) and 5.85:1 for its hover. The washes (`bg-indigo-500/20` and friends)
 * stay in ALLOWED_UNDER_AA: a wash has no measured surface, and those call sites sit on designed-dark
 * backdrops where the wash is not the page.
 *
 *   node scripts/check-ink-on-fill.mjs            check (exit 1 on any finding)
 *   node scripts/check-ink-on-fill.mjs --list     print every finding (the default prints them too;
 *                                                 this exists so the two gates read alike)
 *
 * Companion test: scripts/check-ink-on-fill.test.mjs, which drives the rule over JSX source strings.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTypeScript } from './lib/typescript-tool.mjs'

const here = dirname(fileURLToPath(import.meta.url))

/**
 * The tree this gate reads. `LH_GATE_ROOT` points the scan at another one, the way the other
 * gates do, which is how `gates-fail-on-findings.test.mjs` proves this gate fails on a fill it
 * should reject: a gate that can only be run against the checkout is a gate whose exit code
 * nothing has ever read.
 */
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : dirname(here)
const FIXTURE = Boolean(process.env.LH_GATE_ROOT)

const ROOTS = ['apps/web/app/', 'apps/web/src/']
const EXTENSIONS = ['.tsx', '.ts']
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo', 'coverage'])

/** AA for body text, and AA for large text. */
const AA_BODY = 4.5
const AA_LARGE = 3.0

/** White ink on each fill, measured in both palettes: `{ light, dark }`, higher is more legible. */
export const WHITE_ON_FILL = {
  'ac-fill': { light: 4.6, dark: 4.6 },
  'ac-fill-hover': { light: 5.85, dark: 5.85 },
  'amber-500': { light: 5.02, dark: 5.02 },
  'amber-600': { light: 3.2, dark: 3.2 },
  'amber-700': { light: 5.03, dark: 5.03 },
  'amber-800': { light: 7.09, dark: 7.09 },
  'blue-600': { light: 5.25, dark: 5.25 },
  'emerald-500': { light: 5.48, dark: 5.48 },
  'emerald-600': { light: 3.65, dark: 3.65 },
  'emerald-700': { light: 5.36, dark: 5.36 },
  'emerald-800': { light: 7.61, dark: 7.61 },
  'indigo-500': { light: 4.47, dark: 4.47 },
  'indigo-600': { light: 6.29, dark: 6.29 },
  'indigo-700': { light: 6.29, dark: 6.29 },
  'neutral-700': { light: 12.58, dark: 12.58 },
  'neutral-800': { light: 14.03, dark: 14.22 },
  'neutral-900': { light: 17.77, dark: 19.97 },
  'rose-500': { light: 4.7, dark: 4.7 },
  'rose-600': { light: 4.7, dark: 4.7 },
  'rose-700': { light: 6.03, dark: 6.03 },
  'sky-500': { light: 5.93, dark: 5.93 },
  'sky-600': { light: 4.02, dark: 4.02 },
  'sky-700': { light: 5.86, dark: 5.86 },
  'sky-800': { light: 7.51, dark: 7.51 },
  'slate-800': { light: 14.03, dark: 14.22 },
  'slate-900': { light: 17.77, dark: 19.97 },
  'slate-950': { light: 20.36, dark: 20.84 },
  'teal-600': { light: 3.67, dark: 3.67 },
  'teal-700': { light: 5.36, dark: 5.36 },
  'teal-800': { light: 7.54, dark: 7.54 },
  'violet-500': { light: 4.4, dark: 4.4 },
  'violet-600': { light: 5.89, dark: 5.89 },
  'violet-700': { light: 7.3, dark: 7.3 },
}

/**
 * Fills that carry white ink under AA on purpose, with the measurement that says by how much.
 *
 * Every entry is a decision someone still owes, not an allowance the rule grants: the accent fill and
 * the accent washes are one lane (`--ac-mid`), and they move together or not at all.
 */
export const ALLOWED_UNDER_AA = {
  'indigo-500/20': 'an accent wash; white on it is a wash over the page, not a fill',
  'indigo-600/20': 'an accent wash; white on it is a wash over the page, not a fill',
  'indigo-600/30': 'an accent wash; white on it is a wash over the page, not a fill',
  'indigo-600/50': 'an accent wash; white on it is a wash over the page, not a fill',
  'indigo-600/90':
    '5.12:1 over the light page at 90% alpha, one step off opaque indigo-600 (6.29:1)',
}

/** Hues that paint a dark scrim rather than a brand fill, so a wash of one is the glass idiom. */
const SCRIM_HUES = new Set(['black', 'slate', 'neutral', 'gray', 'zinc', 'stone'])

const FILL = /^bg-(?<hue>[a-z]+)-(?<shade>\d{2,3})(?:\/(?<alpha>\d{1,3}))?$/
const LARGE_TEXT = /^text-(?:2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)$/
const LARGE_BOLD = /^text-xl$/

/** True when any segment of the variant chain is `dark`: the token belongs to the dark palette. */
export function isDarkVariant(token) {
  const cut = token.lastIndexOf(':')
  return cut !== -1 && token.slice(0, cut).split(':').includes('dark')
}

/** The utility at the end of a variant chain: `hover:bg-amber-600` -> `bg-amber-600`. */
export function utility(token) {
  return token.slice(token.lastIndexOf(':') + 1)
}

/** True when the class list sets text large enough for the 3.0:1 threshold. */
export function isLargeText(classList) {
  const tokens = classList.split(/\s+/).filter(Boolean)
  return (
    tokens.some((token) => LARGE_TEXT.test(utility(token))) ||
    (tokens.some((token) => LARGE_BOLD.test(utility(token))) &&
      tokens.some((token) => utility(token) === 'font-bold'))
  )
}

/**
 * The findings in one class list: `[{ token, kind, light, dark }]`.
 *
 * `kind` is `ink-under-aa` (a measured fill that cannot carry white), `white-on-tint` (a wash of a
 * brand hue, which has no measured surface) or `unmeasured` (a fill the table does not name).
 * Exported for the test: the rule is a dozen lines and its edge cases are the reason it exists.
 */
export function findingsIn(classList) {
  const tokens = classList.split(/\s+/).filter(Boolean)
  const light = tokens.filter((token) => !isDarkVariant(token))
  if (!light.some((token) => utility(token) === 'text-white')) return []
  const threshold = isLargeText(classList) ? AA_LARGE : AA_BODY
  const found = []
  for (const token of light) {
    const fill = FILL.exec(utility(token))
    if (!fill) continue
    const key = `${fill.groups.hue}-${fill.groups.shade}`
    const alpha = fill.groups.alpha === undefined ? 100 : Number(fill.groups.alpha)
    const whole = utility(token).slice(3)
    if (ALLOWED_UNDER_AA[whole] || ALLOWED_UNDER_AA[key]) continue
    if (alpha < 100) {
      if (SCRIM_HUES.has(fill.groups.hue)) continue
      found.push({ token: utility(token), kind: 'white-on-tint', light: null, dark: null })
      continue
    }
    const ratio = WHITE_ON_FILL[key]
    if (!ratio) {
      found.push({ token: utility(token), kind: 'unmeasured', light: null, dark: null })
      continue
    }
    if (ratio.light < threshold || ratio.dark < threshold) {
      found.push({
        token: utility(token),
        kind: 'ink-under-aa',
        light: ratio.light,
        dark: ratio.dark,
      })
    }
  }
  return found
}

/**
 * Every complete class list an element asks for. A template literal with `${...}` in it is not one:
 * part of the list is a runtime value, so the fill and the word cannot both be read from the source.
 */
function classStrings(attribute, ts) {
  const lists = []
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) lists.push(node.text)
    else ts.forEachChild(node, visit)
  }
  visit(attribute.initializer)
  return lists
}

/** Findings in one file's source: `[{ line, token, kind, light, dark, element }]`. */
export function scanSource(text, fileName, ts) {
  const source = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  const found = []

  /** The nearest declaration a reader can be pointed at: the variable, else the property. */
  const enclosingName = (node) => {
    let property = null
    for (let cur = node.parent; cur; cur = cur.parent) {
      if (ts.isVariableDeclaration(cur) && ts.isIdentifier(cur.name)) return cur.name.text
      if (
        !property &&
        ts.isPropertyAssignment(cur) &&
        (ts.isIdentifier(cur.name) || ts.isStringLiteral(cur.name))
      )
        property = cur.name.text
    }
    return property
  }

  const walk = (node) => {
    if (ts.isJsxAttribute(node) && node.name.getText() === 'className' && node.initializer) {
      const element = node.parent?.parent
      const tag = element && (ts.isJsxElement(element) ? element.openingElement : element)
      for (const list of classStrings(node, ts)) {
        for (const hit of findingsIn(list)) {
          const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
          found.push({ line: line + 1, ...hit, element: tag?.tagName?.getText(source) ?? '?' })
        }
      }
      // The attribute's own literals were read above; descending would report each one twice.
      return
    }
    // Any other literal that carries a fill and a white word is a class list too: a map entry, a
    // plain `const btn`, a ternary branch held in a variable. The name of the variable is not
    // evidence - keying on it is what let a `Record<DayMark, string>` named MARK_LABEL stay green.
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const hits = findingsIn(node.text)
      if (hits.length > 0) {
        // The line of the literal, not of the declaration: a map with forty entries has to point a
        // reader at the one entry that fails.
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
        const element = enclosingName(node) ?? '?'
        for (const hit of hits) found.push({ line: line + 1, ...hit, element })
      }
      return
    }
    ts.forEachChild(node, walk)
  }
  walk(source)
  return found
}

/** True for a path this gate owns: under one of its roots, with one of its extensions. */
function owned(path) {
  return ROOTS.some((root) => path.startsWith(root)) && EXTENSIONS.some((ext) => path.endsWith(ext))
}

/**
 * Every file this gate owns, relative to `root`: the tracked set in a checkout, a walk in a fixture.
 * A fixture tree is not a git checkout, so `git ls-files` there lists nothing and the walk is the
 * only way to see what was planted.
 */
export function ownedFiles(root = ROOT) {
  if (FIXTURE) {
    const found = []
    const walk = (dir) => {
      let entries
      try {
        entries = readdirSync(join(root, dir), { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        const path = `${dir}/${entry.name}`
        if (entry.isDirectory()) {
          if (!SKIP_DIRS.has(entry.name)) walk(path)
        } else if (owned(path)) found.push(path)
      }
    }
    for (const dir of ROOTS) walk(dir.replace(/\/$/, ''))
    return found.sort()
  }
  const out = execFileSync('git', ['ls-files', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 << 20,
  })
  return out.split('\0').filter((path) => path && owned(path))
}

/** Findings across the checkout, with the file each one is in. */
export function scan(files, ts) {
  const detail = []
  for (const path of files) {
    const text = readFileSync(join(ROOT, path), 'utf8')
    if (!text.includes('text-white')) continue
    for (const hit of scanSource(text, path, ts)) detail.push({ path, ...hit })
  }
  return detail
}

function describe(hit) {
  if (hit.kind === 'ink-under-aa') return `white ${hit.light}:1 light / ${hit.dark}:1 dark`
  if (hit.kind === 'white-on-tint') return 'a wash of a brand hue cannot carry white ink'
  return 'not in WHITE_ON_FILL — measure it before using it'
}

async function main(argv) {
  const ts = await loadTypeScript()
  const detail = scan(ownedFiles(), ts)
  if (detail.length === 0) {
    console.log(`ink on fill: clean, ${Object.keys(WHITE_ON_FILL).length} fills measured`)
    return 0
  }
  const files = new Set(detail.map((hit) => hit.path))
  const measured = detail.filter((hit) => hit.kind !== 'unmeasured')
  const unmeasured = detail.filter((hit) => hit.kind === 'unmeasured')
  console.log(
    `ink on fill: ${detail.length} white word(s) on a fill this check cannot vouch for, in ${files.size} files` +
      (argv.includes('--list') ? '' : ' (--list prints the same detail)'),
  )
  for (const hit of detail) {
    console.log(`  ${hit.path}:${hit.line}  ${hit.token}  <${hit.element}>  ${describe(hit)}`)
  }
  // A measured contrast failure is a finding and exits 1 even when another fill is unmeasured: a red
  // is never softened into "I could not look". A fill the table does not name measured nothing, so a
  // run holding only those exits 2, the repo's could-not-run code, which `run-checks.mjs:567`
  // reports as COULD-NOT-RUN rather than FAIL - and it is still not a pass (#7560, #7998).
  if (measured.length > 0) return 1
  if (unmeasured.length > 0) return 2
  return 0
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = await main(process.argv.slice(2))
}
