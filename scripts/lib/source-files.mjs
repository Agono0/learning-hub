/**
 * Which files a static gate reads: the ones git would carry.
 *
 * `check:motion-numbers` and `check:direction` both walk a directory and judge every source file in
 * it. A stylesheet the render harness compiles is not source: `apps/web/render-preview/panel.css`
 * and `panel-sweep.css` are written by `render-preview/build-css.mjs` and the sweep build, are
 * listed in `apps/web/.gitignore`, and exist only on a machine that ran the build. Their motion
 * numbers and physical utilities are the ones the sources they compile already carry, so scanning
 * them made both gates pass or fail by whether someone had built the harness - not by anything in
 * the tree, and not something a commit can fix.
 *
 * The set is tracked files plus untracked ones git does not ignore, so a new file is scanned before
 * it is added, and generated output never is. Outside a checkout there is no such set, and every
 * file is read: a test fixture in a temp directory scans exactly as it did before.
 */
import { execFileSync } from 'node:child_process'
import { isAbsolute, relative } from 'node:path'

/** Repo-relative paths git carries, or null when this is not a git checkout. */
export function gitFileSet(root) {
  let listed
  try {
    listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    return null
  }
  return new Set(listed.split('\0').filter(Boolean))
}

/**
 * A predicate over absolute paths: true when the gate should read that file. Files outside the
 * checkout are always read, so a gate driven against a temp directory keeps its old meaning.
 */
export function sourceFileFilter(root) {
  const tracked = gitFileSet(root)
  if (!tracked) return () => true
  return (path) => {
    const rel = relative(root, path)
    if (rel.startsWith('..') || isAbsolute(rel)) return true
    return tracked.has(rel.split('\\').join('/'))
  }
}
