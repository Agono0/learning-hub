/**
 * The payload guard for local sync (spec 26-local-sync LSYN-011 rules 1 to 5, LSYN-012 rule 3).
 *
 * The backup path already keeps device-local tables home and overwrites AI endpoint settings on
 * restore, but a LAN payload is a different door: it is built by us, sent to a peer and read by
 * their build. This guard is the check on that door. It refuses a payload that carries a
 * device-local table, an AI endpoint column, a push subscription or a key-shaped field, and it
 * names what it found without quoting any value (rule 4: keys never appear in a payload or a log).
 *
 * The guard is defense in depth behind the exporter, not a replacement: `sanitizePayload` strips
 * the same things, so a caller that starts from a wider snapshot still sends a clean one.
 */

/** Tables a sync payload must never carry (LSYN-011 rule 1). */
export const FORBIDDEN_PAYLOAD_TABLES: ReadonlySet<string> = new Set([
  'sync_configs',
  'focus_bridge',
  'online_identity',
  'push_subscriptions',
  'vault_key_records',
  'vault_security_settings',
  'vault_shred_log',
  'trusted_peers',
  'paired_devices',
  'discovered_peers',
  'peer_identity',
  'local_sync_log',
  'install_secrets',
  'api_keys',
])

/** Columns that decide where a device's API key goes; device-local, never synced (rule 2). */
export const FORBIDDEN_PAYLOAD_COLUMNS: ReadonlySet<string> = new Set([
  'ai_provider',
  'ai_model',
  'ai_base_url',
  'ai_api_key',
  'ai_headers',
])

/** Field-name shapes that look like key material (rule 4). */
const KEY_LIKE_FIELD = /(^|_)(priv|private|secret|session|pairing|psk|token)(_|$)/i

export interface PayloadViolation {
  tables: string[]
  columns: string[]
  fields: string[]
}

export type PayloadVerdict =
  { ok: true } | { ok: false; violations: PayloadViolation; message: string }

interface PayloadShape {
  tables?: Record<string, unknown>
}

function rowsOf(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.filter((row) => row && typeof row === 'object') as Record<string, unknown>[]
}

function violationMessage(violations: PayloadViolation): string {
  const parts: string[] = []
  if (violations.tables.length > 0) parts.push(`tables: ${violations.tables.join(', ')}`)
  if (violations.columns.length > 0) parts.push(`columns: ${violations.columns.join(', ')}`)
  if (violations.fields.length > 0) parts.push(`fields: ${violations.fields.join(', ')}`)
  return `local-sync: payload refused (${parts.join('; ')})`
}

/**
 * Checks a payload before it is sent or applied (rules 1, 2 and 4). Names what is wrong, never a
 * value, so the refusal can be logged.
 */
export function checkSyncPayload(payload: unknown): PayloadVerdict {
  const shape = (payload ?? {}) as PayloadShape
  const tables = shape.tables && typeof shape.tables === 'object' ? shape.tables : {}
  const found: PayloadViolation = { tables: [], columns: [], fields: [] }
  for (const [table, rows] of Object.entries(tables)) {
    const tableRows = rowsOf(rows)
    // An empty entry is the placeholder `backupAll` writes for a device-local table: it moves
    // nothing, so it is not a violation. Only a table that actually carries rows is.
    if (FORBIDDEN_PAYLOAD_TABLES.has(table) && tableRows.length > 0) found.tables.push(table)
    for (const row of tableRows) {
      for (const key of Object.keys(row)) {
        if (FORBIDDEN_PAYLOAD_COLUMNS.has(key) && !found.columns.includes(key)) {
          found.columns.push(key)
        }
        if (KEY_LIKE_FIELD.test(key) && !found.fields.includes(key)) found.fields.push(key)
      }
    }
  }
  found.tables.sort()
  found.columns.sort()
  found.fields.sort()
  if (found.tables.length === 0 && found.columns.length === 0 && found.fields.length === 0) {
    return { ok: true }
  }
  return { ok: false, violations: found, message: violationMessage(found) }
}

export interface SanitizeResult {
  payload: PayloadShape
  removed: { tables: string[]; columns: string[] }
}

/**
 * Strips the forbidden tables and columns from a snapshot (defense in depth). A device-local table
 * becomes an empty array, the way `backupAll` writes it, so the table's shape survives without its
 * rows.
 */
export function sanitizePayload(payload: PayloadShape): SanitizeResult {
  const tables = payload.tables ?? {}
  const removed = { tables: [] as string[], columns: [] as string[] }
  const cleaned: Record<string, unknown> = {}
  for (const [table, rows] of Object.entries(tables)) {
    if (FORBIDDEN_PAYLOAD_TABLES.has(table)) {
      removed.tables.push(table)
      cleaned[table] = []
      continue
    }
    cleaned[table] = rowsOf(rows).map((row) => {
      const copy: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(row)) {
        if (FORBIDDEN_PAYLOAD_COLUMNS.has(key)) {
          if (!removed.columns.includes(key)) removed.columns.push(key)
          continue
        }
        copy[key] = value
      }
      return copy
    })
  }
  removed.tables.sort()
  removed.columns.sort()
  return { payload: { ...payload, tables: cleaned }, removed }
}

/** Per-session byte budget (LSYN-012 rule 3, proposal): 2 GB. */
export const SESSION_BYTE_BUDGET = 2 * 1024 * 1024 * 1024

export interface SessionBudgetVerdict {
  paused: boolean
  remainingBytes: number
  reason: 'within_budget' | 'budget_reached'
}

/** Whether a session has hit its byte budget and must pause with a resume affordance (rule 3). */
export function sessionBudget(input: {
  bytesIn: number
  bytesOut: number
  budgetBytes?: number
}): SessionBudgetVerdict {
  const budget = input.budgetBytes ?? SESSION_BYTE_BUDGET
  const used = Math.max(0, input.bytesIn) + Math.max(0, input.bytesOut)
  const remaining = budget - used
  return remaining <= 0
    ? { paused: true, remainingBytes: 0, reason: 'budget_reached' }
    : { paused: false, remainingBytes: remaining, reason: 'within_budget' }
}
