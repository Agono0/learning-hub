/**
 * Quarantine rules as pure functions (spec 22/12 REL-1403, REL-1404).
 *
 * No file system, no clock: the caller passes `today`, the set of files that
 * exist and the gate-required tests, so every rule can be checked with a
 * fixture. scripts/check-test-hygiene.mjs reads the repository and calls these.
 */

/** REL-1403 rule 1: a quarantine lasts at most this many days (`proposal`). */
export const MAX_QUARANTINE_DAYS = 30
/** REL-1403 rule 3: this many passes in a row make a test ready to leave. */
export const READY_AFTER_PASSES = 10
/** REL-1403 rule 5: a test quarantined this many times needs a rewrite. */
export const REWRITE_AFTER_QUARANTINES = 2

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TEAM_WORD_RE = /\b(team|group|squad|department|guild|crew|org|company)\b/i

/** Whole days from `from` to `to` (both YYYY-MM-DD). Negative when `to` is earlier. */
export function daysBetween(from, to) {
  const a = Date.UTC(...from.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))))
  const b = Date.UTC(...to.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))))
  return Math.round((b - a) / 86400000)
}

/** REL-1404 rule 3: an owner is one person, not a team or a group. */
export function isPersonOwner(owner) {
  if (typeof owner !== 'string') return false
  const name = owner.trim()
  if (name.length < 2) return false
  return !TEAM_WORD_RE.test(name)
}

/**
 * Check one quarantine entry. Returns a list of { rule, reason } so a reader
 * can see which REL rule a failure belongs to. An empty list means valid.
 *
 * entry: { file, owner, reason, deadline, added?, quarantine_count? }
 * ctx:   { today, fileExists(file) -> bool, gateRequired: Set<string> }
 */
export function checkEntry(entry, ctx) {
  const out = []
  const name = entry?.file ?? '(no file)'
  const today = ctx.today

  if (!entry?.file || !ctx.fileExists(entry.file)) {
    out.push({ rule: 'REL-1403', reason: `${name} is quarantined but does not exist` })
    return out
  }
  if (ctx.gateRequired?.has(entry.file)) {
    out.push({
      rule: 'REL-1403.8',
      reason: `${name} is a gate-required test and cannot be quarantined`,
    })
  }
  if (!isPersonOwner(entry.owner)) {
    out.push({
      rule: 'REL-1404.3',
      reason: entry.owner
        ? `${name} has an owner that is not one person (${entry.owner})`
        : `${name} has no owner`,
    })
  }
  if (!entry.reason || entry.reason.trim().length < 10) {
    out.push({ rule: 'REL-1403.1', reason: `${name} has no reason worth reading` })
  }
  if (!DATE_RE.test(entry.deadline ?? '')) {
    out.push({ rule: 'REL-1403.1', reason: `${name} has no YYYY-MM-DD deadline` })
  } else {
    if (entry.deadline < today) {
      out.push({
        rule: 'REL-1403.4',
        reason: `${name} was due out of quarantine on ${entry.deadline}, ${daysBetween(entry.deadline, today)} day(s) overdue`,
      })
    }
    if (DATE_RE.test(entry.added ?? '')) {
      const span = daysBetween(entry.added, entry.deadline)
      if (span > MAX_QUARANTINE_DAYS) {
        out.push({
          rule: 'REL-1403.1',
          reason: `${name} is quarantined for ${span} days, more than the ${MAX_QUARANTINE_DAYS} allowed`,
        })
      }
    }
  }
  if (Number(entry.quarantine_count ?? 1) >= REWRITE_AFTER_QUARANTINES + 1) {
    out.push({
      rule: 'REL-1403.5',
      reason: `${name} has been quarantined ${entry.quarantine_count} times and needs a rewrite, not another quarantine`,
    })
  }
  return out
}

/**
 * REL-1403 rule 3: the newest outcomes last. Ready to leave when the last
 * READY_AFTER_PASSES runs all passed. Fewer runs than that is not ready.
 */
export function readyToLeave(outcomes) {
  if (!Array.isArray(outcomes) || outcomes.length < READY_AFTER_PASSES) return false
  return outcomes.slice(-READY_AFTER_PASSES).every((o) => o === 'pass')
}
