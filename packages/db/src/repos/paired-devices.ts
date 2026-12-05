/**
 * Learning HUB, paired devices repository (migration 241, spec 26).
 *
 * Storage only. The pairing handshake lives in `@learning-hub/core/device-discovery`; this keeps its result.
 * A revoked device stays as a row, so pairing it again is an explicit act that clears the revocation and
 * stores the fingerprint the user just confirmed. A changed fingerprint on a live pairing is refused: the
 * same device id with a different key is the case a user must see, not one to overwrite quietly.
 */
import { asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pairedDevices, type PairedDeviceRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

export interface PairedDeviceInput {
  deviceId: string
  name: string
  platform: string
  appVersion: string
  fingerprint: string
}

export type SavePairingResult =
  | { ok: true; device: PairedDeviceRow; created: boolean }
  | { ok: false; reason: 'fingerprint_changed'; device: PairedDeviceRow }

export function listPairedDevices(
  opts: Opts & { includeRevoked?: boolean } = {},
): PairedDeviceRow[] {
  const db = opts.db ?? getDb()
  const rows = db.select().from(pairedDevices).orderBy(asc(pairedDevices.pairedAt)).all()
  return opts.includeRevoked ? rows : rows.filter((row) => row.revokedAt === null)
}

export function getPairedDevice(deviceId: string, opts: Opts = {}): PairedDeviceRow | undefined {
  const db = opts.db ?? getDb()
  return db.select().from(pairedDevices).where(eq(pairedDevices.deviceId, deviceId)).get()
}

/** Store a confirmed pairing. Idempotent for the same device and fingerprint. */
export function savePairedDevice(input: PairedDeviceInput, opts: Opts = {}): SavePairingResult {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const prev = getPairedDevice(input.deviceId, { db })
  if (!prev) {
    const device = db
      .insert(pairedDevices)
      .values({ ...input, pairedAt: at, lastSeenAt: at })
      .returning()
      .get()
    return { ok: true, device, created: true }
  }
  if (prev.revokedAt === null && prev.fingerprint !== input.fingerprint) {
    return { ok: false, reason: 'fingerprint_changed', device: prev }
  }
  const revived = prev.revokedAt !== null
  const device = db
    .update(pairedDevices)
    .set({
      name: input.name,
      platform: input.platform,
      appVersion: input.appVersion,
      fingerprint: input.fingerprint,
      lastSeenAt: at,
      ...(revived ? { revokedAt: null, pairedAt: at } : {}),
    })
    .where(eq(pairedDevices.deviceId, input.deviceId))
    .returning()
    .get()
  return { ok: true, device, created: revived }
}

/** Record that a paired, unrevoked device was heard from. Returns false when there is nothing to touch. */
export function touchPairedDevice(deviceId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const prev = getPairedDevice(deviceId, { db })
  if (!prev || prev.revokedAt !== null) return false
  db.update(pairedDevices)
    .set({ lastSeenAt: (opts.now ?? new Date()).toISOString() })
    .where(eq(pairedDevices.deviceId, deviceId))
    .run()
  return true
}

/** Revoke a pairing. Returns false for an unknown or already revoked device. */
export function revokePairedDevice(deviceId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const prev = getPairedDevice(deviceId, { db })
  if (!prev || prev.revokedAt !== null) return false
  db.update(pairedDevices)
    .set({ revokedAt: (opts.now ?? new Date()).toISOString() })
    .where(eq(pairedDevices.deviceId, deviceId))
    .run()
  return true
}
