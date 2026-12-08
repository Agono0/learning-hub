/**
 * Logical-direction ratchet (spec 13 I18N-003) - run via `npm run check:direction`.
 *
 * Counts physical-direction utilities (ml-/mr-/pl-/pr-, left-/right-, text-left/right,
 * border-l/r, rounded-l/r) per file under apps/web and compares with
 * scripts/logical-direction-baseline.json. Fails when a file has more than its
 * baseline (new files baseline 0). Fewer is fine: run with --update to lower the baseline.
 *
 * What it cannot tell apart: a utility from a string literal (except the two direction names, `left-to-right`
 * and `right-to-left`, which are not counted). The patterns match any `left-` or
 * `right-` token, so an i18n key such as 'collab.search.export.left-out' and the membership reason
 * 'left-workspace' count exactly like `ml-2` does. Three files in the baseline are there only for
 * their strings, `diagnostics/DirectionAuditPanel.tsx` among them: that panel's placeholder text
 * shows the reader physical utilities to paste, so those tokens are its subject, not its layout.
 * That matters when a run goes red: `--update` records those strings as if they were
 * utilities, so regenerating the baseline to get a green run silences real utilities in the same
 * sweep. Fix the utilities, then lower the baseline, and do not read a green ratchet as proof that
 * a file has no physical classes.
 *
 * One entry is there for the opposite reason: `planner/OneClockDial.tsx` centres a symmetric lens
 * with `left-1/2 top-1/2` and a negative `marginLeft`/`marginTop`, and centring has no RTL meaning to
 * preserve, so that utility is correct and the baseline records the decision rather than a debt.
 *
 * Only files git carries are read (`./lib/source-files.mjs`): the stylesheets the render harness
 * compiles are git-ignored build output, and they exist only where someone ran the build.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sourceFileFilter } from './lib/source-files.mjs'
import { missingBaselinePaths } from './lib/baseline-paths.mjs'

// LH_GATE_ROOT lets the harness in scripts/gates-fail-on-findings.test.mjs point the gate at a
// scratch tree, the way the other gates that already take it do. Unset, this is the checkout.
const root = process.env.LH_GATE_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'logical-direction-baseline.json')
const EXTS = /\.(tsx|ts|css)$/
const SKIP = new Set(['node_modules', '.next', 'out', 'tests', 'dist'])
const PATTERNS = [
  /(?<![\w-])-?(?:ml|mr|pl|pr)-[\w[(]/g,
  // `left-to-right` and `right-to-left` are the names of the two reading directions, in copy and in
  // keys, never a positioning utility (there is no `right-to-*` utility). Without the lookahead every
  // sentence about RTL counts as one.
  /(?<![\w-])(?:left|right)-(?!to-(?:left|right)(?![\w-]))[\w[(]/g,
  /(?<![\w-])text-(?:left|right)(?![\w-])/g,
  /(?<![\w-])(?:border|rounded)-[lr](?:-[\w[]+)?(?![\w-])/g,
]

/**
 * Strip catalog-key strings before counting. A key is a dotted identifier (`collab.search.export.left-out`)
 * and a class list never is, so a quoted key whose token happens to look like a utility is not one.
 * Class lists in quotes (`className="ml-2"`) have no dot and are still counted.
 */
export function stripCatalogKeys(text) {
  return text.replace(/(['"])([a-z][\w]*(?:\.[\w-]+)+)\1/g, '$1$1')
}

/** Strip comments before counting: prose that says "left-to-right" is not a utility. */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/** Per-file physical-direction counts, keyed by repo-relative path. */
export function countPhysical(dir = join(root, 'apps', 'web')) {
  const out = {}
  const include = sourceFileFilter(root)
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (EXTS.test(e.name) && include(p)) {
        const text = stripCatalogKeys(stripComments(readFileSync(p, 'utf8')))
        const n = PATTERNS.reduce((a, re) => a + (text.match(re)?.length ?? 0), 0)
        if (n > 0) out[relative(root, p).split('\\').join('/')] = n
      }
    }
  }
  walk(dir)
  return out
}

/** Files whose count exceeds the baseline. */
export function regressions(current, baseline) {
  return Object.entries(current)
    .filter(([f, n]) => n > (baseline[f] ?? 0))
    .map(([f, n]) => ({ file: f, count: n, allowed: baseline[f] ?? 0 }))
}

/** The two totals a reader must not confuse: what the tree has now, and what the baseline allows. */
export function totals(current, baseline) {
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
  return { found: sum(current), allowed: sum(baseline) }
}

/** The one summary line, printed for a clean tree and a red one: found vs allowed, spelled out. */
export function summaryLine(current, baseline, ok) {
  const { found, allowed } = totals(current, baseline)
  return `direction: ${ok ? 'ok' : 'FAIL'}: found ${found} physical utilities now in ${Object.keys(current).length} files; the baseline allows ${allowed} in ${Object.keys(baseline).length} files`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = countPhysical()
  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(
      Object.entries(current).sort(([a], [b]) => a.localeCompare(b)),
    )
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    console.log(`baseline written: ${Object.keys(sorted).length} files`)
  } else {
    const baseline = requireBaseline(BASELINE, 'baseline')
    // Present is not the same as describing this tree: a row for a file that is gone absorbs any
    // future finding created at that path again, which is the slow version of the same fail-open.
    const goneFiles = missingBaselinePaths(root, Object.keys(baseline))
    if (goneFiles.length > 0) {
      for (const file of goneFiles) console.error(`  missing ${file}: in the baseline, not in the tree`)
      console.error(
        `check-logical-direction: ${goneFiles.length} baseline row(s) name a file that is not in the tree. Run with --update to drop them.`,
      )
      process.exit(1)
    }
    const bad = regressions(current, baseline)
    if (bad.length) {
      for (const b of bad)
        console.error(`direction: ${b.file} has ${b.count}, allowed ${b.allowed}`)
      console.error(summaryLine(current, baseline, false))
      console.error('Use logical utilities (ms-/me-/ps-/pe-, text-start/end, start-/end-).')
      process.exit(1)
    }
    console.log(`${summaryLine(current, baseline, true)}; no file is above its allowance`)
  }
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
      `check-logical-direction: no ${what} at ${file} - refusing to report "no findings" against nothing`,
    )
    process.exit(1)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
