/**
 * Reading a generated JSON artifact from disk, without pulling `node:fs` into the static graph.
 *
 * Two diagnostics handlers answer from a file a check wrote: the spec-honesty measurement and the
 * capacity measurement. Both are registered in the hub table, so they are bundled for the native
 * webview as well as served by Node, and a static `node:*` import would break the native build
 * (docs/native.md: handlers stay runtime-neutral, Node-only work goes behind a dynamic import).
 *
 * The import is therefore lazy and guarded: where there is no Node process the answer is `null`, and
 * the caller says "not measured in this build" rather than failing the screen.
 */
export async function readJsonArtifact<T>(absolutePath: string): Promise<T | null> {
  if (typeof process === 'undefined' || process.versions?.node === undefined) return null
  try {
    const { readFileSync } = await import('node:fs')
    return JSON.parse(readFileSync(absolutePath, 'utf8')) as T
  } catch {
    return null
  }
}

/** Where a generated artifact lives, relative to the app's working directory. */
export function artifactPath(...segments: readonly string[]): string {
  const root = typeof process === 'undefined' ? '' : (process.cwd() ?? '')
  return [root, ...segments].join('/')
}
