/**
 * Local diagnostics log (spec 22/01 REL-108): level, time, code, message key
 * and at most three scalar fields. Capped ring, never uploaded, never holds
 * user content or credentials. The sanitizer from telemetry runs on every
 * string field.
 */
import { SECRET_KEYS } from '@learning-hub/core/permissions/redact'
import { REDACTED } from '@learning-hub/core/permissions/index'
import { sanitizeString } from './telemetry'

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
export type LogLevel = (typeof LOG_LEVELS)[number]

export const LOG_CAP = 500
export const MAX_LOG_FIELDS = 3
const MAX_FIELD_STRING = 120
/** Field names that would carry user content; refused outright. */
const CONTENT_FIELDS = new Set([
  'text',
  'content',
  'body',
  'front',
  'back',
  'note',
  'message',
  'title',
])

export type LogScalar = string | number | boolean

export interface LogEntry {
  at: string
  level: LogLevel
  code: string
  messageKey: string
  fields: Record<string, LogScalar>
}

export interface LogOptions {
  /** Release builds default to `warn`; debug is switched on by the hidden diagnostics action. */
  level?: LogLevel
  now?: () => Date
  cap?: number
}

export class LogFieldError extends Error {}

function rank(level: LogLevel): number {
  return LOG_LEVELS.indexOf(level)
}

export function createLog(opts: LogOptions = {}) {
  let level: LogLevel = opts.level ?? 'warn'
  const now = opts.now ?? (() => new Date())
  const cap = opts.cap ?? LOG_CAP
  let entries: LogEntry[] = []

  function add(
    lvl: LogLevel,
    code: string,
    messageKey: string,
    fields: Record<string, unknown> = {},
  ): LogEntry | null {
    const keys = Object.keys(fields)
    if (keys.length > MAX_LOG_FIELDS) {
      throw new LogFieldError(`A log entry takes at most ${MAX_LOG_FIELDS} fields`)
    }
    const clean: Record<string, LogScalar> = {}
    for (const key of keys) {
      // A secret-shaped field name is dropped before its value is even looked at (PRM-078).
      const lower = key.toLowerCase()
      if (SECRET_KEYS.some((needle) => lower.includes(needle))) {
        clean[key] = REDACTED
        continue
      }
      if (CONTENT_FIELDS.has(key.toLowerCase())) {
        throw new LogFieldError(`Field "${key}" looks like content and is not allowed in the log`)
      }
      const v = fields[key]
      if (typeof v === 'string') clean[key] = sanitizeString(v).slice(0, MAX_FIELD_STRING)
      else if (typeof v === 'number' && Number.isFinite(v)) clean[key] = v
      else if (typeof v === 'boolean') clean[key] = v
      else throw new LogFieldError(`Field "${key}" must be a string, finite number or boolean`)
    }
    if (rank(lvl) < rank(level)) return null
    const entry: LogEntry = {
      at: now().toISOString(),
      level: lvl,
      code: sanitizeString(code).slice(0, 60),
      messageKey: sanitizeString(messageKey).slice(0, 80),
      fields: clean,
    }
    entries.push(entry)
    if (entries.length > cap) entries = entries.slice(entries.length - cap)
    return entry
  }

  return {
    debug: (code: string, key: string, f?: Record<string, unknown>) => add('debug', code, key, f),
    info: (code: string, key: string, f?: Record<string, unknown>) => add('info', code, key, f),
    warn: (code: string, key: string, f?: Record<string, unknown>) => add('warn', code, key, f),
    error: (code: string, key: string, f?: Record<string, unknown>) => add('error', code, key, f),
    /** A crash entry carries the error name only, never the stack (the stack goes to the crash report). */
    crash: (err: unknown) =>
      add('error', 'crash', 'log.crash', {
        name: err instanceof Error ? err.name : 'UnknownError',
      }),
    setLevel: (next: LogLevel) => {
      level = next
    },
    getLevel: () => level,
    /** Entries oldest first, as a copy, for the viewer and the diagnostics bundle. */
    entries: (): LogEntry[] => entries.map((e) => ({ ...e, fields: { ...e.fields } })),
    size: () => entries.length,
    clear: () => {
      entries = []
    },
  }
}

export type DiagnosticsLog = ReturnType<typeof createLog>

/** The app-wide log. */
export const appLog: DiagnosticsLog = createLog()
