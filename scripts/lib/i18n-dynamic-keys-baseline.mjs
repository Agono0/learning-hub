/**
 * The payload `check-i18n-dynamic-keys.mjs --update` writes.
 *
 * Everything in the baseline is measured from the tree except one field: `reason`, the sentence
 * that says why the ceiling moved. That sentence is not recoverable from the number, so a rewrite
 * that dropped it would leave a number nobody can argue with - the defect this module exists to
 * prevent. A rewrite therefore carries the reason forward, and writes no `reason` key at all when
 * the file it replaces had none (an absent reason is honest; an empty string is not).
 *
 * Every other field comes from this run: a stale ceiling, date, shape breakdown or file count must
 * never survive a measurement.
 */
export function nextDynamicKeyBaseline({
  total,
  byShape,
  filesWithFindings,
  previous,
  today,
  scope,
  command,
}) {
  const reason = previous && typeof previous.reason === 'string' ? previous.reason.trim() : ''
  return {
    ceiling: total,
    measuredAt: today,
    command,
    scope,
    ...(reason ? { reason } : {}),
    byShape,
    filesWithFindings,
  }
}
