/**
 * Sound packs: optional recorded-loop packs with manifests, licensing,
 * verified downloads and clean removal (AMB-102, AMB-1904..1906).
 *
 * A pack is a set of recorded loops that can replace the built-in
 * synthesized generator for a channel. Packs are off by default, verified
 * by SHA-256 before use, and removable; removal returns affected channels
 * to the synthesized equivalent (AMB-102 rule 4). For backgrounds the
 * fallback is the theme gradient (AMB-1906 rule 2: silence/gradient, never
 * a different pack) - the two rules reconcile because the synthesized
 * generator is built-in, not another pack.
 *
 * This module is runtime-neutral: hashing uses the global WebCrypto
 * `crypto.subtle` available in browsers and Node >= 20.
 */

import type { MixerChannel, MixerState } from './mixer'
import { SOUND_GENERATORS } from './generators'

/** Licences allowed for bundled or imported audio (AMB-1905 rule 1). */
export const ALLOWED_PACK_LICENSES = ['public-domain', 'CC0', 'CC-BY', 'CC-BY-SA'] as const
export type PackLicense = (typeof ALLOWED_PACK_LICENSES)[number]

/** A pack zip must stay under 8 MB (AMB-1904 rule 1). */
export const PACK_MAX_BYTES = 8 * 1024 * 1024

/**
 * Cap on how many bytes an archive may inflate to (4x the archive cap).
 *
 * The archive cap alone does not bound memory: deflate expands about 1000:1,
 * so an 8 MB archive can declare gigabytes. Pack audio is already compressed
 * (ogg/mp3) or barely compressible (wav), so 4x leaves ample headroom for a
 * legitimate pack while refusing a bomb instead of buffering it.
 */
export const PACK_MAX_UNCOMPRESSED_BYTES = PACK_MAX_BYTES * 4

export interface PackFileEntry {
  /** Path inside the pack archive, e.g. "rain/loop.ogg". */
  path: string
  /** File size in bytes. */
  bytes: number
  /** Expected SHA-256 of the file contents, lowercase hex. */
  sha256: string
  /** Licence for THIS file; a pack with any missing licence is refused (AMB-102 rule 1). */
  license: PackLicense
  /** Source URL where the file was obtained, when known. */
  source?: string
  /** Credit line, required when the licence requires attribution. */
  credit?: string
}

export interface PackManifest {
  /** Stable pack id, kebab-case. */
  id: string
  /** Pack content version; a higher version replaces the installed files. */
  version: number
  name: string
  description?: string
  /** Author shown on the pack card for imported packs (AMB-1904 rule 3). */
  author?: string
  /** Every audio file in the pack. */
  files: PackFileEntry[]
}

/** Local install record (AMB-102 data: audio_packs(id, version, bytes, license, installed_at)). */
export interface InstalledPackRecord {
  id: string
  version: number
  /** Total bytes the pack occupies. */
  bytes: number
  /** Distinct licences used by the pack's files, for the pack card. */
  licenses: PackLicense[]
  installedAt: string
  /** Imported packs show author/licence and never upload (AMB-1904 rules 3 and 5). */
  imported: boolean
  /** Author from the manifest, shown on imported pack cards (AMB-1904 rule 3). */
  author?: string
}

export type ManifestValidation =
  { ok: true; manifest: PackManifest } | { ok: false; errors: string[] }

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
const SHA256_HEX = /^[0-9a-f]{64}$/

/**
 * Validates a parsed manifest. Refuses (with reasons) when any file lacks a
 * licence, uses a disallowed licence, misses its hash, or when the pack id
 * or shape is wrong (AMB-102 rule 1, AMB-1904 rules 2 and 4, AMB-1905 rule 2).
 */
export function validatePackManifest(data: unknown): ManifestValidation {
  const errors: string[] = []
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, errors: ['manifest must be an object'] }
  }
  const m = data as Record<string, unknown>
  if (typeof m.id !== 'string' || !KEBAB.test(m.id)) errors.push('id must be kebab-case')
  if (typeof m.version !== 'number' || !Number.isInteger(m.version) || m.version < 1) {
    errors.push('version must be a positive integer')
  }
  if (typeof m.name !== 'string' || m.name.trim() === '') errors.push('name is required')
  if (!Array.isArray(m.files) || m.files.length === 0) {
    errors.push('files must be a non-empty array')
    return { ok: false, errors }
  }
  let totalBytes = 0
  const seenPaths = new Set<string>()
  ;(m.files as unknown[]).forEach((f, i) => {
    const where = `files[${i}]`
    if (typeof f !== 'object' || f === null) {
      errors.push(`${where}: must be an object`)
      return
    }
    const file = f as Record<string, unknown>
    if (typeof file.path !== 'string' || file.path.trim() === '' || file.path.includes('..')) {
      errors.push(`${where}: path is required and must not traverse`)
    } else if (seenPaths.has(file.path)) {
      errors.push(`${where}: duplicate path ${file.path}`)
    } else {
      seenPaths.add(file.path as string)
    }
    if (typeof file.bytes !== 'number' || !Number.isFinite(file.bytes) || file.bytes <= 0) {
      errors.push(`${where}: bytes must be a positive number`)
    } else {
      totalBytes += file.bytes
    }
    if (typeof file.sha256 !== 'string' || !SHA256_HEX.test(file.sha256)) {
      errors.push(`${where}: sha256 must be 64 lowercase hex chars`)
    }
    if (
      typeof file.license !== 'string' ||
      !(ALLOWED_PACK_LICENSES as readonly string[]).includes(file.license)
    ) {
      errors.push(
        `${where}: license is required and must be one of ${ALLOWED_PACK_LICENSES.join(', ')}`,
      )
    } else if (licenseRequiresCredit(file.license as PackLicense)) {
      if (typeof file.credit !== 'string' || file.credit.trim() === '') {
        errors.push(`${where}: credit is required for licence ${file.license}`)
      }
    }
  })
  if (totalBytes > PACK_MAX_BYTES) {
    errors.push(`pack total ${totalBytes} bytes exceeds the ${PACK_MAX_BYTES} byte limit`)
  }
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, manifest: data as PackManifest }
}

/** Licences that require visible credit (AMB-1905 rule 3). */
export function licenseRequiresCredit(license: PackLicense): boolean {
  return license === 'CC-BY' || license === 'CC-BY-SA'
}

/**
 * Verifies one downloaded file against its manifest hash (AMB-102 rule 2).
 * Callers delete the partial file when this returns false.
 */
export async function verifyPackFile(
  contents: ArrayBuffer | Uint8Array,
  expectedSha256: string,
): Promise<boolean> {
  const buf = contents instanceof Uint8Array ? contents : new Uint8Array(contents)
  const digest = await crypto.subtle.digest('SHA-256', buf.slice().buffer as ArrayBuffer)
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return hex === expectedSha256.toLowerCase()
}

/** Builds the local install record for a validated manifest. */
export function installRecordFor(
  manifest: PackManifest,
  installedAt: string,
  imported: boolean,
): InstalledPackRecord {
  return {
    id: manifest.id,
    version: manifest.version,
    bytes: manifest.files.reduce((sum, f) => sum + f.bytes, 0),
    licenses: [...new Set(manifest.files.map((f) => f.license))],
    installedAt,
    imported,
    author: manifest.author,
  }
}

export interface PackStorageSummary {
  totalBytes: number
  packs: { id: string; bytes: number }[]
}

/** Per-pack storage breakdown for storage settings (AMB-102 rule 6). */
export function packStorageSummary(installed: readonly InstalledPackRecord[]): PackStorageSummary {
  return {
    totalBytes: installed.reduce((sum, p) => sum + p.bytes, 0),
    packs: installed.map((p) => ({ id: p.id, bytes: p.bytes })),
  }
}

/**
 * Channel provenance: where a channel's audio comes from. Absent means the
 * built-in synthesized generator (the default for every channel today).
 */
export type ChannelSource = { kind: 'pack'; packId: string; path: string }

/**
 * Pack ids a mixer state depends on (AMB-102 rule 5 / AMB-041): shared
 * scenes list these as requirements on import and can never force an
 * install.
 */
export function mixerPackRequirements(
  channels: readonly (MixerChannel & { source?: ChannelSource })[],
): string[] {
  return [
    ...new Set(channels.filter((c) => c.source?.kind === 'pack').map((c) => c.source!.packId)),
  ]
}

export interface PackRemovalFallback {
  /** Channels with the removed pack replaced by the synthesized equivalent. */
  channels: MixerChannel[]
  /** Sound ids that fell back, for the removal notice (AMB-102 rule 4). */
  replacedSounds: string[]
}

/**
 * Returns the mixer state after removing a pack: every channel that used
 * the pack goes back to its synthesized generator (same sound id, volume,
 * pan and on state kept). Channels whose sound has no synthesized
 * equivalent are switched off rather than left silent-but-on.
 */
/** Mixer state whose channels may carry pack provenance. */
export interface SourcedMixerState extends Omit<MixerState, 'channels'> {
  channels: (MixerChannel & { source?: ChannelSource })[]
}

export function fallbackMixerForPackRemoval(
  state: SourcedMixerState,
  packId: string,
): PackRemovalFallback {
  const replaced: string[] = []
  const channels = state.channels.map((c) => {
    if (c.source?.kind !== 'pack' || c.source.packId !== packId) {
      const { source: _drop, ...rest } = c
      return rest
    }
    replaced.push(c.sound)
    const { source: _drop, ...rest } = c
    // No synthesized generator for this sound: switch the channel off so
    // removal never leaves a channel that plays nothing (AMB-1906 rule 2).
    if (!SOUND_GENERATORS.some((g) => g.id === c.sound)) return { ...rest, on: false }
    return rest
  })
  return { channels, replacedSounds: replaced }
}
