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
 * Baseline entries the tree no longer reaches, with both numbers. Two shapes, and the second one
 * used to pass in silence:
 *
 *   now === 0   the violation is fixed, or the file it named is gone;
 *   now < was   a partway fix. Three sites in one file carried the same message, two were fixed, and
 *               the baseline still records 3 while the tree has 1. `regressions` only fails on an
 *               increase, so nothing surfaced it and the entry stayed wrong for good.
 *
 * Both are reported because the recorded count is a claim about this tree, and a count the tree no
 * longer reaches is a claim that is no longer true. The remedy is the same for both: run `--update`
 * so the number goes down, which is the only way the baseline shrinks.
 */
export function staleEntries(current, baseline, allowlist = {}) {
  return Object.keys(baseline)
    .filter((key) => !(key in allowlist))
    .map((key) => ({ key, was: baseline[key], now: current[key] ?? 0 }))
    .filter((entry) => entry.now < entry.was)
    .sort((a, b) => a.key.localeCompare(b.key))
}

/** Human-readable form of an identity, for the failure output. */
export function describe(key) {
  const [path, rule, message] = key.split('|')
  return { path, rule: rule.replace('lint/correctness/', ''), message }
}

/** The path an identity names. A finding's file, the only part of the key scoping may reason about. */
export function pathOf(key) {
  return key.split('|')[0]
}

/**
 * The baseline entries a run that read `paths` can speak for, or the whole baseline when it read the
 * whole tree.
 *
 * A scoped run knows nothing about a file it did not read, so an entry for one of those is neither a
 * regression nor stale: it is the base's claim and the base still makes it. Dropping those entries
 * is what keeps `staleEntries` from reading "not in this report" as "not in the tree" - the one way
 * scoping could fail a landing on a file it never opened.
 */
export function entriesForPaths(baseline, paths) {
  if (!paths) return baseline
  const read = paths instanceof Set ? paths : new Set(paths)
  return Object.fromEntries(Object.entries(baseline).filter(([key]) => read.has(pathOf(key))))
}

/**
 * Above this many changed files the run is the whole tree.
 *
 * A cap, not a measurement: the fallbacks below already cover every way a landing can change what
 * the whole tree reports, and this is the one left over - a landing so wide that reading its own
 * files is no longer obviously cheaper than reading everything. A landing that touches more than
 * 250 linted files is not the shape this gate is on the path for.
 */
export const SCOPED_FILE_LIMIT = 250

/**
 * Files whose content decides what the whole tree reports, not only their own findings.
 *
 * biome.json is the rule set and the include list. package.json and the lockfiles decide which
 * Biome binary runs. A landing that edits one of these can change the verdict on a file it never
 * opened, which is exactly the case a scoped run cannot see.
 */
export const WHOLE_TREE_PATHS = new Set([
  'biome.json',
  'package.json',
  'bun.lock',
  'package-lock.json',
  'pnpm-lock.yaml',
])

/**
 * Whether this landing's own files are enough to read the hooks ratchet on, and why.
 *
 * The two rules are per-file: `useHookAtTopLevel` and `useExhaustiveDependencies` read one file at a
 * time and never another, so the findings in an untouched file are the same findings it had at the
 * base. A run over the landing's own files therefore sees every finding that can differ from the
 * base - with four exceptions, and each one falls back to the whole tree rather than being argued
 * away:
 *
 *   - the gate's own scripts, the baseline, the allowlist or the rule set changed: the whole tree's
 *     answer is what changed, not one file's;
 *   - a file was deleted: a baseline entry can only go stale by disappearing;
 *   - a baseline entry names a file the tree no longer has, which is the same thing seen from the
 *     other side;
 *   - the landing is so wide the cap applies.
 *
 * Returning `scoped: false` is always safe and is the default. Nothing here proves scoping exact;
 * it only names the cases where it cannot be, so the caller can be generous about them.
 */
export function scopeDecision({
  changed = [],
  deleted = [],
  baseline = {},
  exists = () => true,
} = {}) {
  const underScripts = [...changed, ...deleted].find(
    (file) => file === 'scripts' || file.startsWith('scripts/'),
  )
  if (underScripts) {
    return {
      scoped: false,
      reason: `${underScripts} is one of the gate's own scripts, a baseline or the rule set, so the whole tree is read`,
    }
  }
  const config = changed.find((file) => WHOLE_TREE_PATHS.has(file))
  if (config) {
    return {
      scoped: false,
      reason: `${config} decides what the whole tree reports, so the whole tree is read`,
    }
  }
  if (deleted.length) {
    const named = deleted.slice(0, 3).join(', ')
    return {
      scoped: false,
      reason: `this landing deletes ${named}${deleted.length > 3 ? ` and ${deleted.length - 3} more` : ''}, and a baseline entry can only go stale by disappearing`,
    }
  }
  const missing = Object.keys(baseline)
    .map(pathOf)
    .find((path) => !exists(path))
  if (missing) {
    return {
      scoped: false,
      reason: `the baseline names ${missing}, which is not in the tree, so the whole tree is read`,
    }
  }
  if (changed.length > SCOPED_FILE_LIMIT) {
    return {
      scoped: false,
      reason: `this landing changes ${changed.length} file(s), over the ${SCOPED_FILE_LIMIT}-file cap for a scoped run`,
    }
  }
  return {
    scoped: true,
    reason: `scoped to the ${changed.length} file(s) this landing changes`,
  }
}
