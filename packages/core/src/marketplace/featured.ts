/**
 * Curated collections and the featured row (MKT-025).
 *
 * AS BUILT: request signing for publish lives in online/publish.ts and listing search in
 * marketplace/catalog.ts. This module adds the featured manifest: its shape, its signature check
 * with an injected verifier, and the rule that a bad signature shows no featured row at all rather
 * than a partial one.
 */

export const MANIFEST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export interface ManifestCollection {
  id: string
  title: string
  items: string[]
}

export interface FeaturedManifest {
  version: 1
  issuedAt: number
  keyId: string
  signature: string
  featured: string[]
  collections: ManifestCollection[]
}

export type ManifestProblem = 'malformed' | 'bad_signature' | 'stale'

export type ManifestResult =
  { ok: true; manifest: FeaturedManifest } | { ok: false; reason: ManifestProblem }

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string')
}

/** Parse without trusting: every field is checked before anything is rendered. */
export function parseManifest(input: unknown): ManifestResult {
  if (typeof input !== 'object' || input === null) return { ok: false, reason: 'malformed' }
  const raw = input as Record<string, unknown>
  if (raw.version !== 1) return { ok: false, reason: 'malformed' }
  if (typeof raw.issuedAt !== 'number' || !Number.isFinite(raw.issuedAt)) {
    return { ok: false, reason: 'malformed' }
  }
  if (typeof raw.keyId !== 'string' || !raw.keyId) return { ok: false, reason: 'malformed' }
  if (typeof raw.signature !== 'string' || !raw.signature) return { ok: false, reason: 'malformed' }
  if (!isStringArray(raw.featured)) return { ok: false, reason: 'malformed' }
  if (!Array.isArray(raw.collections)) return { ok: false, reason: 'malformed' }
  const collections: ManifestCollection[] = []
  for (const entry of raw.collections) {
    if (typeof entry !== 'object' || entry === null) return { ok: false, reason: 'malformed' }
    const collection = entry as Record<string, unknown>
    if (
      typeof collection.id !== 'string' ||
      typeof collection.title !== 'string' ||
      !isStringArray(collection.items)
    ) {
      return { ok: false, reason: 'malformed' }
    }
    collections.push({ id: collection.id, title: collection.title, items: collection.items })
  }
  return {
    ok: true,
    manifest: {
      version: 1,
      issuedAt: raw.issuedAt,
      keyId: raw.keyId,
      signature: raw.signature,
      featured: raw.featured,
      collections,
    },
  }
}

/** What the signature covers: the payload without the signature itself. */
export function signedPayload(manifest: FeaturedManifest): string {
  return JSON.stringify({
    version: manifest.version,
    issuedAt: manifest.issuedAt,
    keyId: manifest.keyId,
    featured: manifest.featured,
    collections: manifest.collections,
  })
}

export type Verifier = (payload: string, signature: string, keyId: string) => boolean

/** A manifest older than a week is not trusted, even with a good signature. */
export function verifyManifest(
  manifest: FeaturedManifest,
  verify: Verifier,
  now: number,
  maxAgeMs = MANIFEST_MAX_AGE_MS,
): ManifestResult {
  if (manifest.issuedAt > now + 60_000) return { ok: false, reason: 'bad_signature' }
  if (now - manifest.issuedAt > maxAgeMs) return { ok: false, reason: 'stale' }
  if (!verify(signedPayload(manifest), manifest.signature, manifest.keyId)) {
    return { ok: false, reason: 'bad_signature' }
  }
  return { ok: true, manifest }
}

export interface FeaturedRow {
  featured: string[]
  collections: ManifestCollection[]
  /** The UI shows nothing but the normal browse grid when the row is empty. */
  visible: boolean
}

/**
 * MKT-025 acceptance: a bad signature falls back to no featured row. Item ids are not filtered here;
 * the row is hidden and the caller renders the plain grid.
 */
export function featuredRow(result: ManifestResult): FeaturedRow {
  if (!result.ok) return { featured: [], collections: [], visible: false }
  const collections = result.manifest.collections.filter(
    (collection) => collection.items.length > 0,
  )
  const featured = result.manifest.featured
  return { featured, collections, visible: featured.length > 0 || collections.length > 0 }
}
