/**
 * Settings and key handling for at-rest encryption of the local database (ENC-055).
 *
 * The passphrase derives a 32 byte database key with PBKDF2-HMAC-SHA256 (same rules as ENC-018). The KDF
 * parameters are stored beside the database as `AtRestParams`; the key is never stored. A `check`
 * value, AES-GCM of a fixed label under the derived key, lets the app say "wrong passphrase" before it
 * hands the key to a page-level encryption library, which would otherwise report a damaged file.
 *
 * Turning the option on or off rewrites the whole database once. `AtRestJob` is the resumable cursor for
 * that rewrite (ENC-062): it records how many pages were done so a crash resumes instead of restarting,
 * and `nextJobState` refuses illegal moves. No paid edition is required (rule 1); the page-level library
 * is chosen by the db layer and only its free edition may be used.
 *
 * Limits (rule 4), shown in settings: this protects a copied database file. It does not protect a
 * running app on an unlocked device.
 */
import { DEFAULT_PBKDF2_ITERATIONS } from '../sync-crypto'
import { MIN_ITERATIONS } from './vault-key'
import { MAX_ITERATIONS, MIN_PASSPHRASE_LENGTH } from './key-ring'

export const AT_REST_KEY_BYTES = 32
const LABEL = 'lh-at-rest-check/v1'

export interface AtRestParams {
  v: 1
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  checkIv: string
  check: string
}

export class AtRestError extends Error {
  constructor(
    public code: 'weak_passphrase' | 'wrong_passphrase' | 'bad_params' | 'bad_transition',
  ) {
    super(code)
    this.name = 'AtRestError'
  }
}

type Bytes = Uint8Array<ArrayBuffer>
const enc = new TextEncoder()

function rand(n: number): Bytes {
  const out = new Uint8Array(new ArrayBuffer(n))
  globalThis.crypto.getRandomValues(out)
  return out
}
function b64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}
function unb64(s: string): Bytes {
  const bin = atob(s)
  const out = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function pbkdf2Bits(passphrase: string, salt: Bytes, iterations: number): Promise<Bytes> {
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new AtRestError('bad_params')
  }
  const material = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    AT_REST_KEY_BYTES * 8,
  )
  return new Uint8Array(bits) as Bytes
}

async function checkKey(raw: Bytes): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export interface DerivedAtRest {
  params: AtRestParams
  /** 32 raw bytes for the page-level encryption library. Callers zero it after use. */
  key: Uint8Array
}

/** First-time setup: fresh salt, derived key, stored parameters. */
export async function deriveAtRestKey(
  passphrase: string,
  opts: { iterations?: number } = {},
): Promise<DerivedAtRest> {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) throw new AtRestError('weak_passphrase')
  const iterations = opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS
  const salt = rand(16)
  const key = await pbkdf2Bits(passphrase, salt, iterations)
  const checkIv = rand(12)
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: checkIv },
      await checkKey(key),
      enc.encode(LABEL),
    ),
  )
  return {
    key,
    params: {
      v: 1,
      kdf: 'PBKDF2-SHA256',
      iterations,
      salt: b64(salt),
      checkIv: b64(checkIv),
      check: b64(ct),
    },
  }
}

/** App start: derive from the stored parameters and verify before the database is opened. */
export async function openAtRestKey(passphrase: string, params: AtRestParams): Promise<Uint8Array> {
  if (params.v !== 1 || params.kdf !== 'PBKDF2-SHA256') throw new AtRestError('bad_params')
  const key = await pbkdf2Bits(passphrase, unb64(params.salt), params.iterations)
  try {
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: unb64(params.checkIv) },
      await checkKey(key),
      unb64(params.check),
    )
    if (new TextDecoder().decode(pt) !== LABEL) throw new Error('label')
  } catch {
    key.fill(0)
    throw new AtRestError('wrong_passphrase')
  }
  return key
}

export type AtRestMode = 'off' | 'on'
export type AtRestJobKind = 'enable' | 'disable'
export type AtRestJobState = 'idle' | 'running' | 'done' | 'failed'

export interface AtRestJob {
  kind: AtRestJobKind | null
  state: AtRestJobState
  /** Pages already rewritten; a resume starts here. */
  cursor: number
  total: number
}

export const IDLE_JOB: AtRestJob = { kind: null, state: 'idle', cursor: 0, total: 0 }

export type AtRestEvent =
  | { type: 'start'; kind: AtRestJobKind; total: number }
  | { type: 'progress'; cursor: number }
  | { type: 'finish' }
  | { type: 'fail' }
  | { type: 'resume' }
  | { type: 'reset' }

/** Pure state machine for the rewrite job. Illegal moves throw `bad_transition`. */
export function nextJobState(job: AtRestJob, ev: AtRestEvent): AtRestJob {
  switch (ev.type) {
    case 'start':
      if (job.state === 'running') throw new AtRestError('bad_transition')
      if (!Number.isInteger(ev.total) || ev.total < 0) throw new AtRestError('bad_transition')
      return { kind: ev.kind, state: 'running', cursor: 0, total: ev.total }
    case 'progress':
      if (job.state !== 'running' || ev.cursor < job.cursor || ev.cursor > job.total) {
        throw new AtRestError('bad_transition')
      }
      return { ...job, cursor: ev.cursor }
    case 'finish':
      if (job.state !== 'running' || job.cursor !== job.total)
        throw new AtRestError('bad_transition')
      return { ...job, state: 'done' }
    case 'fail':
      if (job.state !== 'running') throw new AtRestError('bad_transition')
      return { ...job, state: 'failed' }
    case 'resume':
      if (job.state !== 'failed') throw new AtRestError('bad_transition')
      return { ...job, state: 'running' }
    case 'reset':
      if (job.state === 'running') throw new AtRestError('bad_transition')
      return IDLE_JOB
  }
}

/** The mode the database is in, given the stored setting and the job. A running job means mixed pages. */
export function effectiveMode(setting: AtRestMode, job: AtRestJob): AtRestMode | 'converting' {
  return job.state === 'running' || job.state === 'failed' ? 'converting' : setting
}

/** Turning off needs the passphrase and a typed word naming the exposure (ENC-055 rule 6). */
export const AT_REST_DISABLE_WORD = 'unencrypted'

export function canDisable(typed: string): boolean {
  return typed.trim().toLowerCase() === AT_REST_DISABLE_WORD
}

/** The two limit sentences settings must show (ENC-055 rule 4 and the honest-limits child). */
export const AT_REST_LIMITS = [
  'This protects a copy of the database file taken without your passphrase.',
  'It does not protect the app while it is running on an unlocked device.',
] as const
