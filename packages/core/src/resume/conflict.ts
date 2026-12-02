/**
 * Position conflicts across devices (spec 18.46 RSM-006 and RSM-008 case 6).
 *
 * Both positions are kept. The newest is the default, and a prompt appears only when the two are far
 * apart, so a device that is a page behind does not interrupt anyone.
 */

export interface DevicePosition {
  deviceId: string
  percent: number
  savedAt: number
}

/** Rule 3: a gap of this many points or more is worth asking about. */
export const FAR_APART = 20

export type PositionChoice =
  | { kind: 'single'; percent: number; deviceId: string }
  | { kind: 'newest'; percent: number; deviceId: string; behindDeviceId: string }
  | { kind: 'prompt'; options: DevicePosition[]; remembered: boolean }

/**
 * Rules 2, 3 and 4. A remembered choice for this document wins without a prompt.
 *
 * The gap is measured between the newest position and the one it would replace, not between the extremes
 * of every device: with three devices only the pair that matters is compared.
 */
export function choosePosition(
  positions: readonly DevicePosition[],
  rememberedDeviceId?: string,
): PositionChoice {
  if (positions.length === 0) throw new Error('choosePosition needs at least one position')
  const sorted = [...positions].sort((a, b) => b.savedAt - a.savedAt)
  const newest = sorted[0]!
  if (rememberedDeviceId) {
    const kept = sorted.find((p) => p.deviceId === rememberedDeviceId)
    if (kept) {
      return {
        kind: 'newest',
        percent: kept.percent,
        deviceId: kept.deviceId,
        behindDeviceId: newest.deviceId,
      }
    }
  }
  if (sorted.length === 1)
    return { kind: 'single', percent: newest.percent, deviceId: newest.deviceId }
  const behind = sorted[1]!
  if (Math.abs(newest.percent - behind.percent) >= FAR_APART) {
    return { kind: 'prompt', options: [newest, behind], remembered: false }
  }
  return {
    kind: 'newest',
    percent: newest.percent,
    deviceId: newest.deviceId,
    behindDeviceId: behind.deviceId,
  }
}

/** Rule 1: per device positions are stored separately, so nothing is overwritten by a merge. */
export function storePosition(
  store: readonly DevicePosition[],
  next: DevicePosition,
): DevicePosition[] {
  const others = store.filter((p) => p.deviceId !== next.deviceId)
  return [...others, next].sort((a, b) => b.savedAt - a.savedAt)
}
