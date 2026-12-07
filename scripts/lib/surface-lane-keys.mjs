/** Key shape and literal t() calls shared by the surface gate and manifest generator. */
export const SURFACE_KEY = /^[a-z][A-Za-z0-9_-]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/

/** Fresh patterns per scan: callers never share mutable RegExp.lastIndex state. */
export function calledSurfaceKeys(text) {
  const calls = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
  return calls.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => match[1]))
}

/**
 * Historical literal-only exclusions cannot veto a lane with a current call site.
 * A called key counts only when it has the gate's key shape (`SURFACE_KEY`), the same filter the gate
 * and the manifest test apply. The first segment allows a hyphen or an underscore, because lanes and
 * key namespaces are written that way: `bil-integrity.seller.error` names lane `bil-integrity`, and
 * while this filter refused the hyphen it named no lane at all, so a surface could paint a lane's keys
 * and never be asked to carry it. A lane the manifest already names (`named`) is kept, as the
 * manifest test keeps it.
 */
export function deriveSurfaceLanes(
  mentioned,
  called,
  lanesOfKey,
  eager,
  literalOnly = [],
  named = [],
) {
  const calledKeys = [...called].filter((key) => SURFACE_KEY.test(key))
  const calledLanes = new Set(calledKeys.flatMap((key) => lanesOfKey.get(key) ?? []))
  return [...new Set([...mentioned, ...calledKeys].flatMap((key) => lanesOfKey.get(key) ?? []))]
    .filter(
      (lane) =>
        !eager.includes(lane) &&
        (named.includes(lane) || calledLanes.has(lane) || !literalOnly.includes(lane)),
    )
    .sort()
}
