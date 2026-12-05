/**
 * Rules for the React hooks ratchet, kept free of the Biome run so a `node --test` run can import
 * them without spawning a binary. scripts/check-hooks.mjs applies them to a Biome report; that file
 * says what the gate is for and what it cannot see.
 *
 * A finding's identity is `path|rule|message`. The line and column are deliberately left out: they
 * move whenever anything above them is edited, and a gate that calls a moved line a new violation
 * would fail on every unrelated change and be turned off within a week. The message carries the
 * part that makes two findings in one file different: which hook, which dependency.
 */

/** The two rules, by their Biome category. Anything else Biome reports is not this gate's business. */
export const HOOK_RULES = new Set([
  'lint/correctness/useExhaustiveDependencies',
  'lint/correctness/useHookAtTopLevel',
])

/**
 * Count findings by identity. A count, not a set: the same file can miss the same dependency in two
 * different hooks, and a second one appearing is a new violation the set would have swallowed.
 */
export function findingsFrom(diagnostics) {
  const counts = {}
  for (const d of diagnostics) {
    if (!HOOK_RULES.has(d.category)) continue
    const key = `${d.location.path}|${d.category}|${d.message}`
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

/**
 * Findings that are not already accounted for: more than the baseline records for that identity, and
 * not allowlisted. A finding at its baselined count passes; one more of the same fails.
 */
export function regressions(current, baseline, allowlist = {}) {
  const out = []
  for (const [key, now] of Object.entries(current)) {
    if (key in allowlist) continue
    const was = baseline[key] ?? 0
    if (now > was) out.push({ key, was, now })
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}

/**
 * Baseline entries with nothing left to match. Either the violation was fixed (good: run `--update`
 * so the number goes down for good) or the file it named is gone (the entry is a blind spot). Both
 * need a human, so neither passes quietly.
 */
export function staleEntries(current, baseline, allowlist = {}) {
  return Object.keys(baseline)
    .filter((key) => !(key in current) && !(key in allowlist))
    .sort()
}

/** Human-readable form of an identity, for the failure output. */
export function describe(key) {
  const [path, rule, message] = key.split('|')
  return { path, rule: rule.replace('lint/correctness/', ''), message }
}
