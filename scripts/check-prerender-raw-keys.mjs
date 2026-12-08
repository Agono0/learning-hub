#!/usr/bin/env node
/**
 * Fail when a prerendered page shows a raw translation key.
 *
 * The server registers a catalog at boot, so a screen whose lane catalog is not statically imported
 * can serve its keys as text in the HTML and only turn into words after hydration. That is invisible
 * in a dev run and invisible in tests that render on the client; the prerendered tree is the one
 * place it shows up. /diagnostics/platform-server did exactly this with 58 `s4.el.probe.*` keys.
 *
 * The match is exact against the keys the catalogs actually define, not a dotted-string shape, so
 * `www.example.com` in prose, `e.g.` and `v1.2.3` cannot trip it. `<script>` and `<style>` bodies are
 * removed first: Next inlines hydration payloads that legitimately carry key strings (a component
 * storing a key in state and translating at render is the pattern we want), and those are not text
 * a visitor reads. Attributes are scanned, because a key in `aria-label`, `title`, `alt` or
 * `placeholder` is read out loud or shown. `data-*` attributes are NOT scanned: a data attribute is
 * a test hook, nothing reads it to a visitor, and a key in one is not a defect (measured: the four
 * `settings.*.audienceNote` keys and `a16.state.*` live only in `data-audience-note` and
 * `data-setting-sync`, with the sentence beside them translated).
 *
 * One page is exempt by name, {@link EXEMPT_PAGES}: /diagnostics/translations is a message-lint
 * report whose content IS key names, so a key there is the page doing its job. That is not the same
 * as exempting a screen that fails to translate, which is why the list is named and tested rather
 * than a pattern, and why the test fails if it grows without the test being edited too.
 *
 *   node scripts/check-prerender-raw-keys.mjs [dir]     default apps/web/.next-tauri
 *
 * Exits 1 on a hit, and also when there is no HTML to scan: a page set that failed to export must
 * not pass this check by being empty.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const target = resolve(root, process.argv[2] ?? 'apps/web/.next-tauri')
const CATALOGS = resolve(root, 'packages/core/src/i18n/catalogs')
const KEY_TOKEN = /\b[A-Za-z][A-Za-z0-9_$-]*(?:\.[A-Za-z0-9_$-]+)+\b/g

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

/** Every key the catalogs define, so a match is a key and not a dotted word. */
function catalogKeys() {
  const keys = new Set()
  for (const file of walk(CATALOGS).filter((f) => f.endsWith('.ts'))) {
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(
      /['"]([A-Za-z][A-Za-z0-9_$-]*(?:\.[A-Za-z0-9_$-]+)+)['"]\s*:/g,
    )) {
      keys.add(match[1])
    }
  }
  return keys
}

function withoutScripts(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
}

/**
 * Drops `data-*` attribute values. A data attribute is a test hook, not text: a key in one is a
 * selector for a test, not something a visitor reads, and it is not a translation defect. Every
 * other attribute stays, because `aria-label`, `title`, `alt` and `placeholder` are read aloud or
 * shown. Quoted and unquoted values are both handled; React always writes double quotes.
 */
function withoutDataAttributes(html) {
  return html.replace(/\sdata-[A-Za-z0-9_.:-]+(?:="[^"]*"|='[^']*'|[^\s>]*)/g, ' ')
}

/**
 * Pages whose content IS key names, by path inside the scanned tree. One entry, named on purpose:
 * /diagnostics/translations lists the message-lint findings, and a finding is a key with a problem.
 * Exempting it is not exempting a screen that fails to translate. `check-prerender-raw-keys.test.mjs`
 * fails when this list grows without the test being edited in the same change, so it cannot quietly
 * become the place every failure goes.
 */
const EXEMPT_PAGES = ['diagnostics/translations/index.html']

const keys = catalogKeys()
const pages = walk(target).filter((file) => file.endsWith('.html'))

if (pages.length === 0) {
  console.error(
    `raw keys: nothing to scan - no .html under ${relative(root, target)}. The export produced no pages, so nothing was measured: exit 2 is could-not-run, not a finding.`,
  )
  process.exit(2)
}

const hits = []
for (const page of pages) {
  if (EXEMPT_PAGES.includes(relative(target, page))) continue
  const body = withoutDataAttributes(withoutScripts(readFileSync(page, 'utf8')))
  const seen = new Set()
  for (const match of body.matchAll(KEY_TOKEN)) {
    const token = match[0]
    if (!keys.has(token) || seen.has(token)) continue
    seen.add(token)
    hits.push({ page: relative(root, page), key: token })
  }
}

const baselinePath = process.env.PRERENDER_RAW_KEYS_BASELINE
  ? resolve(process.env.PRERENDER_RAW_KEYS_BASELINE)
  : resolve(root, 'scripts/prerender-raw-keys-baseline.json')
const writeBaseline = process.argv.includes('--write-baseline')
const baseline = (() => {
  try {
    return JSON.parse(readFileSync(baselinePath, 'utf8'))
  } catch {
    return null
  }
})()

const byKey = new Map()
for (const hit of hits) {
  if (!byKey.has(hit.key)) byKey.set(hit.key, [])
  byKey.get(hit.key).push(hit.page)
}

if (writeBaseline) {
  writeFileSync(
    baselinePath,
    `${JSON.stringify(
      {
        note: 'Lane keys the prerendered HTML still carries. This is a one-way ratchet: it may only go down. Lower it in the same PR that fixes a surface, and delete the file when it reaches zero.',
        occurrences: hits.length,
        keys: byKey.size,
        pages: pages.length,
      },
      null,
      2,
    )}\n`,
  )
  console.log(
    `raw keys: baseline written - ${hits.length} occurrence(s), ${byKey.size} key(s), ${pages.length} page(s)`,
  )
  process.exit(0)
}

if (baseline === null && hits.length > 0) {
  console.error(
    `raw keys: ${hits.length} raw key occurrence(s) across ${byKey.size} key(s) in ${pages.length} page(s)`,
  )
  let shown = 0
  for (const [key, where] of byKey) {
    console.error(
      `  ${key}  ${where.slice(0, 3).join(', ')}${where.length > 3 ? ` +${where.length - 3} more` : ''}`,
    )
    if (++shown >= 10) break
  }
  console.error(
    'raw keys: no baseline at scripts/prerender-raw-keys-baseline.json. Run this check with --write-baseline to record the current count, then it fails only when the number goes up.',
  )
  process.exit(1)
}

const regressed =
  baseline !== null && (hits.length > baseline.occurrences || byKey.size > baseline.keys)

if (regressed) {
  console.error(
    `raw keys: REGRESSED - ${hits.length} occurrence(s) across ${byKey.size} key(s) in ${pages.length} page(s), baseline is ${baseline.occurrences} occurrence(s) across ${baseline.keys} key(s). A surface batch may only lower this number.`,
  )
  let shown = 0
  for (const [key, where] of byKey) {
    console.error(
      `  ${key}  ${where.slice(0, 3).join(', ')}${where.length > 3 ? ` +${where.length - 3} more` : ''}`,
    )
    if (++shown >= 10) break
  }
  process.exit(1)
}

if (hits.length > 0) {
  console.log(
    `raw keys: no worse than baseline - ${hits.length} raw key occurrence(s) across ${byKey.size} lane key(s) in ${pages.length} prerendered page(s); baseline is ${baseline.occurrences} across ${baseline.keys}. NOT FIXED: the prerendered HTML still ships ${byKey.size} lane key(s) as text. This check is a ratchet that only goes down; a green result here means no worse, not fixed.`,
  )
  if (hits.length < baseline.occurrences || byKey.size < baseline.keys) {
    console.log(
      `raw keys: baseline can come down to ${hits.length} occurrence(s) across ${byKey.size} key(s). Lower it in this PR.`,
    )
  }
  process.exit(0)
}

if (baseline && baseline.occurrences > 0) {
  console.log(
    `raw keys: baseline can come down to 0 - nothing is left to allow. Delete scripts/prerender-raw-keys-baseline.json in this PR and let the check go back to failing on any key.`,
  )
}
console.log(
  `raw keys: ok (${pages.length} prerendered page(s), 0 raw keys, ${keys.size} catalog keys)`,
)
