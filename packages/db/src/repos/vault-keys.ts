/**
 * Store for the vault key ring, the vault security settings and the shred log (migrations 313-315,
 * spec 27). Everything here is device-local and holds ciphertext, parameters and flags only: no data
 * key, no passphrase, no recovery key ever reaches this file. Core owns the crypto; this owns rows.
 *
 * `saveKeyRing` replaces the two slots in one transaction, so a crash never leaves the passphrase slot
 * new and the recovery slot missing. `loadKeyRing` returns null for a missing or half-present ring
 * ("not set up", ENC-032 rule 5). `shredVaultKeys` deletes the key rows first (ENC-067 rule 1).
 */
import { asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import {
  vaultKeyRecords,
  vaultSecuritySettings,
  vaultShredLog,
  type VaultKeyRecordRow,
  type VaultSecuritySettingsRow,
  type VaultShredLogRow,
} from '../schema'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB }

/** One step of a shred plan, as the record stores it (migration 615). */
export interface VaultShredStep {
  kind: 'key' | 'ciphertext'
  name: string
  /** Rows the step changed: key rows destroyed, or ciphertext rows deleted. */
  rows: number
}

export interface StoredSlot {
  v: 1
  method: 'passphrase' | 'recovery'
  kdf: 'PBKDF2-SHA256'
  iterations: number
  cipher: 'AES-256-GCM'
  salt: string
  iv: string
  wrapped: string
  vaultId: string
  createdAt: string
}

export interface StoredKeyRing {
  passphrase: StoredSlot
  recovery: StoredSlot
}

function toSlot(row: VaultKeyRecordRow): StoredSlot | null {
  if (row.kdf !== 'PBKDF2-SHA256' || row.cipher !== 'AES-256-GCM') return null
  if (row.method !== 'passphrase' && row.method !== 'recovery') return null
  return {
    v: 1,
    method: row.method,
    kdf: 'PBKDF2-SHA256',
    iterations: row.iterations,
    cipher: 'AES-256-GCM',
    salt: row.salt,
    iv: row.iv,
    wrapped: row.wrapped,
    vaultId: row.vaultId,
    createdAt: row.createdAt,
  }
}

/** The vault ids that have any key row, oldest first. */
export function listVaultIds(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db.select().from(vaultKeyRecords).orderBy(asc(vaultKeyRecords.id)).all()
  return [...new Set(rows.map((r) => r.vaultId))]
}

/** Both slots for a vault, or null when either is missing or unreadable ("not set up"). */
export function loadKeyRing(vaultId: string, opts: Opts = {}): StoredKeyRing | null {
  const db = opts.db ?? getDb()
  const rows = db.select().from(vaultKeyRecords).where(eq(vaultKeyRecords.vaultId, vaultId)).all()
  const pass = rows.find((r) => r.method === 'passphrase')
  const rec = rows.find((r) => r.method === 'recovery')
  if (!pass || !rec) return null
  const a = toSlot(pass)
  const b = toSlot(rec)
  return a && b ? { passphrase: a, recovery: b } : null
}

function upsertSlot(db: LearningHubDB, slot: StoredSlot): void {
  const values = {
    vaultId: slot.vaultId,
    method: slot.method,
    kdf: slot.kdf,
    iterations: slot.iterations,
    cipher: slot.cipher,
    salt: slot.salt,
    iv: slot.iv,
    wrapped: slot.wrapped,
    createdAt: slot.createdAt,
  }
  db.insert(vaultKeyRecords)
    .values(values)
    .onConflictDoUpdate({ target: [vaultKeyRecords.vaultId, vaultKeyRecords.method], set: values })
    .run()
}

/** Store both slots together. A ring whose slots name different vaults is refused. */
export function saveKeyRing(ring: StoredKeyRing, opts: Opts = {}): void {
  const db = opts.db ?? getDb()
  if (ring.passphrase.vaultId !== ring.recovery.vaultId) {
    throw new Error('key ring slots belong to different vaults')
  }
  if (ring.passphrase.method !== 'passphrase' || ring.recovery.method !== 'recovery') {
    throw new Error('key ring slots are in the wrong places')
  }
  withTransaction((tx) => {
    upsertSlot(tx as unknown as LearningHubDB, ring.passphrase)
    upsertSlot(tx as unknown as LearningHubDB, ring.recovery)
  }, db)
}

const SETTINGS_ID = 1

/** The settings singleton, created with defaults on first read. */
export function getSecuritySettings(
  now: string = new Date().toISOString(),
  opts: Opts = {},
): VaultSecuritySettingsRow {
  const db = opts.db ?? getDb()
  db.insert(vaultSecuritySettings)
    .values({ id: SETTINGS_ID, updatedAt: now })
    .onConflictDoNothing()
    .run()
  const [row] = db
    .select()
    .from(vaultSecuritySettings)
    .where(eq(vaultSecuritySettings.id, SETTINGS_ID))
    .limit(1)
    .all()
  return row!
}

export type SecuritySettingsPatch = Partial<Omit<VaultSecuritySettingsRow, 'id' | 'updatedAt'>>

export function updateSecuritySettings(
  patch: SecuritySettingsPatch,
  now: string = new Date().toISOString(),
  opts: Opts = {},
): VaultSecuritySettingsRow {
  const db = opts.db ?? getDb()
  getSecuritySettings(now, { db })
  if (patch.atRest !== undefined && patch.atRest !== 'off' && patch.atRest !== 'on') {
    throw new Error('at_rest must be off or on')
  }
  db.update(vaultSecuritySettings)
    .set({ ...patch, updatedAt: now })
    .where(eq(vaultSecuritySettings.id, SETTINGS_ID))
    .run()
  return getSecuritySettings(now, { db })
}

/** Mark the recovery key confirmed after the person ticks `I saved this key` (ENC-060 rule 5). */
export function confirmRecovery(now: string = new Date().toISOString(), opts: Opts = {}): void {
  updateSecuritySettings({ recoveryConfirmed: 1 }, now, opts)
}

/** Record that the KDF upgrade was offered for this app version (ENC-066 rule 5). */
export function recordUpgradeOffered(appVersion: string, now?: string, opts: Opts = {}): void {
  updateSecuritySettings({ upgradeOfferedVersion: appVersion }, now, opts)
}

export function appendShredLog(
  entry: {
    scope: string
    at: string
    result: 'done' | 'failed'
    failedStep?: string
    vaultId?: string | null
    vaultName?: string | null
    /** The plan that ran in order, with the rows each step changed (migration 615). */
    steps?: VaultShredStep[]
    /** sha256 over the row's own fields and the previous row's digest. */
    digest?: string
    /** The digest of the row before this one, so an edited row breaks the chain after it. */
    prevDigest?: string
  },
  opts: Opts = {},
): VaultShredLogRow {
  const db = opts.db ?? getDb()
  const [row] = db
    .insert(vaultShredLog)
    .values({
      scope: entry.scope,
      at: entry.at,
      result: entry.result,
      failedStep: entry.failedStep ?? null,
      vaultId: entry.vaultId ?? null,
      vaultName: entry.vaultName ?? null,
      steps: entry.steps ? JSON.stringify(entry.steps) : null,
      digest: entry.digest ?? null,
      prevDigest: entry.prevDigest ?? null,
    })
    .returning()
    .all()
  return row!
}

export function listShredLog(opts: Opts = {}): VaultShredLogRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(vaultShredLog).orderBy(asc(vaultShredLog.id)).all()
}

/**
 * The digest of the newest record, which the next record links back to. A log written before
 * migration 615 has no digest, so the chain starts fresh at the first row that has one.
 */
export function lastShredDigest(opts: Opts = {}): string | null {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ digest: vaultShredLog.digest })
    .from(vaultShredLog)
    .orderBy(desc(vaultShredLog.id))
    .limit(1)
    .all()
  return rows[0]?.digest ?? null
}

/**
 * How many key rows are still standing for a vault, or for the whole device when no vault is named.
 * The ciphertext step reads this before it deletes anything (ENC-1204 rule 4).
 */
export function countKeyRecords(vaultId: string | null, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const rows = vaultId
    ? db.select().from(vaultKeyRecords).where(eq(vaultKeyRecords.vaultId, vaultId)).all()
    : db.select().from(vaultKeyRecords).all()
  return rows.length
}

/** Delete the key rows for a vault. Called before any item row is touched (ENC-067 rule 1). */
export function shredVaultKeys(vaultId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const res = db.delete(vaultKeyRecords).where(eq(vaultKeyRecords.vaultId, vaultId)).run()
  return Number(res.changes ?? 0)
}

/** The distinct vault ids the key rows belong to, read before a shred so the log can name them. */
export function listKeyRingVaultIds(opts: Opts = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db.selectDistinct({ vaultId: vaultKeyRecords.vaultId }).from(vaultKeyRecords).all()
  return rows.map((row) => row.vaultId)
}

/** Delete every key row on this device. A device holds one vault, so a reset has no vault id to name. */
export function shredEveryVaultKey(opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  const res = db.delete(vaultKeyRecords).run()
  return Number(res.changes ?? 0)
}

/** True when a vault has both key rows. */
export function isVaultSetUp(vaultId: string, opts: Opts = {}): boolean {
  return loadKeyRing(vaultId, opts) !== null
}
