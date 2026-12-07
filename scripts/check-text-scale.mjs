#!/usr/bin/env node
/**
 * Micro text scale gate: no font size in apps/web may ignore the reader's text-size setting.
 *
 * The setting works by changing <html>'s font-size (SET-021, `html[data-lh-font-scale]` in
 * apps/web/app/globals.css), so only rem and em sizes move with it. 1,238 arbitrary px font sizes
 * in apps/web were frozen against it. The scale lives in the `@theme` block in globals.css; this
 * script checks the source tree against it and exits non-zero on the first class of break.
 *
 *   node scripts/check-text-scale.mjs            # the real tree
 *   node scripts/check-text-scale.mjs --self-test # planted failures must be caught
 *
 * `--self-test` runs each check against a fixture that breaks it and fails if the check passes
 * anyway, so a broken fixture reports loudly instead of a plausible "all clear". Every number this
 * prints is reproducible by running the command above; nothing here is a snapshot.
 *
 * The same assertions live in apps/web/tests/text-scale-tokens.test.ts, which is the gate when a
 * test runner is allowed to run (owner rule 17 forbids local test runs, and .github/workflows/ci.yml
 * currently sets LH_CI_TYPE_CHECK_ONLY, which pauses the CI unit job).
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const WEB = join(ROOT, 'apps/web')

/** The micro steps: token suffix -> the rem value it must declare. */
const SCALE = {
  7: '0.4375rem',
  8: '0.5rem',
  9: '0.5625rem',
  10: '0.625rem',
  11: '0.6875rem',
  12: '0.75rem',
  13: '0.8125rem',
  15: '0.9375rem',
  17: '1.0625rem',
  21: '1.3125rem',
}

/** A px font size in a Tailwind class. */
const PX_FONT_SIZE = /text-\[\d+(?:\.\d+)?px\]/

/** A `text-<n>` step class. */
const STEP_CLASS = /\btext-(\d{1,2})\b/g

function walk(dir, extensions) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path, extensions))
    else if (extensions.some((ext) => entry.name.endsWith(ext))) out.push(path)
  }
  return out
}

/** The largest root multiplier the app's text-size setting can apply, as a percent. */
function largestScalePercent(appearanceSource) {
  const match = /xlarge:\s*(\d+)/
  const found = appearanceSource && match.exec(appearanceSource)
  return found ? Number(found[1]) : null
}

/**
 * Run every check over the given inputs.
 * @returns {{failures: string[], counts: Record<string, number>}}
 */
function check({ css, sources, appearanceSource }) {
  const failures = []
  const counts = { files: sources.length, pxSites: 0, stepClasses: 0 }

  for (const [name, rem] of Object.entries(SCALE)) {
    const declared = new RegExp(`--text-${name}:\\s*([^;]+);`).exec(css)
    if (!declared) failures.push(`globals.css declares no --text-${name}`)
    else if (declared[1].trim() !== rem)
      failures.push(`--text-${name} is ${declared[1].trim()}, expected ${rem}`)
  }

  const used = new Set()
  for (const source of sources) {
    source.text.split('\n').forEach((line, index) => {
      if (PX_FONT_SIZE.test(line)) {
        counts.pxSites += 1
        failures.push(
          `${source.path}:${index + 1} sets a px font size: ${line.trim().slice(0, 120)}`,
        )
      }
      for (const match of line.matchAll(STEP_CLASS)) {
        counts.stepClasses += 1
        used.add(match[1])
      }
    })
  }

  // A step class is only worth using if globals.css declares the token it names. Asking SCALE is not
  // enough: SCALE is the list of steps this script knows the expected rem for, so a token that was
  // dropped from the @theme block still passed, and the class painted nothing.
  const declaredNames = new Set(
    [...css.matchAll(/--text-(\d{1,2}):/g)].map((match) => match[1]),
  )
  for (const name of [...used].sort((a, b) => Number(a) - Number(b))) {
    if (!declaredNames.has(name))
      failures.push(`text-${name} has no --text-${name} token, so it paints nothing`)
  }

  const percent = largestScalePercent(appearanceSource)
  if (percent === null) {
    failures.push(
      'could not read the xlarge text-size percent from packages/core/src/settings/appearance.ts',
    )
  } else {
    const smallest = Math.min(...Object.keys(SCALE).map(Number))
    const atLargest = (smallest * percent) / 100
    if (atLargest < 9)
      failures.push(
        `smallest step (${smallest}px) reaches only ${atLargest}px at ${percent}%, below the 9px floor`,
      )
    counts.smallestAtLargestPx = atLargest
  }

  return { failures, counts }
}

/** The real tree. */
function readTree() {
  const css = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
  const files = [
    ...walk(join(WEB, 'src'), ['.tsx', '.ts', '.css']),
    ...walk(join(WEB, 'app'), ['.tsx', '.ts', '.css']),
  ]
  const sources = files.map((file) => ({
    path: relative(WEB, file),
    text: readFileSync(file, 'utf8'),
  }))
  const appearanceSource = readFileSync(
    join(ROOT, 'packages/core/src/settings/appearance.ts'),
    'utf8',
  )
  return { css, sources, appearanceSource }
}

const GOOD_CSS = Object.entries(SCALE)
  .map(([name, rem]) => `  --text-${name}: ${rem};`)
  .join('\n')

/** Fixtures that each break exactly one check. A check that passes on its fixture is a bug here. */
const PLANTED = [
  {
    name: 'a px font size in a component',
    input: {
      css: GOOD_CSS,
      sources: [{ path: 'planted.tsx', text: '<p className="text-[11px]">label</p>' }],
      appearanceSource: 'xlarge: 130,',
    },
    expect: /sets a px font size/,
  },
  {
    name: 'a token with the wrong value',
    input: {
      css: GOOD_CSS.replace('--text-11: 0.6875rem;', '--text-11: 0.6rem;'),
      sources: [{ path: 'planted.tsx', text: '<p className="text-11">label</p>' }],
      appearanceSource: 'xlarge: 130,',
    },
    expect: /--text-11 is 0\.6rem/,
  },
  {
    name: 'a step class with no token',
    input: {
      // The token has to be absent from the css for this fixture to break anything: built from
      // GOOD_CSS it declared --text-12 itself, so the planted class had a token and the case could
      // never fail, which is why the self-test reported it missed for as long as nobody ran it.
      css: GOOD_CSS.replace('  --text-12: 0.75rem;\n', ''),
      sources: [{ path: 'planted.tsx', text: '<p className="text-12">label</p>' }],
      appearanceSource: 'xlarge: 130,',
    },
    expect: /text-12 has no --text-12 token/,
  },
  {
    name: 'a scale too small to stay legible',
    input: {
      css: GOOD_CSS,
      sources: [{ path: 'planted.tsx', text: '<p className="text-7">label</p>' }],
      appearanceSource: 'xlarge: 110,',
    },
    expect: /below the 9px floor/,
  },
  {
    name: 'an unreadable text-size percent',
    input: { css: GOOD_CSS, sources: [], appearanceSource: 'nothing here' },
    expect: /could not read the xlarge text-size percent/,
  },
]

if (process.argv.includes('--self-test')) {
  let missed = 0
  for (const planted of PLANTED) {
    const { failures } = check(planted.input)
    const caught = failures.some((failure) => planted.expect.test(failure))
    console.log(`${caught ? 'caught  ' : 'MISSED  '} ${planted.name}`)
    if (!caught) missed += 1
  }
  if (missed > 0) {
    console.error(`self-test FAILED: ${missed} planted failure(s) went undetected`)
    process.exit(1)
  }
  console.log(`self-test passed: all ${PLANTED.length} planted failures caught`)
  process.exit(0)
}

const { failures, counts } = check(readTree())
if (failures.length > 0) {
  for (const failure of failures.slice(0, 40)) console.error(`FAIL ${failure}`)
  if (failures.length > 40) console.error(`... and ${failures.length - 40} more`)
  console.error(`text-scale gate: ${failures.length} failure(s)`)
  process.exit(1)
}
console.log(
  `text-scale gate passed: ${counts.files} files, ${counts.stepClasses} step classes, ` +
    `${counts.pxSites} px font sizes, smallest step ${counts.smallestAtLargestPx}px at the largest setting`,
)
