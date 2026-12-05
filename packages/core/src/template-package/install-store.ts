/**
 * Installed copies kept on this device (VTB-450). Same loading rules as the drafts store: never
 * throws, never overwrites what it cannot read. Each copy holds the creator-owned release and the
 * learner-owned values apart (see InstalledTemplate), and a short update history.
 */
import { parseTemplateDocument } from '../template-doc'
import type { InstalledTemplate, MergeConflict } from './merge'
import { parseVersion } from './version'
import { checkLicence } from './licence'
import { RECIPIENT_LEVELS, type RecipientLevel } from './recipient'
import type { RecipientChoice } from './install-plan'

export const INSTALLS_VERSION = 1 as const
export const MAX_INSTALLS = 50
export const MAX_UPDATE_HISTORY = 20
const MAX_CHARS = 6_000_000

export interface UpdateRecord {
  from: string
  to: string
  at: number
  conflicts: MergeConflict[]
}

export interface StoredInstall {
  id: string
  installedAt: number
  install: InstalledTemplate
  updates: UpdateRecord[]
}

export interface InstallsLoad {
  installs: StoredInstall[]
  status: 'empty' | 'loaded' | 'corrupt' | 'unsupported-version' | 'too-large'
  dropped: number
  unreadable: boolean
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function serializeInstalls(installs: readonly StoredInstall[]): string {
  return JSON.stringify({ version: INSTALLS_VERSION, installs: installs.slice(0, MAX_INSTALLS) })
}

/** A stored recipient choice that still passes the level and licence rules; anything else is dropped. */
function readRecipient(v: unknown): RecipientChoice | undefined {
  if (!isRecord(v)) return undefined
  const level = v.level
  if (typeof level !== 'string' || !(RECIPIENT_LEVELS as readonly string[]).includes(level))
    return undefined
  if (v.licence === null || v.licence === undefined)
    return { level: level as RecipientLevel, licence: null }
  const licence = checkLicence(v.licence)
  return licence.ok ? { level: level as RecipientLevel, licence: licence.licence } : undefined
}

/** A stored content mapping keeps only string or null values; anything else is dropped. */
function readMapping(v: unknown): Record<string, string | null> | undefined {
  if (!isRecord(v)) return undefined
  const out: Record<string, string | null> = {}
  for (const [k, x] of Object.entries(v).slice(0, 200)) {
    if (k.length > 120) continue
    if (x === null || (typeof x === 'string' && x.length <= 120)) out[k] = x
  }
  return out
}

function readInstall(raw: unknown): StoredInstall | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.installedAt !== 'number')
    return null
  const i = raw.install
  if (!isRecord(i) || typeof i.templateId !== 'string' || typeof i.version !== 'string') return null
  if (!parseVersion(i.version)) return null
  const base = parseTemplateDocument(i.base)
  const doc = parseTemplateDocument(i.doc)
  if (!base.ok || !doc.ok) return null
  for (const k of ['nodeState', 'varValues', 'fromRemoved'] as const)
    if (!isRecord(i[k])) return null
  if (!Array.isArray(i.backups) || !Array.isArray(i.movedByUpdate)) return null
  const recipient = readRecipient(i.recipient)
  const contentMapping = readMapping(i.contentMapping)
  const updates = Array.isArray(raw.updates)
    ? raw.updates
        .filter(
          (u): u is UpdateRecord =>
            isRecord(u) &&
            typeof u.from === 'string' &&
            typeof u.to === 'string' &&
            typeof u.at === 'number',
        )
        .slice(0, MAX_UPDATE_HISTORY)
        .map((u) => ({ ...u, conflicts: Array.isArray(u.conflicts) ? u.conflicts : [] }))
    : []
  return {
    id: raw.id,
    installedAt: raw.installedAt,
    updates,
    install: {
      templateId: i.templateId,
      version: i.version,
      base: base.doc,
      doc: doc.doc,
      nodeState: i.nodeState as Record<string, unknown>,
      varValues: i.varValues as Record<string, unknown>,
      fromRemoved: i.fromRemoved as Record<string, unknown>,
      backups: i.backups as InstalledTemplate['backups'],
      movedByUpdate: i.movedByUpdate as string[],
      ...(recipient ? { recipient } : {}),
      ...(contentMapping ? { contentMapping } : {}),
    },
  }
}

export function loadInstalls(raw: string | null | undefined): InstallsLoad {
  const bad = (status: InstallsLoad['status']): InstallsLoad => ({
    installs: [],
    status,
    dropped: 0,
    unreadable: true,
  })
  if (raw === null || raw === undefined || raw === '')
    return { installs: [], status: 'empty', dropped: 0, unreadable: false }
  if (raw.length > MAX_CHARS) return bad('too-large')
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return bad('corrupt')
  }
  if (!isRecord(data)) return bad('corrupt')
  if (data.version !== INSTALLS_VERSION) return bad('unsupported-version')
  if (!Array.isArray(data.installs)) return bad('corrupt')
  const seen = new Set<string>()
  const installs: StoredInstall[] = []
  let dropped = 0
  for (const item of data.installs) {
    const r = readInstall(item)
    if (!r || seen.has(r.id) || installs.length >= MAX_INSTALLS) {
      dropped++
      continue
    }
    seen.add(r.id)
    installs.push(r)
  }
  return { installs, status: 'loaded', dropped, unreadable: false }
}

export function upsertInstall(
  list: readonly StoredInstall[],
  next: StoredInstall,
): StoredInstall[] {
  const i = list.findIndex((x) => x.id === next.id)
  if (i < 0) return [next, ...list].slice(0, MAX_INSTALLS)
  return list.map((x, n) => (n === i ? next : x))
}

/** Record an applied update at the front of the history. */
export function withUpdate(
  s: StoredInstall,
  install: InstalledTemplate,
  rec: UpdateRecord,
): StoredInstall {
  return { ...s, install, updates: [rec, ...s.updates].slice(0, MAX_UPDATE_HISTORY) }
}
