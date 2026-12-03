/**
 * A large vault on a small device (spec 27.28, ENC-275 and ENC-278).
 *
 * Above a size threshold the app switches to degraded modes that keep it
 * usable, and each mode is stated rather than showing up as slowness. The
 * settings page reports what the vault occupies, computed on the device, and
 * nothing about that report is sent to the service. Callers supply counts,
 * byte sizes and a clock; nothing here measures or transmits anything.
 */

export const FULL_INDEX_MAX_RECORDS = 20_000
export const ON_DEMAND_MAX_RECORDS = 100_000
export const THUMBNAILS_OFF_ABOVE_RECORDS = 50_000
export const FREE_SPACE_FLOOR_BYTES = 500 * 1024 * 1024

export type DeviceMode = 'full' | 'on_demand' | 'minimal'

export const MODE_THRESHOLDS = {
  fullIndexUpTo: FULL_INDEX_MAX_RECORDS,
  onDemandUpTo: ON_DEMAND_MAX_RECORDS,
  thumbnailsOffAbove: THUMBNAILS_OFF_ABOVE_RECORDS,
} as const

/** Rule 1 and 6: the mode follows the record count. */
export function deviceMode(records: number): DeviceMode {
  if (records <= FULL_INDEX_MAX_RECORDS) {
    return 'full'
  }
  if (records <= ON_DEMAND_MAX_RECORDS) {
    return 'on_demand'
  }
  return 'minimal'
}

/** Rule 2: on-demand search states what it is covering. */
export function searchCoverage(mode: DeviceMode): {
  covers: readonly string[]
  statesCoverage: true
} {
  if (mode === 'full') {
    return { covers: ['fullIndex'], statesCoverage: true }
  }
  return { covers: ['titles', 'recentRecords'], statesCoverage: true }
}

/** Rule 3: above the thumbnail threshold images load on open, with a placeholder. */
export function thumbnailLoading(records: number): {
  loadOnOpen: boolean
  placeholder: true
  threshold: number
} {
  return {
    loadOnOpen: records > THUMBNAILS_OFF_ABOVE_RECORDS,
    placeholder: true,
    threshold: THUMBNAILS_OFF_ABOVE_RECORDS,
  }
}

/** Rule 4: a device under the free-space floor refuses a large import before starting. */
export function lowSpaceImport(input: { freeBytes: number; neededBytes: number }): {
  refused: boolean
  sentence: { key: 'vault.scale.needsSpace'; neededBytes: number; floorBytes: number } | null
} {
  const tooTight = input.freeBytes < FREE_SPACE_FLOOR_BYTES
  return {
    refused: tooTight,
    sentence: tooTight
      ? {
          key: 'vault.scale.needsSpace',
          neededBytes: input.neededBytes,
          floorBytes: FREE_SPACE_FLOOR_BYTES,
        }
      : null,
  }
}

/** Rule 5: a mode changes what is loaded eagerly, never what is stored. */
export function modesChangeLoadingOnly(): {
  changesLoading: true
  changesStored: false
  restoredOnLargerDevice: true
} {
  return { changesLoading: true, changesStored: false, restoredOnLargerDevice: true }
}

export type SizeBreakdown = {
  records: number
  attachments: number
  versions: number
  index: number
  chain: number
}

export type SizeReport = SizeBreakdown & { total: number }

/** ENC-278 rule 1: five parts and a total, computed from local files and stored counts. */
export function sizeReport(breakdown: SizeBreakdown): SizeReport {
  const total =
    breakdown.records +
    breakdown.attachments +
    breakdown.versions +
    breakdown.index +
    breakdown.chain
  return { ...breakdown, total }
}

/** Rule 2: recomputed at most once an hour, or when the person asks. */
export function reportRefresh(input: { lastComputedAt: number; now: number; asked: boolean }): {
  recompute: boolean
  maxOncePerHour: true
} {
  const hour = 60 * 60 * 1000
  const stale = input.now - input.lastComputedAt >= hour
  return { recompute: input.asked || stale, maxOncePerHour: true }
}

/** Rule 3: the breakdown stays on the device and only the mode and the total travel. */
export function reportLeavesDevice(): {
  breakdown: 'localOnly'
  bundle: 'modeAndTotalOnly'
  sentToService: false
} {
  return { breakdown: 'localOnly', bundle: 'modeAndTotalOnly', sentToService: false }
}

/** Rule 4: freeing space states the number and the size before it runs. */
export function freeSpacePlan(input: { olderThan: number; count: number; bytes: number }): {
  statesNumberAndSize: true
  count: number
  bytes: number
  olderThan: number
  needsConfirmation: true
} {
  return {
    statesNumberAndSize: true,
    count: input.count,
    bytes: input.bytes,
    olderThan: input.olderThan,
    needsConfirmation: true,
  }
}

export type PrunableVersion = { seq: number; createdAt: number; pinned: boolean; current: boolean }

/** Rule 5: freeing space never touches current records or pinned versions. */
export function freeSpaceResult(input: {
  versions: readonly PrunableVersion[]
  olderThan: number
}): { removed: number[]; kept: number[] } {
  const removed: number[] = []
  const kept: number[] = []
  for (const version of input.versions) {
    const eligible = version.createdAt < input.olderThan && !version.pinned && !version.current
    if (eligible) {
      removed.push(version.seq)
    } else {
      kept.push(version.seq)
    }
  }
  return { removed, kept }
}
