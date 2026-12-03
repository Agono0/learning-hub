/**
 * Discovery event log and diagnostics export (spec 26-local-sync-device-discovery, LSYN-039 and LSYN-040).
 *
 * The log is a ring buffer of what discovery and local sessions did, kept for support. It is built so
 * that a line cannot carry a name, an address or an identifier: an event has a fixed kind, an optional
 * stage, and an optional error code that must come from the known code list. Anything else is refused
 * rather than written. Lines are JSON objects, one per line, so support can read them without tooling.
 *
 * The export is a file the member shares by hand. `buildDiagnosticsExport` returns the exact text that
 * would be written and the preview is that same text, so what the member reads is what is shared.
 * Settings keys that look like secrets are left out, and the trusted-peer count is the only fact about
 * peers that travels: the peer list never does.
 */

/** LSYN-039 rule 2: the ring holds this many events, and the oldest drop first. */
export const DISCOVERY_LOG_CAPACITY = 500

export const DISCOVERY_EVENT_KINDS = [
  'probe_result',
  'resolve',
  'pair',
  'unpair',
  'session_start',
  'session_end',
  'error',
] as const
export type DiscoveryEventKind = (typeof DISCOVERY_EVENT_KINDS)[number]

export const DISCOVERY_STAGES = ['connect', 'authenticate', 'transfer', 'merge'] as const
export type DiscoveryStage = (typeof DISCOVERY_STAGES)[number]

/** Codes a log line may carry. A code outside this list is dropped before it is written. */
export const DISCOVERY_LOG_CODES = [
  'already_active',
  'abandoned',
  'bad_auth',
  'busy',
  'encryption',
  'host-refused',
  'http',
  'network',
  'pair_revoked',
  'peer_left',
  'permission_denied',
  'timeout',
  'transport_unavailable',
  'unauthorized',
  'unsupported_version',
  'version_mismatch',
] as const
export type DiscoveryLogCode = (typeof DISCOVERY_LOG_CODES)[number]

export interface DiscoveryEventInput {
  kind: DiscoveryEventKind
  /** Epoch milliseconds. */
  at: number
  outcome?: 'ok' | 'failed'
  stage?: DiscoveryStage
  code?: DiscoveryLogCode
}

export interface DiscoveryLogLine {
  at: string
  kind: DiscoveryEventKind
  outcome?: 'ok' | 'failed'
  stage?: DiscoveryStage
  code?: DiscoveryLogCode
}

const KIND_SET: ReadonlySet<string> = new Set(DISCOVERY_EVENT_KINDS)
const STAGE_SET: ReadonlySet<string> = new Set(DISCOVERY_STAGES)
const CODE_SET: ReadonlySet<string> = new Set(DISCOVERY_LOG_CODES)

/**
 * Turns an input into a log line, or returns null when it cannot be written safely. Unknown kinds,
 * stages and codes are refused, not cut down, so a stray value never reaches the file.
 */
export function toDiscoveryLogLine(input: DiscoveryEventInput): DiscoveryLogLine | null {
  if (!KIND_SET.has(input.kind)) return null
  if (typeof input.at !== 'number' || !Number.isFinite(input.at) || input.at < 0) return null
  const line: DiscoveryLogLine = {
    at: new Date(Math.floor(input.at)).toISOString(),
    kind: input.kind,
  }
  if (input.outcome !== undefined) {
    if (input.outcome !== 'ok' && input.outcome !== 'failed') return null
    line.outcome = input.outcome
  }
  if (input.stage !== undefined) {
    if (!STAGE_SET.has(input.stage)) return null
    line.stage = input.stage
  }
  if (input.code !== undefined) {
    if (!CODE_SET.has(input.code)) return null
    line.code = input.code
  }
  return line
}

/** Ring buffer of discovery and session events. Oldest entries drop first once full. */
export class DiscoveryEventLog {
  private readonly lines: DiscoveryLogLine[] = []
  private droppedCount = 0

  constructor(private readonly capacity: number = DISCOVERY_LOG_CAPACITY) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('DiscoveryEventLog capacity must be a positive integer')
    }
  }

  /** Records one event. Returns false when the event was refused and nothing was written. */
  record(input: DiscoveryEventInput): boolean {
    const line = toDiscoveryLogLine(input)
    if (!line) return false
    this.lines.push(line)
    while (this.lines.length > this.capacity) {
      this.lines.shift()
      this.droppedCount += 1
    }
    return true
  }

  get size(): number {
    return this.lines.length
  }

  /** How many events have been pushed out of the ring since it was created. */
  get dropped(): number {
    return this.droppedCount
  }

  snapshot(): DiscoveryLogLine[] {
    return this.lines.map((line) => ({ ...line }))
  }

  /** One JSON object per line, in order, with a trailing newline when there is any line. */
  toJsonLines(): string {
    if (this.lines.length === 0) return ''
    return `${this.lines.map((line) => JSON.stringify(line)).join('\n')}\n`
  }
}

export interface DiagnosticsSettingEntry {
  key: string
  value: string | number | boolean | null
}

export interface DiagnosticsExportInput {
  /** The app version, for the file name and the header. Only letters, digits, dots and dashes survive. */
  appVersion: string
  /** Epoch milliseconds of the export, used for the file date. */
  generatedAt: number
  log: DiscoveryEventLog
  settings: readonly DiagnosticsSettingEntry[]
  trustedPeerCount: number
}

export interface DiagnosticsExport {
  fileName: string
  mimeType: 'application/x-ndjson'
  /** The exact text that is written. The preview shows this same text. */
  text: string
  /** UTF-8 bytes of `text`. */
  bytes: Uint8Array
  /** The settings keys that were left out because they look like secrets. */
  excludedSettingKeys: string[]
  lineCount: number
}

const SECRET_KEY = /key|secret|token|password|passphrase|credential|cookie|salt|iv$/i
const SAFE_SETTING_KEY = /^[a-z][a-z0-9._-]{0,79}$/
const SAFE_SETTING_VALUE = /^[a-z0-9._-]{0,40}$/

function safeAppVersion(raw: string): string {
  const cleaned = String(raw)
    .replace(/[^A-Za-z0-9.-]/g, '')
    .slice(0, 32)
  return cleaned.length > 0 ? cleaned : '0'
}

function fileDate(at: number): string {
  return new Date(Math.floor(at)).toISOString().slice(0, 10)
}

export function buildDiagnosticsExport(input: DiagnosticsExportInput): DiagnosticsExport {
  const excluded: string[] = []
  const settings: Record<string, string | number | boolean | null> = {}
  for (const entry of input.settings) {
    if (!SAFE_SETTING_KEY.test(entry.key) || SECRET_KEY.test(entry.key)) {
      excluded.push(entry.key)
      continue
    }
    const value = entry.value
    if (typeof value === 'string') {
      if (!SAFE_SETTING_VALUE.test(value)) {
        excluded.push(entry.key)
        continue
      }
      settings[entry.key] = value
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) settings[entry.key] = value
      else excluded.push(entry.key)
    } else if (typeof value === 'boolean' || value === null) {
      settings[entry.key] = value
    } else {
      excluded.push(entry.key)
    }
  }

  const version = safeAppVersion(input.appVersion)
  const header = {
    type: 'header',
    app_version: version,
    settings,
    trusted_peer_count: Math.max(0, Math.floor(input.trustedPeerCount) || 0),
  }
  const eventLines = input.log.snapshot().map((line) => JSON.stringify({ type: 'event', ...line }))
  const text = [JSON.stringify(header), ...eventLines].join('\n') + '\n'

  return {
    fileName: `learning-hub-local-sync-${version}-${fileDate(input.generatedAt)}.jsonl`,
    mimeType: 'application/x-ndjson',
    text,
    bytes: new TextEncoder().encode(text),
    excludedSettingKeys: excluded.sort(),
    lineCount: 1 + eventLines.length,
  }
}
