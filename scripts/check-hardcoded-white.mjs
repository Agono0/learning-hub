#!/usr/bin/env node
/**
 * Hardcoded white — the light theme's one silent defect, as a gate.
 *
 * `apps/web/app/globals.css` defines both palettes: `:root` is the light theme and `.dark` is the
 * dark one, and the default look is dark. That is why this defect hides: nearly every screenshot a
 * lane takes is dark, and a class like `text-white/70` or `border-white/10` looks exactly right in
 * it. On a light screen the same class paints white on a near-white background - a heading nobody
 * can read, a border nobody can see - and no type error, lint error or test notices, because the
 * class is valid Tailwind and the element renders.
 *
 * The fix shape is a rule plus a sweep, not one fix per file: 385 files under apps/web name one of
 * these three utilities, and no reviewer holds that list in their head.
 *
 * The rule reads the JSX, not the file as text, because the question is not "does this file say
 * text-white" but "does this word sit on a surface that is dark in both themes". `bg-white/5
 * text-secondary` inside `bg-slate-900/60` is correct in both palettes; the same pair on the page's
 * own background is the defect. So the check walks each element and carries down whether an
 * ancestor in the same file paints a dark surface:
 *
 *  - a violation is a `text-white/<alpha>`, `bg-white/<alpha>` or `border-white/<alpha>` token, or a
 *    bare `text-white`, on an element that is NOT inside a dark surface and does not paint a solid
 *    surface of its own;
 *  - a solid surface is an opaque `bg-<hue>-<shade>` (`bg-indigo-600`, `bg-neutral-900`,
 *    `bg-slate-950/80`) or `bg-black`: white on a fill is white on a fill, not on the page, and reads
 *    the same in both themes. Whether that fill can carry white ink is a ratio, not a shade - this
 *    bullet used to answer it with "shade 500 or darker", which is how `bg-amber-600 text-white`
 *    passed at 3.20:1 at 37 sites with every gate green. The contrast question is
 *    `check-ink-on-fill.mjs`'s, measured in both palettes, failing under 4.5:1 (3.0:1 for large
 *    text);
 *  - a token carrying a `dark:` variant is the correct idiom and is never a violation;
 *  - `bg-white` and `border-white` with no alpha are a deliberate solid light surface, not this
 *    gate's business.
 *
 * What it cannot see, and says so: a component whose dark surface is painted by its parent in
 * another file. `<SceneTaskStrip />` inside a dark scene reads as "on the page" to a rule that reads
 * one file's tree. Those stay in the baseline, which is a ceiling with a note rather than a claim
 * that they are fine.
 *
 * A ratchet: violations are recorded per file in `scripts/hardcoded-white.baseline.json`, a run
 * fails on a file above its recorded count or a file the baseline does not name, and a file whose
 * count dropped is reported as slack so the ceiling gets lowered instead of kept as allowance.
 *
 *   node scripts/check-hardcoded-white.mjs                 check (exit 1 on any new violation)
 *   node scripts/check-hardcoded-white.mjs --list          print every violation, not just new ones
 *   node scripts/check-hardcoded-white.mjs --write-baseline record the current tree as the ceiling
 *
 * Companion test: scripts/check-hardcoded-white.test.mjs, which drives the rule over JSX source
 * strings rather than a checkout.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { reportSlack, slackCounts } from './lib/baseline-slack.mjs'
import { loadTypeScript } from './lib/typescript-tool.mjs'

const BASELINE_PATH = new URL('./hardcoded-white.baseline.json', import.meta.url)
const ROOTS = ['apps/web/app/', 'apps/web/src/']
const EXTENSIONS = ['.tsx', '.ts']

/** The three families this gate owns, with an alpha step (`/70`). */
const WHITE_ALPHA = /^(?:text|bg|border)-white\/\d{1,3}$/
/** Bare white text: only wrong when nothing solid is painted under it. */
const WHITE_TEXT = /^text-white$/
/** A surface that is dark in both palettes: a shade 800 or darker, or black. */
const DARK_SURFACE = /^bg-(?:black|(?:black|slate|neutral|zinc|gray|stone)-(?:800|900|950)(?:\/\d{1,3})?)$/
/**
 * True when a `bg-` token leaves the page showing through, so a white word on it is white on white.
 *
 * `bg-white/5` and `bg-neutral-900/5` are washes over whatever is behind them; `bg-neutral-100` is a
 * light panel; `bg-black/30` is a grey chip in the light palette. None of them can carry white text.
 * A tint only counts as a surface once it is opaque enough to be one (alpha 50 or more). How dark it
 * has to be to carry white ink is a measured ratio, and `check-ink-on-fill.mjs` owns it; a shade
 * threshold here would be the same proxy that let 37 sites ship under AA.
 */
function isNotASurface(token) {
  if (!token.startsWith('bg-')) return false
  if (/^bg-(?:white(?:\/\d{1,3})?|transparent|none|current|inherit)$/.test(token)) return true
  if (/^bg-black\/\d{1,3}$/.test(token)) return true
  const tinted = /^bg-(?:black|slate|neutral|zinc|gray|stone)-(\d{2,3})(?:\/(\d{1,3}))?$/.exec(token)
  if (!tinted) return false
  const shade = Number(tinted[1])
  const alpha = tinted[2] === undefined ? 100 : Number(tinted[2])
  return alpha < 50 || shade < 500
}

/** True when a token belongs to the dark palette (any `dark` in its variant chain). */
export function isDarkVariant(token) {
  const cut = token.lastIndexOf(':')
  if (cut === -1) return false
  return token.slice(0, cut).split(':').includes('dark')
}

/**
 * The class tokens in a class list that belong to the light palette.
 *
 * Tailwind variants stack (`dark:hover:bg-white/10`), so the test is on the whole token: if any
 * segment of the variant chain is `dark`, the token is the dark palette's and this gate has no
 * opinion about it.
 */
export function lightTokens(classList) {
  return classList
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .filter((token) => !isDarkVariant(token))
}

/**
 * The violations in one class list, given whether an ancestor already paints a dark surface.
 * `[{ token, kind }]`, `kind` being `white-alpha` or `white-on-page`.
 *
 * Exported for the test: the rule is a handful of lines and its edge cases are the reason it
 * exists, so the test drives the rule directly rather than a checkout.
 */
export function violationsIn(classList, { onDarkSurface = false } = {}) {
  if (onDarkSurface) return []
  const all = classList.split(/\s+/).filter(Boolean)
  const tokens = lightTokens(classList)
  const solid = tokens.some((token) => token.startsWith('bg-') && !isNotASurface(token))
  /**
   * A token whose property has a `dark:` counterpart in the same list is the correct idiom, not a
   * violation: `bg-white/70 dark:bg-(--hub-panel)/60` is one surface written for both palettes.
   * The pair is what matters, so the test is on the property, not on the exact utility.
   */
  const hasDarkCounterpart = (token) => {
    const property = token.split('-')[0]
    return all.some(
      (other) =>
        isDarkVariant(other) && other.slice(other.lastIndexOf(':') + 1).startsWith(`${property}-`),
    )
  }
  const found = []
  for (const token of tokens) {
    if (hasDarkCounterpart(token)) continue
    if (WHITE_ALPHA.test(token)) {
      // `bg-white/70` is a near-solid white panel: a light surface, wrong in the dark palette rather
      // than white-on-white in the light one. This gate is the light theme's, so it leaves those
      // alone; the faint washes (`bg-white/5`, the glass-on-dark idiom) are its business.
      const alpha = token.startsWith('bg-white/') ? Number(token.slice('bg-white/'.length)) : 0
      if (token.startsWith('bg-white/') && alpha >= 50) continue
      found.push({ token, kind: 'white-alpha' })
    } else if (WHITE_TEXT.test(token) && !solid) found.push({ token, kind: 'white-on-page' })
  }
  return found
}

/** True when this element's own classes paint a surface that is dark in both palettes. */
export function paintsDarkSurface(classList) {
  const tokens = lightTokens(classList)
  // A bare `dark` token is how this tree scopes the dark ramp to one subtree (`@custom-variant dark
  // (&:where(.dark, .dark *))` in globals.css): the studios that are designed dark in both themes
  // wrap themselves in `className="dark ..."` and say so in a comment. Everything under it is on a
  // dark surface whatever the page's palette is.
  if (tokens.includes('dark')) return true
  return tokens.some((token) => DARK_SURFACE.test(token))
}

/**
 * Every class list an element asks for: `complete` lists and `fragments` of ones it builds at
 * runtime.
 *
 * A list is complete when it is a plain string or one branch of a conditional. A template literal
 * with `${...}` in it, or a `+` chain, is not: part of the class list is a runtime value, so the
 * surface and the word cannot both be read from the source, and a rule that guessed would report a
 * finding it cannot prove. Its static text still counts as evidence of a DARK surface, though -
 * `className={`dark ... bg-neutral-900 ${x}`}` proves the subtree is dark whatever `x` is, while its
 * absence proves nothing.
 */
function classStrings(attribute, ts) {
  const complete = []
  const fragments = []
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) complete.push(node.text)
    else if (ts.isTemplateExpression(node)) {
      fragments.push(node.head.text)
      for (const span of node.templateSpans) fragments.push(span.literal.text)
    } else if (ts.isBinaryExpression(node)) {
      const text = node.getText()
      const literals = [...text.matchAll(/(['"`])((?:[^'"`\\]|\\.)*?)\1/g)].map((m) => m[2])
      fragments.push(...literals)
    } else ts.forEachChild(node, visit)
  }
  visit(attribute.initializer)
  return { complete, fragments }
}

/**
 * Violations in one file's source: `[{ line, token, kind, element }]`.
 *
 * Walks the JSX tree and carries down "an ancestor in this file paints a dark surface", so a glass
 * panel inside a slate card is left alone and the same classes on the page are reported.
 */
export function scanSource(text, fileName, ts) {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found = []
  const walk = (node, onDarkSurface) => {
    let dark = onDarkSurface
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = ts.isJsxElement(node) ? node.openingElement : node
      for (const attribute of opening.attributes.properties) {
        if (!ts.isJsxAttribute(attribute) || attribute.name.getText() !== 'className') continue
        if (!attribute.initializer) continue
        const { complete: lists, fragments } = classStrings(attribute, ts)
        const elementDark =
          lists.some((list) => paintsDarkSurface(list)) ||
          fragments.some((list) => paintsDarkSurface(list))
        const inside = onDarkSurface || elementDark
        for (const list of lists) {
          for (const hit of violationsIn(list, { onDarkSurface: inside })) {
            const { line } = source.getLineAndCharacterOfPosition(attribute.getStart(source))
            found.push({ line: line + 1, token: hit.token, kind: hit.kind, element: opening.tagName.getText() })
          }
        }
        if (elementDark) dark = true
      }
    }
    ts.forEachChild(node, (child) => walk(child, dark))
  }
  walk(source, false)
  return found
}

/** Every tracked file this gate owns. */
export function ownedFiles(cwd = process.cwd()) {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd, encoding: 'utf8', maxBuffer: 64 << 20 })
  return out
    .split('\0')
    .filter((path) => path && ROOTS.some((root) => path.startsWith(root)))
    .filter((path) => EXTENSIONS.some((ext) => path.endsWith(ext)))
}

/** Per-file violation counts, and the detail behind them. */
export function scan(files, ts) {
  const counts = {}
  const detail = []
  for (const path of files) {
    const text = readFileSync(path, 'utf8')
    if (!/white/.test(text)) continue
    const hits = scanSource(text, path, ts)
    if (hits.length === 0) continue
    counts[path] = hits.length
    for (const hit of hits) detail.push({ path, ...hit })
  }
  return { counts, detail }
}

async function main(argv) {
  const ts = await loadTypeScript()
  const files = ownedFiles()
  const { counts, detail } = scan(files, ts)
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0)
  if (argv.includes('--write-baseline')) {
    const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(BASELINE_PATH, `${JSON.stringify(sorted, null, 2)}\n`)
    console.log(
      `hardcoded white: baseline written, ${total} violations in ${Object.keys(sorted).length} files`,
    )
    return 0
  }
  const known = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
  const regressions = []
  for (const [path, count] of Object.entries(counts)) {
    const allowed = known[path] ?? 0
    if (count > allowed) regressions.push({ path, count, allowed })
  }
  if (argv.includes('--list')) {
    for (const hit of detail) console.log(`${hit.path}:${hit.line}  ${hit.token}  (${hit.kind})`)
  }
  if (regressions.length > 0) {
    console.error(`hardcoded white: ${regressions.length} file(s) above the baseline`)
    for (const r of regressions.slice(0, 40)) {
      console.error(`  ${r.path}: ${r.count} (baseline ${r.allowed})`)
    }
    console.error('  A white alpha class is only correct on a surface that is dark in both themes:')
    console.error('  write the light spelling and keep the dark one, e.g.')
    console.error('    bg-neutral-900/5 dark:bg-white/5   border-neutral-200 dark:border-white/10')
    console.error('  text-secondary / text-tertiary / text-strong for text on the page background.')
  }
  const slackFailed = reportSlack({
    gate: 'hardcoded white',
    entries: slackCounts(known, counts),
    command: 'node scripts/check-hardcoded-white.mjs --write-baseline',
    unit: 'baselined file(s)',
  })
  if (regressions.length === 0) {
    console.log(
      `hardcoded white: ${total} standing violations in ${Object.keys(counts).length} files, none new`,
    )
  }
  return regressions.length > 0 || slackFailed ? 1 : 0
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await main(process.argv.slice(2))
}
