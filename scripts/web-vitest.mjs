/**
 * Run one `apps/web` vitest suite, through bun when bun is installed and through the installed
 * vitest when it is not.
 *
 * Why this exists: `check:honest-refusal` and `check:anonymous-refusal` were
 * `bun run --filter @learning-hub/web test -- <file>`, so on a box without bun they died in 0.3 s
 * with `sh: 1: bun: Permission denied` and the runner reported NO-TOOL. A gate that cannot start
 * reads as "not applicable" when it means "not checked" - and the suite underneath is plain vitest,
 * which is installed wherever the app's dependencies are. The wrapper picks the runner the box has
 * and says which one it used, so a reader can tell the difference between the two paths.
 *
 * Exit codes: the suite's own, 2 when neither runner could be found.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const web = join(root, 'apps', 'web')
const file = process.argv[2]
if (!file) {
  console.error('web-vitest: usage: node scripts/web-vitest.mjs <test file, relative to apps/web>')
  process.exit(2)
}

const bun = spawnSync('bun', ['--version'], { encoding: 'utf8' })
const throughBun = bun.status === 0

let run
if (throughBun) {
  run = {
    cmd: 'bun',
    args: ['run', '--filter', '@learning-hub/web', 'test', '--', file],
    cwd: root,
    how: `bun run --filter @learning-hub/web test -- ${file}`,
  }
} else {
  const bin = [
    join(root, 'node_modules', '.bin', 'vitest'),
    join(web, 'node_modules', '.bin', 'vitest'),
  ].find((candidate) => existsSync(candidate))
  if (!bin) {
    console.error(
      'web-vitest: neither bun nor an installed vitest was found, so the suite could not run at all',
    )
    process.exit(2)
  }
  run = {
    cmd: bin,
    args: ['run', file],
    cwd: web,
    how: `${bin.startsWith(root) ? bin.slice(root.length + 1) : bin} run ${file}`,
  }
}

console.error(
  `web-vitest: ${file} through ${run.how}` +
    (throughBun ? '' : ' (bun is not installed on this box, so vitest runs directly)'),
)
const child = spawnSync(run.cmd, run.args, { cwd: run.cwd, stdio: 'inherit' })
if (child.error) {
  console.error(`web-vitest: could not start ${run.cmd}: ${child.error.message}`)
  process.exit(2)
}
process.exit(child.status ?? 1)
