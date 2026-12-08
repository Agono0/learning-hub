#!/usr/bin/env node
/**
 * check:hardcoded-plurals. Fails when a surface that reads the catalog also keeps a hand-typed
 * count-and-noun string, which is how a panel rendered "1 dead links" beside a catalog entry that
 * rendered "1 dead link". Rules and the reason live in hardcoded-plural-rules.mjs.
 *
 * Scope: `apps/web`, in the files that read the catalog (`t.t(`, `c(`, `tr(`, `tShared(`,
 * `translate(`). Those are the surfaces where a hand-kept string sits next to a translated one and
 * the two can disagree; a dev panel that never reads the catalog is a different programme, and
 * `--wide` counts it without failing.
 *
 * The allowlist is whole-tree, and every entry carries the reason it is still here. `--prune` drops
 * the entries whose finding is gone, because allowance nobody spends is allowance the next site
 * spends for them.
 *
 * Run: `npm run check:hardcoded-plurals`.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findHardcodedPlurals } from './hardcoded-plural-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const ALLOWLIST = join(root, 'scripts/hardcoded-plural-allowlist.json')
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', '.git', 'tests', 'coverage'])
const READS_CATALOG = /\b(?:t\.t|c|tr|tShared|translate)\(/

function sources(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) sources(path, out)
    else if (/\.tsx?$/.test(entry.name) && !/\.(?:d|test)\.tsx?$/.test(entry.name)) out.push(path)
  }
  return out
}

function scan({ wide }) {
  const findings = []
  for (const file of sources(join(root, 'apps/web'))) {
    const text = readFileSync(file, 'utf8')
    if (!wide && !READS_CATALOG.test(text)) continue
    const name = relative(root, file).split('\\').join('/')
    for (const finding of findHardcodedPlurals(text, name)) findings.push(finding)
  }
  return findings
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wide = process.argv.includes('--wide')
  const prune = process.argv.includes('--prune')
  const allowlist = JSON.parse(readFileSync(ALLOWLIST, 'utf8'))
  const findings = scan({ wide })
  const seen = new Set(findings.map((f) => `${f.where}|${f.literal}`))
  const fresh = findings.filter((f) => !(`${f.where}|${f.literal}` in allowlist))

  console.log(
    `hardcoded plurals: ${findings.length} finding(s), ${Object.keys(allowlist).length} allowlisted, ${fresh.length} new${wide ? ' (wide scope: every file, not just catalog readers)' : ''}`,
  )
  for (const finding of fresh) console.log(`  NEW ${finding.where}  ${finding.literal}`)

  if (prune) {
    const kept = Object.fromEntries(Object.entries(allowlist).filter(([key]) => seen.has(key)))
    const dropped = Object.keys(allowlist).length - Object.keys(kept).length
    writeFileSync(ALLOWLIST, `${JSON.stringify(kept, null, 2)}\n`)
    console.log(`pruned ${dropped} entr${dropped === 1 ? 'y' : 'ies'}`)
  }

  if (fresh.length > 0) {
    console.error(
      '\nA count and a noun belong in the catalog, where the plural block selects the right form. Add the key and read it, or add an allowlist entry with the reason it cannot move yet.',
    )
    process.exit(1)
  }
  console.log('no unallowlisted hardcoded plural')
}
