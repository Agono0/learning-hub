/**
 * The wiring ratchet's verdict, as a pure function so a test can feed it a graph.
 *
 * Three ways to fail, and every one names the module:
 *   offender  a module has no reader surface and is not in the baseline. That is a new module nobody
 *             reads, or an old module that just lost its last reader (the regression this repo keeps
 *             making). The caller adds the file that used to read it.
 *   stale     a module is in the baseline but now has a reader. The same PR must delete the line, so
 *             the number in the baseline is true at every commit.
 *   grown     the baseline gained a line compared with the base. A baseline only shrinks. Skipped
 *             when the base baseline has no `schemaVersion` (the one-time start of this rule).
 */
export function wiringVerdict({ unreachable, baselineModules, baseBaselineModules }) {
  const inBaseline = new Set(baselineModules)
  const reached = new Set(unreachable)
  const offenders = unreachable.filter((m) => !inBaseline.has(m))
  const stale = baselineModules.filter((m) => !reached.has(m))
  let grown = []
  if (baseBaselineModules) {
    const base = new Set(baseBaselineModules)
    grown = baselineModules.filter((m) => !base.has(m))
  }
  return {
    offenders,
    stale,
    grown,
    ok: offenders.length === 0 && stale.length === 0 && grown.length === 0,
  }
}
