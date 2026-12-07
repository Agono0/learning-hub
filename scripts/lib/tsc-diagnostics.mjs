/**
 * Reading the compiler's output for the one failure that is about the tree, not the code (#5928).
 *
 * A small-box gate hands a few changed files to `tsc` and reports what comes back. On a tree that
 * was never installed through the workspace, every `@learning-hub/*` import fails with TS2307, and
 * those failures land in the files that were asked about - so the run reads as "your change is
 * broken" while proving nothing about the types. Measured on the box the lanes use: 1027 errors, 645
 * of them TS2307 for `@learning-hub/*`, and every error in the changed files was one of those.
 *
 * The compiler cannot tell a missing install from a broken import. The specifier can: a relative
 * import that does not resolve is the author's, a workspace subpath that does not resolve is the
 * tree's.
 */

const WORKSPACE_SPECIFIER = /error TS2307: Cannot find module '(@learning-hub\/[^']+)'/

/** Every `@learning-hub/*` specifier the output reports as unresolved, in the order it appears. */
export function unresolvedWorkspaceImports(output) {
  const found = []
  for (const line of String(output ?? '').split('\n')) {
    const match = WORKSPACE_SPECIFIER.exec(line)
    if (match) found.push(match[1])
  }
  return found
}
