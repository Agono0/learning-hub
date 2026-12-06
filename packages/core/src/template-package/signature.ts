/**
 * Manifest signature (VTB-400.3): the manifest is signed with the creator's channel key before
 * anything in the package is read. The channel system already keys its invite tokens with an
 * HMAC over the channel's invite secret, so the same secret signs template manifests here:
 * HMAC-SHA-256 over `lh-template-manifest/v1:` plus the canonical manifest JSON. A signature
 * failure refuses the package and names `signature` as the failed check; a tampered file is
 * still named by its hash.
 */
import { constantTimeEqual, hmacSha256, sha256, toBase64Url, utf8 } from '../crypto-sync'
import { canonicalJson } from '../crypto-sync'
import type { ReleaseManifest, ReleasePackage, VerifyResult } from './build'
import { buildRelease, verifyRelease } from './build'

export const SIGNATURE_ALG = 'hmac-sha256' as const
const SIGNATURE_DOMAIN = 'lh-template-manifest/v1:'

export interface ReleaseSignature {
  alg: typeof SIGNATURE_ALG
  value: string
}

export type SignedReleaseManifest = ReleaseManifest & { signature: ReleaseSignature }
export interface SignedReleasePackage extends ReleasePackage {
  manifest: SignedReleaseManifest
}

/** A fresh channel key: 32 random bytes, base64url. Stored by the host, never in the package. */
export function generateChannelKey(random: (n: number) => Uint8Array = defaultRandom): string {
  return toBase64Url(random(32))
}

function defaultRandom(n: number): Uint8Array {
  const bytes = new Uint8Array(n)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function signatureValue(manifest: ReleaseManifest, channelKey: string): string {
  const mac = hmacSha256(
    fromBase64Url(channelKey),
    utf8(SIGNATURE_DOMAIN + canonicalJson(manifest)),
  )
  return toBase64Url(mac)
}

/** Sign a built manifest. The input manifest is not mutated. */
export function signManifest(manifest: ReleaseManifest, channelKey: string): SignedReleaseManifest {
  return {
    ...manifest,
    signature: { alg: SIGNATURE_ALG, value: signatureValue(manifest, channelKey) },
  }
}

export type SignatureCheck = { ok: true } | { ok: false; failed: 'signature'; message: string }

/** Check the signature only. A missing or unknown-alg signature fails. */
export function verifyManifestSignature(
  manifest: ReleaseManifest & { signature?: ReleaseSignature },
  channelKey: string,
): SignatureCheck {
  const sig = manifest.signature
  if (!sig || sig.alg !== SIGNATURE_ALG || typeof sig.value !== 'string')
    return { ok: false, failed: 'signature', message: 'manifest is not signed' }
  const { signature: _drop, ...unsigned } = manifest
  const expected = signatureValue(unsigned, channelKey)
  if (!constantTimeEqual(expected, sig.value))
    return { ok: false, failed: 'signature', message: 'signature does not match' }
  return { ok: true }
}

/**
 * Verify a signed package: the signature first (before any file is read), then every file hash
 * and the document, exactly as verifyRelease. The failed check is named either way.
 */
export function verifySignedRelease(pkg: SignedReleasePackage, channelKey: string): VerifyResult {
  const sig = verifyManifestSignature(pkg.manifest, channelKey)
  if (!sig.ok) return { ok: false, failed: sig.failed, message: sig.message }
  return verifyRelease(pkg)
}

/** Content id of a signed manifest, for change detection and display. */
export function manifestFingerprint(manifest: ReleaseManifest): string {
  return toBase64Url(sha256(utf8(canonicalJson(manifest))))
}

/** What a stored release carries about its signature (core storage keeps only this). */
export interface StoredReleaseLike {
  version: string
  createdAt: number
  doc: Parameters<typeof buildRelease>[0]
  signature?: { alg: string; value: string }
  rightsConfirmedAt?: number
}

const buildOptions = (r: StoredReleaseLike) =>
  r.rightsConfirmedAt !== undefined ? { rightsConfirmedAt: r.rightsConfirmedAt } : {}

/**
 * Sign the manifest a stored release was built from. The builder is deterministic, so the
 * manifest rebuilds byte-identically from (doc, version, createdAt, rightsConfirmedAt). Returns
 * null when the build fails, which cannot happen for a release that built before.
 */
export function signStoredRelease(
  release: StoredReleaseLike,
  channelKey: string,
): { alg: string; value: string } | null {
  const built = buildRelease(release.doc, release.version, release.createdAt, buildOptions(release))
  if (!built.ok) return null
  return signManifest(built.pkg.manifest, channelKey).signature
}

/**
 * Verify a stored release against the channel key by rebuilding its manifest. A release signed
 * before manifests carried `needs` (VTB-420) was signed over the shorter manifest, so it is also
 * checked against that shape; it stays valid and is never silently re-signed.
 */
export function verifyStoredRelease(release: StoredReleaseLike, channelKey: string): boolean {
  if (!release.signature) return false
  const built = buildRelease(release.doc, release.version, release.createdAt, buildOptions(release))
  if (!built.ok) return false
  const signature = release.signature as ReleaseSignature
  if (verifyManifestSignature({ ...built.pkg.manifest, signature }, channelKey).ok) return true
  const { needs: _needs, rightsConfirmedAt: _rights, ...legacy } = built.pkg.manifest
  return verifyManifestSignature({ ...(legacy as ReleaseManifest), signature }, channelKey).ok
}
