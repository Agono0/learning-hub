/**
 * Install, update and rollback planning (MKT-301, MKT-302).
 *
 * Nothing here writes. These functions decide what a button may do and what the
 * confirmation dialog must say, from the listing and the local install record.
 */
import { serializeDesignSystem, type DesignSystem } from '../design-systems/index'
import type { Listing } from './types'

/** Versions kept per installed item for rollback (MKT-302 rule 4). */
export const MAX_KEPT_VERSIONS = 3

/** A stable short hash of a canonical document; used to notice local edits (MKT-302 rule 6). */
export function docFingerprint(doc: DesignSystem): string {
  const text = serializeDesignSystem(doc)
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** What the local device remembers about one installed listing. */
export interface InstallRecord {
  listingId: string
  /** The local design id the listing was installed as. */
  designId: string
  version: number
  /** The major the listing was at when this device installed it (MKT-903 rule 3); absent reads as 1. */
  major?: number
  /** Fingerprint of the document as installed, to detect later edits. */
  fingerprint: string
}

export type ItemAction = 'install' | 'update' | 'installed' | 'try' | 'unpublish'

export interface ItemState {
  /** Primary action for the sticky bar. */
  primary: ItemAction
  /** Install and update are off while the catalog is stale or the item fails the gate. */
  canInstall: boolean
  /** A failing item cannot be installed as the active design (MKT-301 rule 3). */
  canActivate: boolean
  notRecommended: boolean
  /** The installed copy was edited, so an update must be saved as a new design. */
  editedLocally: boolean
  /** Reason the install control is disabled, for the UI to explain. */
  blockedReason: 'offline' | 'newer-app' | null
}

export function itemState(input: {
  listing: Listing
  installed: InstallRecord | null
  currentFingerprint: string | null
  offline: boolean
  /** The user authored this listing on this device. */
  ownListing: boolean
}): ItemState {
  const { listing, installed } = input
  const edited =
    !!installed &&
    input.currentFingerprint !== null &&
    input.currentFingerprint !== installed.fingerprint
  const updateAvailable = !!installed && listing.version > installed.version
  const notRecommended = !listing.passesAA
  let primary: ItemAction = 'install'
  if (installed) primary = updateAvailable ? 'update' : 'installed'
  return {
    primary,
    canInstall: !input.offline && (primary === 'install' || primary === 'update'),
    canActivate: !notRecommended,
    notRecommended,
    editedLocally: edited,
    blockedReason: input.offline && primary !== 'installed' ? 'offline' : null,
  }
}

// ── What an update changes ──────────────────────────────────────────────────

export interface ChangeSummary {
  seeds: string[]
  tokens: string[]
  fonts: string[]
  shape: string[]
  other: string[]
  total: number
}

function diffRecord(prefix: string, a: object | undefined, b: object | undefined): string[] {
  const left = (a ?? {}) as Record<string, unknown>
  const right = (b ?? {}) as Record<string, unknown>
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort()
  return keys.filter((k) => left[k] !== right[k]).map((k) => `${prefix}${k}`)
}

/** Seeds, overrides and fonts that differ, by path, so the dialog can list them (MKT-302 rule 3). */
export function summarizeChanges(from: DesignSystem, to: DesignSystem): ChangeSummary {
  const seeds = [
    ...diffRecord('light.', from.seeds.light, to.seeds.light),
    ...diffRecord('dark.', from.seeds.dark, to.seeds.dark),
  ]
  const tokens = [
    ...diffRecord('light.', from.overrides?.light, to.overrides?.light),
    ...diffRecord('dark.', from.overrides?.dark, to.overrides?.dark),
  ]
  const fonts = diffRecord('', from.type, to.type).filter((k) => !['scale', 'bodySize'].includes(k))
  const shape = [
    ...diffRecord('', from.shape, to.shape),
    ...diffRecord(
      'type.',
      { scale: from.type.scale, bodySize: from.type.bodySize },
      { scale: to.type.scale, bodySize: to.type.bodySize },
    ),
    ...diffRecord('motion.', from.motion, to.motion),
  ]
  const other: string[] = []
  if (from.name !== to.name) other.push('name')
  if (from.description !== to.description) other.push('description')
  if (from.license !== to.license) other.push('license')
  if (JSON.stringify(from.marks ?? null) !== JSON.stringify(to.marks ?? null)) other.push('marks')
  return {
    seeds,
    tokens,
    fonts,
    shape,
    other,
    total: seeds.length + tokens.length + fonts.length + shape.length + other.length,
  }
}

/** Keep the newest `MAX_KEPT_VERSIONS` of a version list, newest first. */
export function trimHistory<T extends { version: number }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => b.version - a.version).slice(0, MAX_KEPT_VERSIONS)
}

/** Derive the next local design id when an edited copy must be saved as new, never colliding. */
export function nextCopyId(baseId: string, taken: readonly string[]): string {
  const set = new Set(taken)
  const root = baseId.replace(/-copy(?:-\d+)?$/, '').slice(0, 56)
  let candidate = `${root}-copy`
  for (let n = 2; set.has(candidate); n++) candidate = `${root}-copy-${n}`
  return candidate
}
