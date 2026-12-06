/**
 * Where a device keeps what the update flow needs between opens (spec 49, VTB-511, VTB-521,
 * VTB-530, VTB-540): each install's check state, its snapshots, the version a rollback pinned it
 * to, the learner's "apply small updates automatically" choice, conflict choices with when they
 * were made, and the creator's release states and paused channels.
 *
 * Everything here is per device and guarded: a blocked or damaged store reads as empty and a write
 * that fails is reported by returning false, never by throwing into a render. The installed copies
 * themselves stay where they already live (the install store); this module never edits them.
 */
import type { CheckState } from '@learning-hub/core/template-package/update-check'
import type { InstallSnapshot } from '@learning-hub/core/template-package/snapshot'
import type { ReleaseState } from '@learning-hub/core/template-package/release-controls'
import type { ConflictResolution } from '@learning-hub/core/template-package/conflicts'

export interface InstallPin { version: string; at: number }

export const CHECKS_KEY = 'learning-hub.template-update-checks.v1'
export const SNAPSHOTS_KEY = 'learning-hub.template-install-snapshots.v1'
export const PINS_KEY = 'learning-hub.template-install-pins.v1'
export const AUTO_APPLY_KEY = 'learning-hub.template-auto-updates.v1'
export const RESOLUTIONS_KEY = 'learning-hub.template-conflict-resolutions.v1'
export const RELEASES_KEY = 'learning-hub.template-release-states.v1'
export const PAUSED_KEY = 'learning-hub.template-paused-channels.v1'

const hasWindow = (): boolean => typeof window !== 'undefined' && !!window.localStorage

function read<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const value = JSON.parse(raw) as unknown
    return value === null || typeof value !== 'object' ? fallback : (value as T)
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): boolean {
  if (!hasWindow()) return false
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** The update flow's store port: the two writes an apply makes, plus the reads around them. */
export interface UpdatePorts {
  snapshot(snapshot: InstallSnapshot): void
  saveInstall(install: unknown): void
}

export function readChecks(): Record<string, CheckState> {
  return read<Record<string, CheckState>>(CHECKS_KEY, {})
}

export function readCheck(installId: string): CheckState | null {
  return readChecks()[installId] ?? null
}

export function saveCheck(installId: string, state: CheckState): boolean {
  const all = readChecks()
  all[installId] = state
  return write(CHECKS_KEY, all)
}

export function readSnapshots(installId?: string): InstallSnapshot[] {
  const all = read<Record<string, InstallSnapshot[]>>(SNAPSHOTS_KEY, {})
  const list = installId ? (all[installId] ?? []) : Object.values(all).flat()
  return Array.isArray(list) ? list : []
}

/** Replace one install's snapshots, keeping the whole map for the others. */
export function saveSnapshots(installId: string, snapshots: InstallSnapshot[]): boolean {
  const all = read<Record<string, InstallSnapshot[]>>(SNAPSHOTS_KEY, {})
  all[installId] = snapshots
  return write(SNAPSHOTS_KEY, all)
}

export function addSnapshot(snapshot: InstallSnapshot, keep: InstallSnapshot[]): boolean {
  return saveSnapshots(snapshot.installId, keep)
}

export function readPins(): Record<string, InstallPin> {
  return read<Record<string, InstallPin>>(PINS_KEY, {})
}

export function readPin(installId: string): InstallPin | null {
  return readPins()[installId] ?? null
}

export function savePin(installId: string, pin: InstallPin): boolean {
  const all = readPins()
  all[installId] = pin
  return write(PINS_KEY, all)
}

export function clearPin(installId: string): boolean {
  const all = readPins()
  delete all[installId]
  return write(PINS_KEY, all)
}

export function readAutoApply(templateId: string): boolean {
  return read<Record<string, boolean>>(AUTO_APPLY_KEY, {})[templateId] === true
}

export function saveAutoApply(templateId: string, on: boolean): boolean {
  const all = read<Record<string, boolean>>(AUTO_APPLY_KEY, {})
  all[templateId] = on
  return write(AUTO_APPLY_KEY, all)
}

export interface StoredResolution extends ConflictResolution {
  /** When the learner took the new value; the 30 day undo window counts from here (VTB-511). */
  at: number
}

export function readResolutions(installId: string): StoredResolution[] {
  const all = read<Record<string, StoredResolution[]>>(RESOLUTIONS_KEY, {})
  const list = all[installId]
  return Array.isArray(list) ? list : []
}

export function saveResolution(installId: string, resolution: StoredResolution): boolean {
  const all = read<Record<string, StoredResolution[]>>(RESOLUTIONS_KEY, {})
  const kept = (all[installId] ?? []).filter(
    (r) => !(r.nodeId === resolution.nodeId && r.field === resolution.field),
  )
  all[installId] = [resolution, ...kept].slice(0, 200)
  return write(RESOLUTIONS_KEY, all)
}

export function dropResolution(installId: string, nodeId: string, field: string): boolean {
  const all = read<Record<string, StoredResolution[]>>(RESOLUTIONS_KEY, {})
  all[installId] = (all[installId] ?? []).filter((r) => !(r.nodeId === nodeId && r.field === field))
  return write(RESOLUTIONS_KEY, all)
}

export function readReleaseStates(templateId: string): Record<string, ReleaseState> {
  return read<Record<string, Record<string, ReleaseState>>>(RELEASES_KEY, {})[templateId] ?? {}
}

export function saveReleaseState(templateId: string, state: ReleaseState): boolean {
  const all = read<Record<string, Record<string, ReleaseState>>>(RELEASES_KEY, {})
  all[templateId] = { ...(all[templateId] ?? {}), [state.version]: state }
  return write(RELEASES_KEY, all)
}

export function readPausedChannels(): Record<string, boolean> {
  return read<Record<string, boolean>>(PAUSED_KEY, {})
}

export function savePausedChannel(channelId: string, paused: boolean): boolean {
  const all = readPausedChannels()
  all[channelId] = paused
  return write(PAUSED_KEY, all)
}
