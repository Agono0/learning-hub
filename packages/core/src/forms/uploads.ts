/**
 * File uploads from an anonymous form (FFM-006, spec 14.2).
 *
 * Pure checks: size and count limits (rule 1), the accepted type list (rule
 * 2), declared mime against the content signature (rule 3), content hash for
 * dedupe (rule 4) and the markup refusal (rule 6). Storage and serving live
 * in the db repo and the routes; this module decides accept or refuse.
 */
import { sha256, toHex } from '../crypto-sync'

/** Defaults when a file field states no rule; the builder shows them. */
export const UPLOAD_DEFAULTS = {
  maxFileBytes: 10 * 1024 * 1024,
  maxFiles: 5,
  acceptedMimes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf'],
} as const

/** Markup types are refused outright (rule 6, "either refused or stored with
 * script stripped"; this slice picks refused and the builder states it). */
export const REFUSED_MARKUP_MIMES = ['image/svg+xml', 'text/html', 'application/xhtml+xml'] as const

/**
 * Per-form daily storage cap (FFM-006 rule 10). The spec ties the cap to the
 * workspace plan (area 15 USE entries), and no plan table exists in the tree,
 * so the default is a fixed number `[unverified]` and the owner may only
 * LOWER it with `settings.uploads.dailyBytes`; the ceiling stays this value.
 * The cap is shown to the builder and never to the submitter.
 */
export const DAILY_UPLOAD_CAP_BYTES = 100 * 1024 * 1024

export interface UploadRules {
  maxFileBytes?: number
  maxFiles?: number
  acceptedMimes?: readonly string[]
  /** Owner-lowered daily cap in bytes; never above {@link DAILY_UPLOAD_CAP_BYTES}. */
  dailyBytes?: number
}

/** The cap in force: the owner's value clamped into 1..ceiling. */
export function effectiveDailyCap(rules: UploadRules | undefined): number {
  const asked = rules?.dailyBytes
  if (asked === undefined || !Number.isFinite(asked) || asked < 1) return DAILY_UPLOAD_CAP_BYTES
  return Math.min(Math.floor(asked), DAILY_UPLOAD_CAP_BYTES)
}

/** UTC start of the day that contains `now`, as an ISO string. The day is
 * UTC so the cap does not move with the server's local zone. */
export function uploadDayStart(now: Date | string = new Date()): string {
  const d = typeof now === 'string' ? new Date(now) : now
  return `${d.toISOString().slice(0, 10)}T00:00:00.000Z`
}

/** Would adding `incoming` bytes pass the cap, given what the day holds? A
 * file that lands exactly on the cap is allowed. */
export function withinDailyCap(usedToday: number, incoming: number, cap: number): boolean {
  return usedToday + incoming <= cap
}

export type UploadRefusal =
  | { ok: false; code: 'too_large'; limit: number }
  | { ok: false; code: 'too_many'; limit: number }
  | { ok: false; code: 'type_not_accepted'; accepted: readonly string[] }
  | { ok: false; code: 'markup_refused' }
  | { ok: false; code: 'signature_mismatch' }
  | { ok: false; code: 'empty' }

export type UploadCheck = { ok: true; mime: string; hash: string; bytes: number } | UploadRefusal

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v)

/** The type the bytes actually look like, for the common types (rule 3);
 * null when the signature is not one we know. */
export function sniffMime(b: Uint8Array): string | null {
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(b, [0x47, 0x49, 0x46, 0x38])) return 'image/gif'
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf'
  // WebP: "RIFF" .... "WEBP".
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8))
    return 'image/webp'
  return null
}

/** True when the leading bytes look like HTML or SVG markup, whatever the
 * declared type says: a renamed file must not slip through (rule 6). */
export function looksLikeMarkup(b: Uint8Array): boolean {
  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(b.slice(0, 512))
    .trimStart()
    .toLowerCase()
  return /^(<\?xml|<svg|<!doctype html|<html|<script|<body)/.test(head)
}

/**
 * Check one file. `countSoFar` is how many files this submission already
 * holds. The first failing rule wins and the refusal names the limit or the
 * accepted list so the field can show it (rules 1 and 2).
 */
export function checkUpload(
  file: { declaredMime: string; bytes: Uint8Array },
  rules: UploadRules = {},
  countSoFar = 0,
): UploadCheck {
  const maxFileBytes = rules.maxFileBytes ?? UPLOAD_DEFAULTS.maxFileBytes
  const maxFiles = rules.maxFiles ?? UPLOAD_DEFAULTS.maxFiles
  const accepted = rules.acceptedMimes ?? UPLOAD_DEFAULTS.acceptedMimes
  const declared = file.declaredMime.toLowerCase().split(';')[0].trim()
  if (file.bytes.length === 0) return { ok: false, code: 'empty' }
  if (countSoFar >= maxFiles) return { ok: false, code: 'too_many', limit: maxFiles }
  if (file.bytes.length > maxFileBytes) return { ok: false, code: 'too_large', limit: maxFileBytes }
  if ((REFUSED_MARKUP_MIMES as readonly string[]).includes(declared) || looksLikeMarkup(file.bytes))
    return { ok: false, code: 'markup_refused' }
  if (!accepted.includes(declared)) return { ok: false, code: 'type_not_accepted', accepted }
  const sniffed = sniffMime(file.bytes)
  // Every accepted type in the defaults has a signature; an unknown
  // signature for a declared signature type is a mismatch (rule 3).
  if (sniffed !== declared) return { ok: false, code: 'signature_mismatch' }
  return { ok: true, mime: sniffed, hash: toHex(sha256(file.bytes)), bytes: file.bytes.length }
}
