/** Key shape and literal t() calls shared by the surface gate and manifest generator. */
export const SURFACE_KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/

/** Fresh patterns per scan: callers never share mutable RegExp.lastIndex state. */
export function calledSurfaceKeys(text) {
  const calls = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
  return calls.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => match[1]))
}

/** Historical literal-only exclusions cannot veto a lane with a current call site. */
export function deriveSurfaceLanes(mentioned, called, lanesOfKey, eager, literalOnly = []) {
  const calledLanes = new Set(
    [...called].filter((key) => SURFACE_KEY.test(key)).flatMap((key) => lanesOfKey.get(key) ?? []),
  )
  return [...new Set([...mentioned, ...called].flatMap((key) => lanesOfKey.get(key) ?? []))]
    .filter(
      (lane) => !eager.includes(lane) && (calledLanes.has(lane) || !literalOnly.includes(lane)),
    )
    .sort()
}
