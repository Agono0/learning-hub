/**
 * Learning HUB — settings profiles (DPT-005).
 *
 * A profile is a named set of setting values captured on one device and
 * reapplied in one action. Export and import go through a versioned JSON
 * envelope so an older export is refused with a named error instead of
 * half-applied.
 *
 * Owner: SET-003 (`../settings/registry`) owns which values are legal; this
 * module only moves values around and never invents a setting.
 */
import type { SettingValue } from '../settings/registry'

export const PROFILE_SCHEMA_VERSION = 1

export interface SettingsProfile {
  name: string
  /** Profiles are per device (rule 4): the device they were captured on. */
  deviceId: string
  values: Record<string, SettingValue>
}

export interface ExportedProfile {
  schemaVersion: number
  name: string
  deviceId: string
  values: Record<string, SettingValue>
}

export function createProfile(
  name: string,
  deviceId: string,
  values: Record<string, SettingValue>,
): SettingsProfile {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('profile_name_required')
  return { name: trimmed, deviceId, values: { ...values } }
}

/** Applies a profile over the current values, returning a new map (rule 2). */
export function applyProfile(
  current: Record<string, SettingValue>,
  profile: SettingsProfile,
): Record<string, SettingValue> {
  return { ...current, ...profile.values }
}

export function exportProfile(profile: SettingsProfile): string {
  const payload: ExportedProfile = {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    name: profile.name,
    deviceId: profile.deviceId,
    values: profile.values,
  }
  return JSON.stringify(payload)
}

export function importProfile(json: string): SettingsProfile {
  const raw: unknown = JSON.parse(json)
  if (typeof raw !== 'object' || raw === null) throw new Error('profile_invalid')
  const record = raw as Record<string, unknown>
  if (record.schemaVersion !== PROFILE_SCHEMA_VERSION) throw new Error('profile_schema_mismatch')
  const name = typeof record.name === 'string' ? record.name.trim() : ''
  if (!name) throw new Error('profile_name_required')
  const deviceId = typeof record.deviceId === 'string' ? record.deviceId : ''
  const rawValues = record.values
  const values: Record<string, SettingValue> =
    typeof rawValues === 'object' && rawValues !== null
      ? ({ ...(rawValues as Record<string, SettingValue>) } as Record<string, SettingValue>)
      : {}
  return { name, deviceId, values }
}

/** Renames a profile in place-free fashion; names stay unique per device. */
export function renameProfile(
  profiles: readonly SettingsProfile[],
  from: string,
  to: string,
): SettingsProfile[] {
  const next = to.trim()
  if (!next) throw new Error('profile_name_required')
  if (profiles.some((p) => p.name === next)) throw new Error('profile_name_taken')
  return profiles.map((p) => (p.name === from ? { ...p, name: next } : p))
}

/**
 * The profile a device applies on start (rule 5): the one named 'default',
 * else the first captured on that device, else undefined.
 */
export function defaultProfileFor(
  profiles: readonly SettingsProfile[],
  deviceId: string,
): SettingsProfile | undefined {
  const onDevice = profiles.filter((p) => p.deviceId === deviceId)
  return onDevice.find((p) => p.name === 'default') ?? onDevice[0]
}
