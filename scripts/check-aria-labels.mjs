#!/usr/bin/env node
/**
 * Fail when English copy reaches a screen reader through an accessible name.
 *
 * A label is read aloud in the language the screen reader is set to. An `aria-label="Practice"` on
 * an Arabic screen is therefore the same defect as an English sentence on an Arabic page: a reader
 * hears one English word in the middle of a sentence in their own language, and nothing on screen
 * explains why. Marking the label with `lang="en"` does not fix it - it makes the mispronunciation
 * deliberate - so this gate refuses that too. Translating the label is the fix.
 *
 * Four things are a defect:
 *
 *   literal    a string literal as the whole value: `aria-label="Close"`, `aria-label={'Close'}`
 *   template   a template literal or a `+` join whose static text carries English: `${n} tasks selected`
 *   prop       a literal passed to a prop a kit component forwards into `aria-label`
 *              (`<IconButton label="Turn left (Q)" />`). The component/prop pairs are discovered
 *              from the source, not listed here, so a kit that starts forwarding a new prop is
 *              covered the day it lands.
 *   lang       `lang="en"` on an element that carries an accessible name. The name is either
 *              translated or it is not; a language tag on prose is a workaround for a label that
 *              cannot be translated, and this app translates them.
 *
 * What is not judged, deliberately: any expression that is not a literal, a template or a `+` join.
 * A translator call of ANY shape passes without being recognised, because the gate does not have a
 * list of translator shapes to be blind to. `t('k')`, `t.t('k')`, `c('k', 'English default')`,
 * `tr('k')`, `tShared('k')`, `tIdle('k')`, `label('k')`, `pc.t('k')` and `keys.t('k')` all pass, and
 * so will a shape nobody has written yet. The test beside this file pins one case per shape: a gate
 * that only knew `t(` would report 43 correct labels in this repo as defects and be switched off.
 *
 * Also not judged: a single English word inside a ternary branch (`x ? 'Deck' : t('k')`), and the
 * English in `alt`, `title` and `placeholder`, which are read aloud too and are a separate sweep.
 * Both are stated here rather than silently missed.
 *
 * Two rules about names that are not all-English copy are settled here, once:
 *
 *   product name inside a phrase   The phrase is translated; a product name inside it is not, and it
 *              stays Latin. In visible prose the name is wrapped in a nested `<span lang="en">`, so a
 *              screen reader switches language for the name and back for the rest of the sentence.
 *              An accessible name held in an attribute (`aria-label`, a forwarded prop) cannot carry
 *              a span: its catalog value keeps the name in Latin script and no language tag, and
 *              that is the finished form, not a workaround for one.
 *   exemption  An exemption is a string value in BRAND_ALLOWLIST with the reason it must stay
 *              English, never a file. A file-wide exemption hides the next English sentence in that
 *              file, and the one after it.
 *   language   This gate is the only owner of the language of a name, and the two bullets above are
 *              the whole policy: prose is translated, and a name that must stay English keeps Latin
 *              script and no tag. No static rule in `apps/web/src/lib/a11y-rules.ts` may ask for
 *              `lang="en"` on the same elements. One did, the two gates then contradicted each
 *              other, and eighteen files sat in a ratchet holding the contradiction in place
 *              (#5244); the rule is gone and that ratchet with it.
 *
 * Known sites are held in a baseline (`scripts/aria-label-baseline.json`), keyed by file, rule and
 * text, so this gate lands green on a repo that has debt and fails on anything new. A baseline entry
 * that no longer matches anything is reported, never a failure: the fix that removes a site should
 * not have to edit this file, and a stale entry is how a baseline rots.
 *
 *   node scripts/check-aria-labels.mjs [dir...]      default apps/web/app apps/web/src
 *   ARIA_LABEL_WRITE_BASELINE=<path> node scripts/check-aria-labels.mjs   rewrite the baseline
 *
 * Two dev-only fixture files are out of scope by exact path (`EXCLUDED_PATHS`), each with its own
 * reason: they are mounted only from a `process.env.NODE_ENV === 'development'` branch that calls
 * `notFound()` otherwise, so no production build reaches them. The list is literal paths, never
 * patterns, and the number of names it drops is printed on every run so the exclusion cannot grow
 * without being visible.
 *
 * Exits 1 on a new hit, or when the scan finds no files at all.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const targets = process.argv.slice(2)
const SCAN = targets.length
  ? targets.map((dir) => resolve(process.cwd(), dir))
  : [resolve(root, 'apps/web/app'), resolve(root, 'apps/web/src')]
const BASELINE = process.env.ARIA_LABEL_BASELINE
  ? resolve(process.env.ARIA_LABEL_BASELINE)
  : resolve(root, 'scripts/aria-label-baseline.json')

const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  '.next-tauri',
  'dist',
  'build',
  'coverage',
  '.git',
])
const NAME_ATTRS = new Set(['aria-label', 'aria-description'])

/**
 * The few names that stay English on purpose. An entry is a brand a reader must see as written, and
 * it carries the reason in the same entry as the value: an exemption without a reason is a silent
 * hole, and `reason` is required by the test.
 */
export const BRAND_ALLOWLIST = [
  // A product name is not copy. Nothing here yet: every literal this gate finds today is prose, and
  // the three that carry a product name inside a sentence ("Max Focus session ended") are translated
  // with the name left in Latin, which is a key, not an exemption.
]

/**
 * Files this gate does not scan, by exact repo-relative path, each with the reason it is out of scope.
 * A path here is a claim that no production build renders the file; a stale path is an error rather
 * than a quiet no-op, because an exclusion that stops matching is a hole nobody is looking at.
 */
export const EXCLUDED_PATHS = [
  {
    path: 'apps/web/src/components/accessibility/ControlAccessibilityFixture.tsx',
    reason:
      "dev-only: mounted from apps/web/app/dev/accessibility-controls/page.tsx inside an if (process.env.NODE_ENV === 'development') branch that calls notFound() otherwise, so no production build renders it",
  },
  {
    path: 'apps/web/src/components/accessibility/OverlayAccessibilityFixture.tsx',
    reason:
      "dev-only: mounted from apps/web/app/dev/accessibility-overlays/page.tsx inside an if (process.env.NODE_ENV === 'development') branch that calls notFound() otherwise, so no production build renders it",
  },
]

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path, out)
    } else if (/\.(tsx|jsx)$/.test(entry.name) && !/\.test\.(tsx|jsx)$/.test(entry.name)) {
      out.push(path)
    }
  }
  return out
}

const parsed = new Map()
function parse(file) {
  if (!parsed.has(file)) {
    parsed.set(
      file,
      ts.createSourceFile(
        file,
        readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      ),
    )
  }
  return parsed.get(file)
}

function lineOf(source, node) {
  return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
}

/**
 * Components that forward a prop into an accessible name. Discovered from the kit source: a JSX
 * attribute named aria-label whose expression is a bare identifier (or `props.x`) inside a component
 * named by the file. A component that forwards `label` twice is one pair, not two.
 */
function labelCarryingComponents(files) {
  const pairs = new Map()
  for (const file of files) {
    const base = file
      .split('/')
      .pop()
      .replace(/\.(tsx|jsx)$/, '')
    if (!/^[A-Z]/.test(base)) continue
    const source = parse(file)
    const props = new Set()
    const visit = (node) => {
      if (
        ts.isJsxAttribute(node) &&
        NAME_ATTRS.has(node.name.getText(source)) &&
        node.initializer &&
        ts.isJsxExpression(node.initializer) &&
        node.initializer.expression
      ) {
        const expr = node.initializer.expression
        if (ts.isIdentifier(expr)) props.add(expr.text)
        else if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.name))
          props.add(expr.name.text)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    if (props.size) pairs.set(base, props)
  }
  return pairs
}

/** The static copy inside a template literal or a `+` join, or null when the expression is neither. */
function staticCopy(node, _source) {
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(' ').trim()
  }
  if (ts.isNoSubstitutionTemplateLiteral(node)) return node.text.trim()
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const parts = []
    const collect = (n) => {
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        collect(n.left)
        collect(n.right)
      } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        parts.push(n.text)
      }
    }
    collect(node)
    return parts.join(' ').trim()
  }
  return null
}

/** English copy, not an identifier, a URL or a class name: two letters or more inside one word. */
function looksLikeEnglish(text) {
  if (!text) return false
  return text
    .split(/[\s,.;:!?()"'`]+/)
    .some(
      (token) => /^[A-Za-z][A-Za-z'’-]{2,}$/.test(token) && !/^(https?|www|px|rem|em)$/.test(token),
    )
}

const kitDir = process.env.ARIA_LABEL_KIT_DIR
  ? resolve(process.env.ARIA_LABEL_KIT_DIR)
  : resolve(root, 'apps/web/src/ui')
const kitFiles = process.env.ARIA_LABEL_KIT_DIR
  ? walk(kitDir)
  : [...walk(kitDir), ...walk(resolve(root, 'apps/web/src/components/ui'))]
const labelCarrying = labelCarryingComponents(kitFiles)

const files = SCAN.flatMap((dir) => walk(dir))
const hits = []
const seen = new Set()
const counts = { literal: 0, template: 0, prop: 0, lang: 0 }

let excludedNames = 0

function report(rule, file, line, text, message) {
  const rel = relative(root, file)
  if (excluded.has(rel)) {
    excludedNames += 1
    return
  }
  const key = `${rel}|${rule}|${text}`
  counts[rule] += 1
  if (seen.has(key)) return
  seen.add(key)
  hits.push({ rule, file: rel, line, text, message })
}

const excluded = new Set()
for (const entry of EXCLUDED_PATHS) {
  if (!entry.reason) {
    console.error(
      `check-aria-labels: excluded path "${entry.path}" has no reason; an exclusion without one is a silent hole`,
    )
    process.exit(1)
  }
  if (/[*?[\]{}]/.test(entry.path)) {
    console.error(
      `check-aria-labels: excluded path "${entry.path}" is a pattern; exclusions are exact paths so each one is a file someone looked at`,
    )
    process.exit(1)
  }
  if (!existsSync(resolve(root, entry.path))) {
    console.error(
      `check-aria-labels: excluded path "${entry.path}" does not exist; a stale exclusion is a hole nobody is looking at`,
    )
    process.exit(1)
  }
  excluded.add(entry.path)
}

for (const file of files) {
  const source = parse(file)
  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute)
      const nameAttr = attrs.find((a) => NAME_ATTRS.has(a.name.getText(source)))
      const tag = node.tagName.getText(source)

      if (nameAttr) {
        const init = nameAttr.initializer
        const line = lineOf(source, nameAttr)
        if (init && ts.isStringLiteral(init) && init.text.trim()) {
          report(
            'literal',
            file,
            line,
            init.text.trim(),
            `${nameAttr.name.getText(source)}="${init.text}"`,
          )
        } else if (init && ts.isJsxExpression(init) && init.expression) {
          const expr = init.expression
          if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
            if (expr.text.trim())
              report(
                'literal',
                file,
                line,
                expr.text.trim(),
                `${nameAttr.name.getText(source)}={${expr.getText(source)}}`,
              )
          } else {
            const copy = staticCopy(expr, source)
            if (looksLikeEnglish(copy)) {
              report(
                'template',
                file,
                line,
                copy,
                `${nameAttr.name.getText(source)}={${expr.getText(source).slice(0, 90)}}`,
              )
            }
          }
        }
        const lang = attrs.find((a) => a.name.getText(source) === 'lang')
        if (lang && lang.initializer) {
          const text = lang.initializer.getText(source).replace(/^[{'"\s]+|[}'"\s]+$/g, '')
          if (text === 'en') {
            report(
              'lang',
              file,
              lineOf(source, lang),
              `lang="en"`,
              `lang="en" on <${tag}> with an accessible name`,
            )
          }
        }
      }

      const forwarded = labelCarrying.get(tag)
      if (forwarded) {
        for (const attr of attrs) {
          const prop = attr.name.getText(source)
          if (!forwarded.has(prop) || !attr.initializer) continue
          const init = attr.initializer
          const text = ts.isStringLiteral(init)
            ? init.text
            : ts.isJsxExpression(init) && init.expression && ts.isStringLiteral(init.expression)
              ? init.expression.text
              : null
          if (text && text.trim()) {
            report(
              'prop',
              file,
              lineOf(source, attr),
              text.trim(),
              `<${tag} ${prop}="${text}"> forwards into aria-label`,
            )
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

if (!files.length) {
  console.error('check-aria-labels: no .tsx files found to scan; refusing to pass on an empty set')
  process.exit(1)
}

const allowlisted = new Set(BRAND_ALLOWLIST.map((entry) => entry.value))
for (const entry of BRAND_ALLOWLIST) {
  if (!entry.reason) {
    console.error(
      `check-aria-labels: allowlist entry "${entry.value}" has no reason; an exemption without one is a silent hole`,
    )
    process.exit(1)
  }
}

if (process.env.ARIA_LABEL_WRITE_BASELINE) {
  const entries = hits
    .map((hit) => ({ file: hit.file, rule: hit.rule, text: hit.text }))
    .sort((a, b) => (a.file + a.rule + a.text).localeCompare(b.file + b.rule + b.text))
  writeFileSync(
    resolve(process.env.ARIA_LABEL_WRITE_BASELINE),
    `${JSON.stringify(entries, null, 2)}\n`,
  )
  console.log(
    `check-aria-labels: wrote ${entries.length} baseline entries to ${process.env.ARIA_LABEL_WRITE_BASELINE}`,
  )
  process.exit(0)
}

const baseline = requireBaseline(BASELINE, 'baseline')
const baselined = new Set(baseline.map((entry) => `${entry.file}|${entry.rule}|${entry.text}`))
const fresh = hits.filter(
  (hit) => !allowlisted.has(hit.text) && !baselined.has(`${hit.file}|${hit.rule}|${hit.text}`),
)
const matchedBaseline = new Set(
  hits
    .filter((hit) => baselined.has(`${hit.file}|${hit.rule}|${hit.text}`))
    .map((h) => `${h.file}|${h.rule}|${h.text}`),
)
const stale = [...baselined].filter((key) => !matchedBaseline.has(key))

if (fresh.length) {
  console.error(
    `check-aria-labels: ${fresh.length} accessible name${fresh.length === 1 ? '' : 's'} a screen reader would read in English (${Object.entries(
      counts,
    )
      .filter(([, n]) => n)
      .map(([rule, n]) => `${rule} ${n}`)
      .join(
        ', ',
      )}; ${excludedNames} name${excludedNames === 1 ? '' : 's'} dropped by ${excluded.size} excluded path${excluded.size === 1 ? '' : 's'}):`,
  )
  for (const hit of fresh) {
    console.error(`  ${hit.file}:${hit.line}  ${hit.rule}  ${hit.message}`)
  }
  console.error(
    'Translate the label with a catalog key (any translator shape), or add the value to BRAND_ALLOWLIST with the reason it must stay English. Do not mark it lang="en".',
  )
  // The stale entries print before the exit, not after it. On a red run the two facts a reader needs
  // are "what is new" and "what has rotted", and the exit hid the second behind the first: a baseline
  // whose dead entries are only visible on green runs rots exactly while the gate is red.
  if (stale.length) {
    console.error(
      `check-aria-labels: ${stale.length} baseline entr${stale.length === 1 ? 'y names a site that' : 'ies name sites that'} no longer match anything (not a failure: remove ${stale.length === 1 ? 'it' : 'them'} when convenient)`,
    )
    for (const key of stale.slice(0, 5)) console.error(`  no longer found: ${key}`)
    if (stale.length > 5) console.error(`  and ${stale.length - 5} more`)
  }
  process.exit(1)
}

console.log(
  `check-aria-labels: ${files.length} .tsx files, ${hits.length} accessible names in English, none new (${baseline.length} baselined, ${stale.length} baseline entries no longer found, ${excludedNames} names dropped by ${excluded.size} excluded path${excluded.size === 1 ? '' : 's'})`,
)
if (stale.length) {
  for (const key of stale.slice(0, 5)) console.log(`  no longer found: ${key}`)
  if (stale.length > 5) console.log(`  and ${stale.length - 5} more`)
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
      `check-aria-labels: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
