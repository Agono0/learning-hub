/**
 * The catalog and i18n checks, the merge base against this branch.
 *
 * Why these checks. Every one of them reads the tree and answers "does what the app declares match
 * what it renders" - a lane subset, a surface manifest, a registration, a key a component asks for.
 * They are the family that let a catalog which did not even parse sit on main while the gate that
 * would have caught it stayed green, because that gate ran only in ci.yml, which is main-only, and
 * its red is compared against the base and dropped when the base is red too. On a pull request none
 * of them ran at all.
 *
 * Why a comparison instead of a plain run. Six of the ten are red on main as this is written
 * (measured 2026-12-07 at 5be1a6f83: surface-lane-manifests 3 findings, lane-registrations 1,
 * i18n-parity 1, i18n-keys-used 1 new key, i18n-key-families 1 new family and 1 gone ratchet entry,
 * i18n-dynamic-keys above its ceiling). A step that ran them and failed on red would be red on
 * every pull request whatever the pull request did, which is how a check gets ignored - the same
 * reason route-bytes and plural forms are measured at both ends here. So each check runs twice and
 * only a check that is green at the merge base and red on the branch fails this job. A check that
 * is red at both ends is printed with its verdict and does not fail: its absolute state is main
 * CI's business, and fixing it is a change of its own.
 *
 * The limitation, stated rather than discovered later: for a check that is already red at the merge
 * base, a *new* finding inside it is not separated from the inherited ones here. The checks that
 * carry their own baselines (i18n-key-families, i18n-dynamic-keys, i18n-keys-used) do that
 * comparison inside themselves; the others are exit-code only until they are green on main.
 *
 * A check that did not run is not a pass: a missing verdict file fails this step, because a
 * comparison against a run that did not happen reads as a clean branch.
 */
const fs = require('node:fs')

const CHECKS = [
  'surface-catalogs',
  'surface-manifests',
  'lane-registrations',
  'surface-lane-manifests',
  'i18n-parity',
  'i18n-coverage',
  'i18n-keys-used',
  'i18n-namespaces',
  'i18n-key-families',
  'i18n-dynamic-keys',
]

function readExit(phase, name) {
  const path = `/tmp/${phase}-${name}.exit`
  if (!fs.existsSync(path)) return null
  const raw = fs.readFileSync(path, 'utf8').trim()
  if (raw === '') return null
  const value = Number(raw)
  return Number.isInteger(value) ? value : null
}

const rows = []
const problems = []

for (const name of CHECKS) {
  const base = readExit('base', name)
  const head = readExit('head', name)
  let verdict
  if (base === null || head === null) {
    verdict = 'NOT RUN'
    problems.push(
      `check:${name} produced no verdict ${base === null ? 'at the merge base' : 'on this branch'}, so nothing was checked`,
    )
  } else if (head === 0) {
    verdict = 'ok'
  } else if (base !== 0) {
    verdict = 'red at the merge base too'
  } else {
    verdict = 'NEW RED'
    problems.push(`check:${name} is green at the merge base and red on this branch`)
  }
  rows.push({ name, base, head, verdict })
}

const lines = ['### Catalogs and i18n', '', '| check | merge base | this branch | verdict |', '| --- | --- | --- | --- |']
for (const row of rows) {
  const show = (code) => (code === null ? 'did not run' : code === 0 ? 'pass' : `red (${code})`)
  lines.push(`| \`check:${row.name}\` | ${show(row.base)} | ${show(row.head)} | ${row.verdict} |`)
}
lines.push('')

for (const row of rows) {
  if (row.verdict !== 'NEW RED') continue
  lines.push(`#### check:${row.name}`, '', '```')
  const out = `/tmp/head-${row.name}.out`
  if (fs.existsSync(out)) {
    const text = fs.readFileSync(out, 'utf8').trimEnd().split('\n')
    lines.push(...text.slice(-40))
  } else {
    lines.push('(no output was recorded for this check)')
  }
  lines.push('```', '')
}

const summary = lines.join('\n')
fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY ?? '/dev/stdout', summary + '\n')
console.log(summary)
console.log(`catalog-family: ${rows.length} check(s), ${problems.length} problem(s)`)
for (const problem of problems) console.log(`  ${problem}`)

process.exit(problems.length === 0 ? 0 : 1)
