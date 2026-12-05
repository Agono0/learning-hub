/**
 * Turns two stored versions of one listing into the diff the update rules read (AMB-3802), and
 * decides which installed packs may update now (AMB-3800) and what a withdrawn one may do (AMB-3803).
 */
import type { PackManifest } from '../packs'
import {
  reviewChange,
  type AllowedChangeKind,
  type ChangeVerdict,
  type PackVersionDiff,
} from '../pack-updates/change-rules'
import { decideUpdate, type UpdateDecision } from '../pack-updates/session-boundary'
import {
  fallbackForDisabledPack,
  withdrawalView,
  type WithdrawalState,
  type WithdrawalView,
} from '../pack-updates/withdrawal'

export type DataKind = 'audio' | 'artwork' | 'labels'

/** What a listing version declares about itself, kept next to its manifest. */
export interface StoredVersion {
  version: number
  kind: 'sound' | 'scene'
  author: string
  manifest: PackManifest
  peakDb: number
  maxTransientDb: number
  /** Loop points per file path, for the timing change kind. */
  loopPoints: Record<string, [number, number]>
}

const AUDIO = /\.(ogg|mp3|wav|flac|m4a|opus)$/i
const ART = /\.(png|jpe?g|webp|svg|gif|avif)$/i

/** The data classes a manifest carries, from its file extensions. */
export function dataKindsOf(manifest: PackManifest): DataKind[] {
  const kinds = new Set<DataKind>()
  for (const file of manifest.files) {
    if (AUDIO.test(file.path)) kinds.add('audio')
    else if (ART.test(file.path)) kinds.add('artwork')
    else kinds.add('labels')
  }
  return [...kinds].sort()
}

/** The single licence string for the listing: the distinct file licences, sorted and joined. */
export function licenseOf(manifest: PackManifest): string {
  return [...new Set(manifest.files.map((f) => f.license))].sort().join(' + ')
}

const hashByPath = (m: PackManifest) => new Map(m.files.map((f) => [f.path, f.sha256]))

/** Builds the diff between the version on the listing and the one submitted. */
export function diffVersions(before: StoredVersion, after: StoredVersion): PackVersionDiff {
  const beforeHash = hashByPath(before.manifest)
  const afterHash = hashByPath(after.manifest)
  const samePaths =
    [...beforeHash.keys()].sort().join('\u0000') === [...afterHash.keys()].sort().join('\u0000')
  const changed: AllowedChangeKind[] = []
  if ([...afterHash].some(([path, sha]) => beforeHash.get(path) !== sha)) {
    const artwork = [...afterHash].some(
      ([path, sha]) => beforeHash.get(path) !== sha && ART.test(path),
    )
    const audio = [...afterHash].some(
      ([path, sha]) => beforeHash.get(path) !== sha && !ART.test(path),
    )
    if (audio) changed.push('audio')
    if (artwork) changed.push('artwork')
  }
  if (
    before.manifest.name !== after.manifest.name ||
    before.manifest.description !== after.manifest.description
  ) {
    changed.push('labels')
  }
  if (JSON.stringify(before.loopPoints) !== JSON.stringify(after.loopPoints)) changed.push('timing')
  return {
    changed,
    kindBefore: before.kind,
    kindAfter: after.kind,
    dataKindsBefore: dataKindsOf(before.manifest),
    dataKindsAfter: dataKindsOf(after.manifest),
    licenseBefore: licenseOf(before.manifest),
    licenseAfter: licenseOf(after.manifest),
    authorBefore: before.author,
    authorAfter: after.author,
    peakDbBefore: before.peakDb,
    peakDbAfter: after.peakDb,
    addsSuddenSound: after.maxTransientDb > before.maxTransientDb,
    structuralChange: !samePaths,
  }
}

/** The verdict on a new version of an existing listing, with the note the details show. */
export function reviewUpdate(before: StoredVersion, after: StoredVersion): ChangeVerdict {
  return reviewChange(diffVersions(before, after))
}

export interface InstalledPackState {
  packId: string
  installedVersion: number
  heldVersion?: number
  pinnedVersion: number | null
}

export interface ListingAvailability {
  packId: string
  state: WithdrawalState
  currentVersion: number
}

export interface PackUpdateRow {
  packId: string
  decision: UpdateDecision
  withdrawal: WithdrawalView
  /** `minimal_scene` when a safety withdrawal disabled the pack. */
  fallback: 'minimal_scene' | null
}

/**
 * For each installed pack: whether it updates now, and what its withdrawal state lets it do. A pack
 * the marketplace no longer lists is reported as withdrawn, so the device keeps playing it and says
 * its future (AMB-3803 rule 1).
 */
export function updateRows(input: {
  installed: readonly InstalledPackState[]
  listings: readonly ListingAvailability[]
  trigger: string
  sessionRunning: boolean
  appStartedSinceWithdrawal: boolean
}): PackUpdateRow[] {
  return input.installed.map((pack) => {
    const listing = input.listings.find((l) => l.packId === pack.packId)
    const state: WithdrawalState = listing?.state ?? 'withdrawn'
    const withdrawal = withdrawalView(
      { packId: pack.packId, state, installed: true },
      input.appStartedSinceWithdrawal,
    )
    const available = state === 'available' && listing ? listing.currentVersion : null
    const decision = decideUpdate({
      state: {
        packId: pack.packId,
        installedVersion: pack.installedVersion,
        availableVersion: available,
        heldVersion: pack.heldVersion,
      },
      trigger: input.trigger,
      sessionRunning: input.sessionRunning,
      pinnedVersion: pack.pinnedVersion,
    })
    return {
      packId: pack.packId,
      decision,
      withdrawal,
      fallback: fallbackForDisabledPack(withdrawal),
    }
  })
}
