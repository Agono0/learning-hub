/** Device-local recent block kinds, recorded only after the user adds a block (DSG-8900). */
export const RECENT_BLOCK_KINDS_LIMIT = 5
export const RECENT_BLOCK_KINDS_KEY = 'lh:designer:recent-block-kinds:v1'

export function readRecentBlockKinds(raw: string | null, allowed: readonly string[]): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return []
    return [
      ...new Set(
        value.filter((kind): kind is string => typeof kind === 'string' && allowed.includes(kind)),
      ),
    ].slice(0, RECENT_BLOCK_KINDS_LIMIT)
  } catch {
    return []
  }
}

/** Call only after a user-requested insertion succeeds, never on load/import/restore. */
export function recordAddedBlockKind(
  previous: readonly string[],
  kind: string,
  allowed: readonly string[],
): string[] {
  if (!allowed.includes(kind)) return [...previous]
  return [kind, ...previous.filter((entry) => entry !== kind && allowed.includes(entry))].slice(
    0,
    RECENT_BLOCK_KINDS_LIMIT,
  )
}
