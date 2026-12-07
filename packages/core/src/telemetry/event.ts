/**
 * Turning an error into a GlitchTip (Sentry-protocol) event.
 *
 * GlitchTip groups and displays an issue from `exception.values[0].stacktrace.frames`, so a report
 * without frames is a report nobody can use: it arrives, it groups by message, and the first thing
 * anyone asks is "where". This module is the frame parser, and it is the only place in the tree
 * that reads a stack string.
 *
 * Pure, no I/O. Text is redacted here, before it is put into an event, and the event has no field
 * for a request, a body, a cookie or a header: the shape is the policy (spec 27.17, rule 2 and 3).
 */
import { redactCrashText } from '../logging/scrub'
import { stripCrashSecrets } from '../platform-telemetry'

export interface StackFrame {
  filename: string
  lineno: number
  colno: number
  function: string
  in_app: boolean
}

export interface Breadcrumb {
  timestamp: number
  category: string
  message: string
}

export interface ErrorEventInput {
  error: unknown
  /** `javascript` in a browser, `node` on a server. GlitchTip reads this, not the device. */
  platform: 'javascript' | 'node'
  release: string
  environment: string
  /** Route pattern with ids replaced, never the raw URL. */
  transaction?: string
  tags?: Record<string, string>
  breadcrumbs?: readonly Breadcrumb[]
  occurredAt?: number
  /** Known item ids and titles, so a stack cannot echo one back. */
  known?: { itemIds?: readonly string[]; titles?: readonly string[] }
}

export interface SentryException {
  type: string
  value: string
  stacktrace?: { frames: StackFrame[] }
}

export interface SentryEvent {
  event_id: string
  timestamp: number
  platform: 'javascript' | 'node'
  level: 'error' | 'fatal'
  release: string
  environment: string
  transaction?: string
  tags: Record<string, string>
  exception: { values: SentryException[] }
  breadcrumbs?: Breadcrumb[]
  sdk: { name: string; version: string }
}

/** 32 hex characters, the only shape GlitchTip accepts for an event id. */
export function newEventId(random: () => number = Math.random): string {
  let id = ''
  while (id.length < 32) id += Math.floor(random() * 16).toString(16)
  return id.slice(0, 32)
}

const V8_FRAME = /^\s*at\s+(?:(.*?)\s+\()?(.+?):(\d+):(\d+)\)?\s*$/
const GECKO_FRAME = /^\s*(?:(.*?)@)?(.+?):(\d+):(\d+)\s*$/
/** Frames from these are library or runtime code, so GlitchTip should not group on them. */
const NOT_APP = /node_modules|webpack-internal|^node:|^internal\/|^<anonymous>$|^native$/

function cleanFilename(raw: string): string {
  // A bundler can append `?v=hash`; the query is not part of the file.
  const withoutQuery = raw.split('?')[0] ?? raw
  return stripCrashSecrets(withoutQuery).slice(0, 400)
}

/**
 * Parse a stack string into frames, newest call last (the order GlitchTip expects).
 *
 * Handles the V8 form (`at fn (file:1:2)`, Node and Chrome), the Gecko form (`fn@file:1:2`,
 * Firefox and Safari), `at async fn (...)`, `at new Klass (...)`, and a bare `at file:1:2`.
 * A line it cannot read is skipped rather than guessed at: a wrong frame groups an issue wrongly,
 * and a missing one is only a missing line.
 */
export function parseStack(stack: string): StackFrame[] {
  const frames: StackFrame[] = []
  for (const line of stack.split('\n')) {
    if (!line.trim()) continue
    const v8 = V8_FRAME.exec(line)
    const gecko = v8 ? null : GECKO_FRAME.exec(line)
    const match = v8 ?? gecko
    if (!match) continue
    const fnRaw = (match[1] ?? '').trim()
    const fileRaw = (match[2] ?? '').trim()
    const lineno = Number(match[3])
    const colno = Number(match[4])
    if (!fileRaw || !Number.isFinite(lineno)) continue
    const filename = cleanFilename(fileRaw)
    const fn = fnRaw.replace(/^async\s+/, '').replace(/^new\s+/, '') || '<anonymous>'
    frames.push({
      filename,
      lineno,
      colno: Number.isFinite(colno) ? colno : 0,
      function: stripCrashSecrets(fn).slice(0, 200),
      in_app: !NOT_APP.test(filename),
    })
  }
  // V8 prints newest first; Sentry wants the oldest first so the crash frame is last.
  return frames.reverse()
}

function describe(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error) {
    return { name: error.name || 'Error', message: error.message || '', stack: error.stack }
  }
  if (typeof error === 'string') return { name: 'Error', message: error }
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>
    return {
      name: typeof record.name === 'string' && record.name ? record.name : 'UnhandledObject',
      message: typeof record.message === 'string' ? record.message : '',
      stack: typeof record.stack === 'string' ? record.stack : undefined,
    }
  }
  return { name: 'UnknownError', message: String(error) }
}

/**
 * Build the event for one error. Returns null only when there is nothing to say (an error with no
 * name and no message), because a report that says nothing is noise.
 */
export function buildErrorEvent(input: ErrorEventInput): SentryEvent | null {
  const raw = describe(input.error)
  const name = stripCrashSecrets(raw.name).slice(0, 120) || 'Error'
  const message = redactCrashText(stripCrashSecrets(raw.message), input.known).slice(0, 2000)
  if (!name && !message) return null
  const frames = raw.stack ? parseStack(raw.stack) : []
  const exception: SentryException = {
    type: name,
    value: message,
  }
  if (frames.length > 0) {
    exception.stacktrace = { frames: frames.slice(-200) }
  }
  const tags: Record<string, string> = {}
  for (const [key, value] of Object.entries(input.tags ?? {})) {
    if (!value) continue
    tags[key.slice(0, 64)] = stripCrashSecrets(String(value)).slice(0, 200)
  }
  const event: SentryEvent = {
    event_id: newEventId(),
    timestamp: Math.floor((input.occurredAt ?? Date.now()) / 1000),
    platform: input.platform,
    level: 'error',
    release: input.release,
    environment: input.environment,
    tags,
    exception: { values: [exception] },
    sdk: { name: 'learning-hub-telemetry', version: '1' },
  }
  if (input.transaction) event.transaction = input.transaction.slice(0, 200)
  const crumbs = (input.breadcrumbs ?? [])
    .slice(-20)
    .map((crumb) => ({
      timestamp: Math.floor(crumb.timestamp / 1000),
      category: stripCrashSecrets(crumb.category).slice(0, 64),
      message: redactCrashText(stripCrashSecrets(crumb.message), input.known).slice(0, 300),
    }))
  if (crumbs.length > 0) event.breadcrumbs = crumbs
  return event
}

/**
 * The crash payload the seam posts to its own endpoint, as a Sentry event.
 *
 * The seam builds a small payload (name, message, stack, component, platform, breadcrumbs); this
 * turns that same payload into the event GlitchTip receives, so one sanitising path feeds both
 * destinations and neither can drift from the other.
 */
export function eventFromCrashPayload(
  payload: {
    errorName: string
    errorMessage: string
    stack?: string
    component?: string
    platform: string
    appVersion: string
    breadcrumbs?: readonly Record<string, unknown>[]
    timestamp: number
  },
  config: { release: string; environment: string },
): SentryEvent {
  const frames = payload.stack ? parseStack(payload.stack) : []
  const exception: SentryException = {
    type: stripCrashSecrets(payload.errorName).slice(0, 120) || 'Error',
    value: stripCrashSecrets(payload.errorMessage).slice(0, 2000),
  }
  if (frames.length > 0) exception.stacktrace = { frames: frames.slice(-200) }
  const tags: Record<string, string> = {}
  if (payload.component) tags.component = stripCrashSecrets(payload.component).slice(0, 120)
  if (payload.platform) tags.platform = payload.platform.slice(0, 40)
  const event: SentryEvent = {
    event_id: newEventId(),
    timestamp: Math.floor(payload.timestamp / 1000),
    platform: 'javascript',
    level: 'error',
    release: config.release || payload.appVersion || 'unknown',
    environment: config.environment,
    tags,
    exception: { values: [exception] },
    sdk: { name: 'learning-hub-telemetry', version: '1' },
  }
  const crumbs = (payload.breadcrumbs ?? [])
    .slice(-20)
    .map((crumb) => ({
      timestamp: Math.floor(Number(crumb.timestamp ?? payload.timestamp) / 1000) || 0,
      category: 'app',
      message: redactCrashText(stripCrashSecrets(JSON.stringify(crumb))).slice(0, 300),
    }))
  if (crumbs.length > 0) event.breadcrumbs = crumbs
  return event
}
