/**
 * Two devices reading the same document (spec 18/46 RSM-006 and RSM-008 rules 6 and 7).
 *
 * Both positions are kept and the newest timestamp wins, because the last reader to move is the one whose
 * place matters. The exception is a newer position that is far behind an older one: that is two readers, or one
 * reader who jumped back on purpose, and the choice is theirs rather than something to decide silently. An
 * offline queue is collapsed before it reaches this function, so only the newest queued save is applied.
 */
import { FAR_AHEAD_PERCENT, clampPercent } from './basic'

export interface DevicePosition {
  deviceId: string
  /** 0 to 100. */
  percent: number
  /** ISO timestamp of the save. */
  updatedAt: string
}

export interface MergeResult {
  /** The position to open at. */
  percent: number
  /** True when the reader should choose rather than being moved. */
  prompt: boolean
  /** Which device's position was taken. */
  from: string
  /** The other position, for the prompt's second option. */
  other: { deviceId: string; percent: number } | null
}

/** Newest wins, unless the newer position is far behind the older one, which asks instead of jumping back. */
export function mergePositions(a: DevicePosition, b: DevicePosition): MergeResult {
  const [newer, older] = a.updatedAt.localeCompare(b.updatedAt) >= 0 ? [a, b] : [b, a]
  const newerPercent = clampPercent(newer.percent)
  const olderPercent = clampPercent(older.percent)
  const gap = olderPercent - newerPercent
  if (gap >= FAR_AHEAD_PERCENT) {
    return {
      percent: newerPercent,
      prompt: true,
      from: newer.deviceId,
      other: { deviceId: older.deviceId, percent: olderPercent },
    }
  }
  return { percent: newerPercent, prompt: false, from: newer.deviceId, other: null }
}

/** Three saves made offline become the newest one: the older two were superseded before they were sent. */
export function newestQueued<T extends { updatedAt: string }>(saves: readonly T[]): T | null {
  if (saves.length === 0) return null
  return saves.reduce((best, save) =>
    save.updatedAt.localeCompare(best.updatedAt) >= 0 ? save : best,
  )
}

/** A remembered choice per document, so the same prompt does not appear on every open. */
export function rememberChoice(
  choices: Readonly<Record<string, string>>,
  documentId: string,
  deviceId: string,
): Record<string, string> {
  return { ...choices, [documentId]: deviceId }
}

/** The choice remembered for a document, or null when there is none. */
export function rememberedChoice(
  choices: Readonly<Record<string, string>>,
  documentId: string,
): string | null {
  return choices[documentId] ?? null
}

export const POSITION_CHOICE_KEY = 'l6.reader.conflict.choice'

/** The outcome of comparing every device that has a position for one document. */
export type PositionChoice =
  | { kind: 'single'; percent: number; deviceId: string }
  | { kind: 'newest'; percent: number; deviceId: string; behindDeviceId: string }
  | { kind: 'prompt'; options: Array<{ deviceId: string; percent: number }>; remembered: boolean }

/**
 * Three or more devices. The newest position is the default and only the pair that matters is
 * compared - the newest and the one it would replace - so a third device that is a page behind does
 * not turn into a prompt. A choice the reader already made for this document wins without asking.
 */
export function choosePosition(
  positions: readonly DevicePosition[],
  rememberedDeviceId?: string | null,
): PositionChoice {
  if (positions.length === 0) throw new Error('choosePosition needs at least one position')
  const sorted = [...positions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const newest = sorted[0]!
  if (rememberedDeviceId) {
    const kept = sorted.find((position) => position.deviceId === rememberedDeviceId)
    if (kept) {
      return {
        kind: 'newest',
        percent: clampPercent(kept.percent),
        deviceId: kept.deviceId,
        behindDeviceId: newest.deviceId,
      }
    }
  }
  if (sorted.length === 1)
    return { kind: 'single', percent: clampPercent(newest.percent), deviceId: newest.deviceId }
  const behind = sorted[1]!
  const gap = Math.abs(clampPercent(newest.percent) - clampPercent(behind.percent))
  if (gap >= FAR_AHEAD_PERCENT) {
    return {
      kind: 'prompt',
      options: [
        { deviceId: newest.deviceId, percent: clampPercent(newest.percent) },
        { deviceId: behind.deviceId, percent: clampPercent(behind.percent) },
      ],
      remembered: false,
    }
  }
  return {
    kind: 'newest',
    percent: clampPercent(newest.percent),
    deviceId: newest.deviceId,
    behindDeviceId: behind.deviceId,
  }
}
