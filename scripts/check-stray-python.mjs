/**
 * Fails when a tracked Python file sits outside the allowlist. Lane tooling such as one-off
 * patch_*.py scripts has reached main and PR bodies this way; the only Python this repo keeps is
 * the vendored skills tree. Run via `npm run check:stray-python`.
 *
 * Companion test: `scripts/check-stray-python.test.mjs`.
 */
import { execFileSync } from 'node:child_process'
import { closeSync, openSync, readSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const PYTHON_ALLOWLIST = ['.claude/skills/ui-ux-pro-max/']

// Python by name: any case, and the stub, windowed and compiled variants.
const PYTHON_NAME = /\.(py|pyw|pyi|pyc|pyo)$/i
// Even inside the vendored tree, a file named like a one-off lane script is not vendored code.
const LANE_SCRIPT_NAME = /^(patch|fix|tmp|temp)[_-]/i

export function strayPython(paths) {
  return paths.filter((p) => {
    if (!PYTHON_NAME.test(p)) return false
    if (!PYTHON_ALLOWLIST.some((prefix) => p.startsWith(prefix))) return true
    return LANE_SCRIPT_NAME.test(p.slice(p.lastIndexOf('/') + 1))
  })
}

/** An extensionless file whose first line is a python shebang is python too. */
export function hasPythonShebang(firstLine) {
  return /^#!.*\bpython/.test(firstLine)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 })
    .split('\0')
    .filter(Boolean)
  const stray = strayPython(tracked)
  for (const p of tracked) {
    const base = p.slice(p.lastIndexOf('/') + 1)
    if (base.includes('.') || PYTHON_ALLOWLIST.some((prefix) => p.startsWith(prefix))) continue
    try {
      const fd = openSync(p, 'r')
      const buf = Buffer.alloc(80)
      const n = readSync(fd, buf, 0, 80, 0)
      closeSync(fd)
      if (hasPythonShebang(buf.toString('utf8', 0, n).split('\n')[0])) stray.push(p)
    } catch {
      // a tracked path that cannot be read (symlink, submodule) is not python for this check
    }
  }
  if (stray.length > 0) {
    for (const p of stray) console.error(`stray python file: ${p}`)
    console.error('Python is only allowed under: ' + PYTHON_ALLOWLIST.join(', '))
    process.exit(1)
  }
  console.log('no stray python files')
}
