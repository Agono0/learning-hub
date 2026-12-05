/**
 * @file ipc.ts
 * @description Desktop IPC surface rules (spec 25, PLAT-261).
 *
 * Pure, no I/O. Native commands expose through capability files only, each with a justification
 * (rule 1). Every command validates its arguments as untrusted input; the webview is never
 * trusted (rule 2). File-system commands scope to the app data roots; no command takes an
 * arbitrary path (rule 3). Adding a command requires a review note naming its worst-case misuse
 * (rule 4).
 */

export interface CommandExposure {
  name: string
  justification: string | null
  reviewNote: string | null
}

/** Whether a command may ship: justification and worst-case review note are required (rules 1, 4). */
export function commandShippable(exposure: CommandExposure): boolean {
  return (
    typeof exposure.justification === 'string' &&
    exposure.justification.trim().length > 0 &&
    typeof exposure.reviewNote === 'string' &&
    exposure.reviewNote.trim().length > 0
  )
}

/**
 * Normalize a requested path and decide whether it stays inside one of the app data roots
 * (rule 3). Absolute paths, drive letters and parent traversal outside the roots reject; the
 * webview's input is untrusted (rule 2).
 */
export function ipcPathAllowed(requestedPath: string, appRoots: readonly string[]): boolean {
  if (typeof requestedPath !== 'string' || requestedPath.length === 0) return false
  if (requestedPath.includes('\0')) return false
  const normalized = requestedPath.replace(/\\/g, '/')
  const segments = normalized.split('/')
  const resolved: string[] = []
  for (const segment of segments) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') {
      if (resolved.length === 0) return false
      resolved.pop()
      continue
    }
    resolved.push(segment)
  }
  const resolvedPath = '/' + resolved.join('/')
  return appRoots.some((root) => {
    const r = root.replace(/\\/g, '/').replace(/\/+$/, '')
    return resolvedPath === r || resolvedPath.startsWith(`${r}/`)
  })
}

/** Every command argument validates before use (rule 2); this helper is the boundary shape. */
export type ArgValidation = { ok: true } | { ok: false; reason: 'malformed' }

export function validateStringArg(value: unknown, maxLength: number): ArgValidation {
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength) {
    return { ok: false, reason: 'malformed' }
  }
  if (value.includes('\0')) return { ok: false, reason: 'malformed' }
  return { ok: true }
}
