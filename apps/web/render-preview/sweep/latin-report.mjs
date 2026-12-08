#!/usr/bin/env node
/**
 * Turn a `--latin --register` sweep into the audit lists.
 *
 *   node render-preview/sweep/latin-report.mjs [/tmp/sweep-results.json]
 *
 * Reads the sweep's results (default /tmp/sweep-results.json), separates Latin runs that are fixture
 * values (found inside seeds/*.json) from app copy, keeps single words in their own bucket because a
 * fixture containing the word makes the word look like a fixture value, and prints a markdown report
 * with the run's provenance at the top. It reports; it never judges.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const results = process.argv[2] || '/tmp/sweep-results.json'
const rows = JSON.parse(fs.readFileSync(results, 'utf8'))

// Every string a seed can put on the page, so a fixture title is never read as untranslated copy.
const fixtures = []
const seedNames = []
for (const file of fs.readdirSync(path.join(here, 'seeds')).sort()) {
  if (!file.endsWith('.json')) continue
  seedNames.push(file)
  const walk = (value) => {
    if (typeof value === 'string') fixtures.push(value)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') Object.values(value).forEach(walk)
  }
  walk(JSON.parse(fs.readFileSync(path.join(here, 'seeds', file), 'utf8')))
}
const blob = fixtures.join(' || ').toLowerCase()

// Latin that is not copy: currency codes, a timezone, file extensions. Keep this list short and
// argue for each entry, or it becomes the place findings go to die.
const EXCEPTIONS = new Set(['usd', 'africa/cairo', 'utc', 'pdf', 'csv', 'json', 'ics', 'api'])

const byPage = new Map()
for (const row of rows) {
  for (const shot of row.shots || []) {
    if (!shot.latin) continue
    const app = []
    const single = []
    const fixture = []
    for (const run of shot.latin) {
      const low = run.toLowerCase().trim()
      if (EXCEPTIONS.has(low)) continue
      if (run.includes(' ')) (low && blob.includes(low) ? fixture : app).push(run)
      else if (blob.includes(low)) fixture.push(run)
      else single.push(run)
    }
    const seen = byPage.get(row.page)
    const weight = app.length + single.length
    if (!seen || weight > seen.app.length + seen.single.length)
      byPage.set(row.page, { app, single, fixture, register: shot.register || [] })
  }
}

const sha = (() => {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: path.join(here, '..', '..', '..', '..') })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
})()

const dirty = [...byPage.entries()].filter(([, v]) => v.app.length)
const clean = [...byPage.entries()].filter(([, v]) => !v.app.length)
const out = []
out.push('# Arabic Latin-text audit', '')
out.push(`- Tree: \`${sha}\`, apps/web`)
out.push(`- Date: ${new Date().toISOString().slice(0, 10)}`)
out.push(`- State: \`arabic\` (language.locale=ar), 1280x900, light`)
out.push(`- Seeds in the run: ${seedNames.join(', ') || 'none'}`)
out.push(`- Routes audited: ${byPage.size}`)
out.push(`- Routes with app-copy English: ${dirty.length}`)
out.push(`- Routes clean: ${clean.length}`, '')
out.push(
  'Method: every text node of the rendered page is read from the DOM and Latin-alphabet runs are collected. A run found inside a seed file is a fixture value; a multi-word run that is not is app copy. Single words are listed separately as "needs a frame to confirm". Register counts are MSA particles per Arabic string; one marker is a hint, several is a finding.',
  '',
)
dirty.sort((a, b) => b[1].app.length + b[1].single.length - (a[1].app.length + a[1].single.length))
out.push('## Worst by count', '', '| route | app copy | single word |', '| --- | --- | --- |')
for (const [page, v] of dirty.slice(0, 10))
  out.push(`| \`${page}\` | ${v.app.length} | ${v.single.length} |`)
out.push('')
for (const [page, v] of dirty) {
  out.push(`## \`${page}\``, '', `App copy (${v.app.length}):`)
  for (const a of v.app) out.push(`- ${a}`)
  if (v.single.length)
    out.push('', `Single word, needs a frame to confirm (${v.single.length}): ${v.single.join(', ')}`)
  if (v.fixture.length) out.push('', `Fixture values seen (${v.fixture.length}): ${v.fixture.join(', ')}`)
  const multi = v.register.filter((r) => r.msa.length > 1)
  if (multi.length) {
    out.push('', `Register, two or more MSA markers in one string (${multi.length}):`)
    for (const r of multi) out.push(`- [${r.msa.join(', ')}] ${r.text}`)
  }
  out.push('')
}
if (clean.length) {
  out.push('## Clean routes', '')
  for (const [page] of clean) out.push(`- \`${page}\``)
  out.push('')
}
process.stdout.write(out.join('\n'))
