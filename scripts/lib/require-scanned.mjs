/**
 * Refuse to report a verdict about a tree that was not read.
 *
 * A gate that walks a directory has three outcomes, and most gates implement two: it found
 * something, or it found nothing. The third - "I looked, and there was nothing there to look at" -
 * is neither, and it is the one that turns a moved directory into a green run. `check-route-wiring`
 * printed `handlers 0, routes 0, findings 0` and exited 0 after its handler directory was renamed,
 * and `check-extensionless-imports` printed `ok: 0 source file(s)` when none of its three roots
 * existed (#8008).
 *
 * `check-workflow-shape.mjs` already implements the third outcome - "no workflow files found under
 * .github/workflows, so nothing was checked", exit 1 - and this module is that behaviour in one
 * place, with the repo's could-not-run code.
 *
 * Exit 2, not 1: nothing was found wrong, and nothing was checked either. `run-checks.mjs` maps 2 to
 * COULD-NOT-RUN, so the row reads as the third state instead of a red a lane has to disprove.
 *
 * A caller that legitimately expects an empty walk passes `allowEmpty` with the reason, so the
 * default is refuse and the exception is visible in the code that takes it.
 */

/**
 * The decision, without the exit, so a test can read it.
 *
 * @param {{label: string, roots: string[], found: number, allowEmpty?: string|null}} options
 *   `label` is the gate's name as the runner knows it, `roots` the paths or sources it looked in,
 *   `found` how many files (or rows) the walk yielded, `allowEmpty` a reason when zero is expected.
 * @returns {{code: number, message: string}|null} null when the gate may report a verdict.
 */
export function emptyScan({ label, roots, found, allowEmpty = null }) {
  if (found > 0) return null
  if (allowEmpty) return null
  const where = roots.join(', ')
  return {
    code: 2,
    message: `${label} could not run: nothing was found under ${where}, so nothing was checked`,
  }
}

/**
 * Exit 2 with a line naming the roots when the walk yielded nothing. Returns normally otherwise, so
 * a caller keeps its own verdict logic below.
 *
 * The exit and error sinks are parameters so a test can assert the call without spawning a process.
 */
export function requireScanned(options, sinks = {}) {
  const verdict = emptyScan(options)
  if (verdict === null) return
  const fail = sinks.fail ?? ((code) => process.exit(code))
  const report = sinks.report ?? ((line) => console.error(line))
  report(verdict.message)
  fail(verdict.code)
}
