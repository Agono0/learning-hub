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
import { requireScanned } from './lib/require-scanned.mjs'

export const PYTHON_ALLOWLIST = ['.claude/skills/ui-ux-pro-max/']

/**
 * The one Python file this repo keeps outside the vendored tree, by exact path.
 *
 * `scripts/spec-status-census.py` was the classifier behind status marks in the deleted
 * remaining-work document; its former path is listed in `docs/spec-inventory.md`. It is a reading tool, not lane tooling: it touches no app code and its
 * output is the document's counts. Allowing the directory would be the wrong shape - a second
 * script dropped beside it would pass - so this is one path, matched exactly, and a `.pyc` or a
 * `-v2` neighbour still fails.
 */
/**
 * `scripts/spec-13-manifest.py` was the second tool of the same shape: it read the settings spec
 * folder and wrote its countable form, and touched no app code. It went with the folder in phase 4 of the 0.1 alpha. Its path stays listed as history and
 * the rule stays one exact path, so a `.pyc`, a `-v2` neighbour or a second script dropped beside it
 * still fails.
 */
/**
 * `scripts/destructive-sweep.py` is the third tool of the same shape (#3352). It reads the app's
 * `useMutation` call sites and records what stands between a destructive control and its write;
 * its docstring states the method so the row set can be re-run and argued with. It touches no app
 * code - it reads the tree and writes its rows to stdout. Added in 137b8655e with the row set it
 * produced, and referenced by nothing else, so it is a reading tool and not lane tooling. One
 * exact path, for the reason above: a `.pyc`, a `-v2` neighbour or a second script dropped beside
 * it still fails.
 */
export const PYTHON_ALLOWED_FILES = [
  'scripts/spec-status-census.py',
  'scripts/spec-13-manifest.py',
  'scripts/destructive-sweep.py',
]

// Python by name: any case, and the stub, windowed and compiled variants.
const PYTHON_NAME = /\.(py|pyw|pyi|pyc|pyo)$/i
// Even inside the vendored tree, a file named like a one-off lane script is not vendored code.
const LANE_SCRIPT_NAME = /^(patch|fix|tmp|temp)[_-]/i

export function strayPython(paths) {
  return paths.filter((p) => {
    if (!PYTHON_NAME.test(p)) return false
    if (PYTHON_ALLOWED_FILES.includes(p)) return false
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
  // An empty `git ls-files` used to print "no stray python files" and pass.
  requireScanned({ label: 'check:stray-python', roots: ['git ls-files'], found: tracked.length })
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
