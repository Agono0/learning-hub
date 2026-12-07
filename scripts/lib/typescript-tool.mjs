/**
 * `typescript`, loaded with a sentence instead of a stack trace.
 *
 * Every gate that parses TypeScript with the compiler API imported it at the top of the module, and
 * that import fails while node links the module graph - before any line of the gate runs. In a
 * checkout where `bun install` has not run, the gate printed `ERR_MODULE_NOT_FOUND` and a node
 * stack trace, nothing on stdout, exit 1: the message named a module path rather than a missing
 * dependency, so the checkout looked broken in a way no finding explains. Three PR bodies in one
 * day recorded "check-surface-lanes unrun" for exactly that.
 *
 * So the import is dynamic and this is the one place that explains it. The exit code is 2, which
 * `scripts/run-checks.mjs` reads as COULD-NOT-RUN - "its own contract says it could not run, so
 * nothing was checked" - rather than 1, which reads as a finding.
 */
export async function loadTypeScript() {
  let loaded
  try {
    loaded = await import('typescript')
  } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error
    console.error(
      'typescript is not installed in this checkout, so this check cannot run. Run `bun install` and try again.',
    )
    process.exit(2)
  }
  const ts = loaded?.default ?? loaded
  // A module can resolve and still not be the compiler: a stub, a broken install, or a package
  // that moved its entry point. Without this the first gate to read `ts.ScriptTarget` throws, and
  // run-checks reads that stack trace as a finding about the branch instead of "nothing was
  // checked" (#5820). The check is the smallest thing every compiler API has and a stub does not.
  if (typeof ts?.ScriptTarget !== 'object' && typeof ts?.ScriptTarget !== 'number') {
    console.error(
      'typescript resolved but does not expose the compiler API, so this check cannot run. Run `bun install` and try again.',
    )
    process.exit(2)
  }
  return ts
}
