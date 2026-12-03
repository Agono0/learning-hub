/**
 * Fails when a tracked Python file sits outside the allowlist. Lane tooling such as one-off
 * patch_*.py scripts has reached main and PR bodies this way; the only Python this repo keeps is
 * the vendored skills tree. Run via `npm run check:stray-python`.
 *
 * Companion test: `scripts/check-stray-python.test.mjs`.
 */
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const PYTHON_ALLOWLIST = ['.claude/skills/ui-ux-pro-max/']

export function strayPython(paths) {
  return paths.filter(
    (p) => p.endsWith('.py') && !PYTHON_ALLOWLIST.some((prefix) => p.startsWith(prefix)),
  )
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\0')
    .filter(Boolean)
  const stray = strayPython(tracked)
  if (stray.length > 0) {
    for (const p of stray) console.error(`stray python file: ${p}`)
    console.error('Python is only allowed under: ' + PYTHON_ALLOWLIST.join(', '))
    process.exit(1)
  }
  console.log('no stray python files')
}
