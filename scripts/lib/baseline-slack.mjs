/**
 * The slack in a ratchet baseline, and the one failure every gate prints about it.
 *
 * A baseline is a ceiling, not a cushion. An entry the tree no longer violates is allowance a real
 * regression can spend without the check noticing, and until this module existed almost nothing
 * noticed: the Arabic baseline carried 77 entries for findings that were gone, the surface-lane one
 * carried 687, and every gate that owned them passed. `docs/known-red-baseline.md` already states
 * the rule in its own words - "a baseline entry that no longer fails is a pre-excused red waiting to
 * absorb a real one" - and no gate enforced it. This module is how they enforce it.
 *
 * Each gate still computes its own slack, because only it knows what one of its entries means: a
 * finding id, a file with a count, a file/rule pair with a debt, a test file with a literal. This
 * module turns that list into the same failure, so a lane that leaves slack behind reads the same
 * thing whichever gate catches it, and learns the same two things: what went stale, and the exact
 * command that clears it.
 */

/** How many entries a failure names before it summarises the rest. */
export const NAMED = 12

/**
 * Entries in `known` that `current` no longer has, sorted and de-duplicated.
 *
 * `current` may be a Map, because two gates collect their violations into one keyed by the entry
 * itself: `new Set(map)` would compare entries against `[key, value]` pairs and report every single
 * one of them as gone, which is exactly the false alarm this function exists to avoid.
 *
 * @param {Iterable<string>} known the entries a baseline still allows
 * @param {Iterable<string> | Map<string, unknown>} current the entries the tree still has
 * @returns {string[]}
 */
export function slackEntries(known, current) {
  const now = new Set(current instanceof Map ? current.keys() : current)
  return [...new Set(known)].filter((entry) => !now.has(entry)).sort()
}

/**
 * Entries whose recorded count is above what the tree still has, as `file: recorded N, now M`.
 *
 * This is the count-shaped half of the same rule, for baselines that hold a number per file rather
 * than a set of finding ids: a file that went from 3 to 1 is holding 2 of allowance nobody needs.
 *
 * @param {Record<string, number>} known
 * @param {Record<string, number>} current
 * @returns {string[]}
 */
export function slackCounts(known, current) {
  const out = []
  for (const [key, was] of Object.entries(known)) {
    const now = current[key] ?? 0
    if (now < was) out.push(`${key}: baseline ${was}, now ${now}`)
  }
  return out.sort()
}

/**
 * Print the slack a gate found and say what to do about it.
 *
 * Returns true when there was any, so the caller folds it into its own exit code rather than
 * duplicating the decision. Written to stderr: this is a failure, not a report.
 *
 * @param {object} options
 * @param {string} options.gate the name the gate's other lines use
 * @param {string[]} options.entries what the baseline still allows and the tree no longer does
 * @param {string} options.command the command that rewrites this baseline from the tree
 * @param {string} [options.unit] what one entry is, for the count line
 * @returns {boolean}
 */
export function reportSlack({ gate, entries, command, unit = 'baselined finding(s)' }) {
  if (entries.length === 0) return false
  console.error(`${gate}: ${entries.length} ${unit} no longer happen in this tree.`)
  console.error(
    'A baseline is a ceiling, not a cushion: this is allowance a real regression could spend without this check noticing.',
  )
  for (const entry of entries.slice(0, NAMED)) console.error(`  gone: ${entry}`)
  if (entries.length > NAMED) console.error(`  gone: and ${entries.length - NAMED} more`)
  console.error(`Clear it: \`${command}\` rewrites this baseline from the tree.`)
  console.error(
    'If this branch also has new findings, delete just these entries by hand instead: that command would record the new ones too.',
  )
  return true
}
