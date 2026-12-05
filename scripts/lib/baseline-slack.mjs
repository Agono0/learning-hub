/**
 * Slack in a ratchet baseline: rows that promise more debt than the tree still has.
 *
 * A row above the real count lets that much new debt in unnoticed, so both the touch-target gate
 * and the motion-adoption gate fail on it. Pure, so a test can prove they do.
 */

/** Baseline files (a list) with no finding left. */
export function staleFiles(baselineFiles, foundPaths) {
  const found = new Set(foundPaths)
  return baselineFiles.filter((path) => !found.has(path))
}

/** Baseline rows (file -> count) above the real count. */
export function staleCounts(counts, baseline) {
  return Object.entries(baseline)
    .filter(([file, was]) => (counts[file] ?? 0) < was)
    .map(([file, was]) => ({ file, now: counts[file] ?? 0, was }))
}
