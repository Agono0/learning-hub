/**
 * The wiring ratchet's verdict, as a pure function so a test can feed it a graph.
 *
 * Three ways to fail, and every one names the module:
 *   offender  a module has no reader surface and is not in the baseline. That is a new module nobody
 *             reads, or an old module that just lost its last reader (the regression this repo keeps
 *             making). The caller adds the file that used to read it.
 *   stale     a module is in the baseline but now has a reader. The same PR must delete the line, so
 *             the number in the baseline is true at every commit.
 *   grown     the baseline gained a line compared with the base. A baseline only shrinks, and a line
 *             that is true today is not by itself a reason to add it: growth is what a barrel removal
 *             or a landing nobody wired looks like, and recording it silently is how a gate stops
 *             meaning anything. Skipped when the base baseline has no `schemaVersion` (the one-time
 *             start of this rule).
 *
 * A grown line is allowed only when the baseline records why it is there, in `reasons`:
 *
 *   { at: '<commit or date>', prefixes: ['packages/core/src/audio/'], why: '<what happened>' }
 *
 * `prefixes` names the modules the reason covers, as a path or a directory ending in `/`. A reason
 * with an empty `why` covers nothing, so the exception cannot be taken by accident, and the record
 * sits next to the number it explains rather than in a commit message nobody re-reads.
 */
export function wiringVerdict({ unreachable, baselineModules, baseBaselineModules, reasons = [] }) {
  const inBaseline = new Set(baselineModules)
  const reached = new Set(unreachable)
  const offenders = unreachable.filter((m) => !inBaseline.has(m))
  const stale = baselineModules.filter((m) => !reached.has(m))
  let grown = []
  if (baseBaselineModules) {
    const base = new Set(baseBaselineModules)
    grown = baselineModules.filter((m) => !base.has(m))
  }
  const covers = (reason, mod) => {
    if (!String(reason?.why ?? '').trim()) return false
    return (reason?.prefixes ?? []).some((p) =>
      String(p).endsWith('/') ? mod.startsWith(String(p)) : mod === String(p),
    )
  }
  const unexplained = grown.filter((m) => !reasons.some((r) => covers(r, m)))
  return {
    offenders,
    stale,
    grown,
    unexplained,
    explained: grown.length - unexplained.length,
    ok: offenders.length === 0 && stale.length === 0 && unexplained.length === 0,
  }
}
