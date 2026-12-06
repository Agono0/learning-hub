#!/usr/bin/env node
/**
 * The local gate: `bun run check`, and the one place that decides whether this box can run the
 * whole-program typecheck.
 *
 * Why it decides rather than documents: the whole-program typecheck cannot fit on a small box. The
 * native compiler was killed at 12 s checking `packages/core` alone, anon-rss 1857968 kB against
 * 1999 MB of RAM, and `apps/web` as one program needed more than 6.1 GB on the CI runner (see the
 * typecheck step in .github/workflows/ci.yml). A second instruction for small boxes - "run these
 * two commands instead" - is exactly the step a person forgets, so the gate reads the machine it is
 * on and prints which path it took, in one line, with the number it decided on.
 *
 * On a box that can hold the program: typecheck, lint, check:members, test:dom, test.
 * On one that cannot: the whole-program typecheck is skipped, and `check:members` carries the
 * small-box typecheck instead (`typecheck:changed`, the closure of what changed). The decision is
 * printed, so nobody reads a green as "the whole program was checked" when it was not.
 *
 * Flags: `--dry-run` prints the plan and the decision without running a step. `--steps a,b` runs
 * only the named npm scripts, which exists so a test can prove the dispatcher fails when a step
 * fails without running the whole gate. `CHECK_MEMORY_BYTES` is a test-only seam that overrides the
 * memory the decision is made on.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/** What the whole-program typecheck needs: apps/web alone needed more than 6.1 GB on the CI runner. */
export const WHOLE_PROGRAM_BYTES = 7 * 1024 ** 3

/** The steps of the full gate, in the order they have always run. */
export const FULL_STEPS = ['typecheck', 'lint', 'check:members', 'test:dom', 'test']

/** The steps a box that cannot hold the program runs instead; `check:members` includes the closure. */
export const SMALL_BOX_STEPS = ['lint', 'check:members', 'test:dom', 'test']

const gb = (bytes) => `${(bytes / 1024 ** 3).toFixed(1)} GB`

/**
 * The plan for a box with `availableBytes` free. Pure, so the decision is testable without a
 * particular machine: `{ path, steps, line }`.
 */
export function plan(availableBytes) {
  const fits = availableBytes >= WHOLE_PROGRAM_BYTES
  const steps = fits ? FULL_STEPS : SMALL_BOX_STEPS
  const line = fits
    ? `check: whole-program path (${gb(availableBytes)} available, the whole-program typecheck needs about ${gb(WHOLE_PROGRAM_BYTES)})`
    : `check: small-box path (${gb(availableBytes)} available, the whole-program typecheck needs about ${gb(WHOLE_PROGRAM_BYTES)}), skipping the whole-program typecheck and running ${steps.join(' + ')}; check:members carries typecheck:changed`
  return { path: fits ? 'whole-program' : 'small-box', steps, line }
}

/** Free memory on this box, or Infinity when it cannot be read (so the full gate still runs). */
function availableBytes() {
  const forced = Number(process.env.CHECK_MEMORY_BYTES ?? '')
  if (Number.isFinite(forced) && forced > 0) return forced
  try {
    const meminfo = readFileSync('/proc/meminfo', 'utf8')
    const field = (name) => {
      const match = new RegExp(`^${name}:\\s+(\\d+) kB`, 'm').exec(meminfo)
      return match ? Number(match[1]) * 1024 : null
    }
    return field('MemAvailable') ?? field('MemTotal') ?? Infinity
  } catch {
    return Infinity
  }
}

function pickRunner() {
  const bun = spawnSync('bun', ['--version'], { encoding: 'utf8' })
  return bun.status === 0 ? ['bun', ['run']] : ['npm', ['run', '--silent']]
}

function main() {
  const argv = process.argv.slice(2)
  const dryRun = argv.includes('--dry-run')
  const onlyIndex = argv.indexOf('--steps')
  const only = onlyIndex >= 0 ? (argv[onlyIndex + 1] ?? '').split(',').filter(Boolean) : null

  const chosen = plan(availableBytes())
  console.log(chosen.line)
  const steps = only ?? chosen.steps
  if (only) console.log(`check: running only ${steps.join(', ')} (--steps)`)

  const runner = pickRunner()
  console.log(`check: ${steps.length} step(s) through ${runner[0]} run: ${steps.join(', ')}`)
  if (dryRun) return 0

  for (const step of steps) {
    console.log(`\n=== ${step}`)
    const run = spawnSync(runner[0], [...runner[1], step], {
      cwd: dirname(dirname(fileURLToPath(import.meta.url))),
      stdio: 'inherit',
      env: process.env,
    })
    if (run.status !== 0) {
      console.error(`\ncheck: ${step} failed (exit ${run.status ?? 'signal'}), stopping here`)
      return run.status ?? 1
    }
  }
  console.log(`\ncheck: ${steps.length} step(s) passed (${chosen.path})`)
  return 0
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main())
