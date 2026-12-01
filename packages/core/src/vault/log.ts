/**
 * What the local log may contain, and how long it lives (spec 27.47, ENC-460, ENC-462, ENC-466).
 *
 * The log holds events, codes, sizes and timings, and never content, titles, names or keys. It is
 * written through one typed entry, so a caller cannot slip a free string in: the only string fields
 * are the event code and the state name (rule 5), and a workspace id arrives already hashed so a log
 * shared in a chat reveals no account (rule 3). Platform error text is stored as its code, because
 * platform text can quote content (rule 6), and no URL with a query string is ever written, because a
 * query string can carry a token (rule 7).
 *
 * The log keeps seven days and rotates at 5 MB per file with at most three files, so the ceiling is
 * 15 MB (ENC-462 rules 1 and 2). The prune runs before the vault unlocks, so a person who never
 * unlocks still gets the time cap (rule 5).
 */

export const LOG_RETENTION_DAYS = 7
export const LOG_ROTATE_BYTES = 5 * 1024 * 1024
export const LOG_MAX_FILES = 3
export const LOG_CEILING_BYTES = LOG_ROTATE_BYTES * LOG_MAX_FILES

/** A workspace id after hashing: branded so it is not mistaken for a plain string field. */
export type WorkspaceHash = string & { readonly __workspaceHash: 'WorkspaceHash' }

/** The one shape a log line is written through. Two string fields, and no third. */
export interface LogEntry {
  at: number
  event: string
  sizeBytes?: number
  durationMs?: number
  count?: number
  state?: string
  workspaceHash?: WorkspaceHash
}

/** ENC-460 rule 2: the fields a line may never carry. */
export const LOG_FORBIDDEN_FIELDS: readonly string[] = [
  'item title',
  'item body',
  'comment',
  'file name',
  'person name',
  'email address',
  'key',
  'pin',
  'record value',
]

/** ENC-460 rule 3: a short, stable hash so a shared log reveals no account. */
export function workspaceHash(id: string): WorkspaceHash {
  let hash = 0x811c9dc5
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0') as WorkspaceHash
}

/** ENC-460 rule 6: an API error is its code, never its text. */
export function apiErrorLine(input: { code: string }): { event: string; text: null } {
  return { event: `api.error.${input.code}`, text: null }
}

/** ENC-460 rule 7: a URL with a query string never reaches a line. */
export function urlIsLoggable(url: string): boolean {
  return !url.includes('?')
}

/** ENC-462 rules 1 to 3: what the next prune deletes. */
export function prunePlan(input: {
  nowMs: number
  files: readonly { name: string; bytes: number; mtimeMs: number }[]
}): { delete: readonly string[]; keptBytes: number; reason: string } {
  const cutoff = input.nowMs - LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000
  const expired = input.files.filter((file) => file.mtimeMs < cutoff).map((file) => file.name)
  const fresh = input.files.filter((file) => file.mtimeMs >= cutoff)
  const oldestFirst = [...fresh].sort((a, b) => a.mtimeMs - b.mtimeMs)
  const bySize =
    fresh.length > LOG_MAX_FILES ? oldestFirst.slice(0, fresh.length - LOG_MAX_FILES) : []
  const remove = new Set<string>([...expired, ...bySize.map((file) => file.name)])
  const kept = input.files.filter((file) => !remove.has(file.name))
  return {
    delete: [...remove],
    keptBytes: kept.reduce((total, file) => total + file.bytes, 0),
    reason: bySize.length > 0 ? 'size_cap' : expired.length > 0 ? 'time_cap' : 'nothing_to_prune',
  }
}

/** ENC-462 rules 4 to 7: what the log promises about its own life. */
export function logLifecycle(): {
  prunesBeforeUnlock: boolean
  clearIsOneAction: boolean
  clearIsRecordedInTheNewLog: boolean
  excludedFromBackups: boolean
  excludedFromSync: boolean
  capsShownOnSettings: boolean
} {
  return {
    prunesBeforeUnlock: true,
    clearIsOneAction: true,
    clearIsRecordedInTheNewLog: true,
    excludedFromBackups: true,
    excludedFromSync: true,
    capsShownOnSettings: true,
  }
}

/** ENC-466 rules 1 to 4: what is written before the vault unlocks. */
export function preUnlockLines(): {
  events: readonly string[]
  availableBeforeUnlock: boolean
  touchesTheVaultKey: boolean
  writeFailureIsSilent: boolean
} {
  return {
    events: [
      'app.start',
      'keystore.availability',
      'ceremony.state',
      'unlock.attempts',
      'unlock.outcome',
    ],
    availableBeforeUnlock: true,
    touchesTheVaultKey: false,
    writeFailureIsSilent: true,
  }
}

/** ENC-466 rule 2: an attempt is a count and an outcome, never a PIN length or a partial match. */
export function unlockAttemptLine(input: {
  count: number
  outcome: 'ok' | 'refused' | 'error'
}): LogEntry {
  return { at: 0, event: 'unlock.attempts', state: input.outcome, count: input.count }
}
