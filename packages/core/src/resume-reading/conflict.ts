/**
 * RSM-006: two devices, two positions, and a prompt only when they are far apart.
 */
import { clampPercent, DEVICE_GAP_PROMPT, type ReadingPosition } from './types'

export interface PositionChoice {
  /** The position to open at when no prompt is needed. */
  position: ReadingPosition | null
  /** True when the devices are far apart and the reader must choose. */
  prompt: boolean
  /** Every device's position, newest first, for the dialog. */
  options: ReadingPosition[]
}

export function resolvePositions(
  positions: ReadingPosition[],
  remembered?: { docId: string; deviceId: string },
): PositionChoice {
  if (positions.length === 0) return { position: null, prompt: false, options: [] }
  // Newest first, and a tie keeps the order it came in rather than flipping.
  const options = [...positions].sort((a, b) =>
    a.updatedAt === b.updatedAt ? 0 : a.updatedAt < b.updatedAt ? 1 : -1,
  )
  const newest = options[0]!
  const furthest = options.reduce(
    (gap, position) =>
      Math.max(gap, Math.abs(clampPercent(position.percent) - clampPercent(newest.percent))),
    0,
  )
  // Rule 4: a remembered choice for this document opens there without asking again.
  if (remembered) {
    const rememberedPosition = options.find((p) => p.deviceId === remembered.deviceId)
    if (rememberedPosition) return { position: rememberedPosition, prompt: false, options }
  }
  if (furthest > DEVICE_GAP_PROMPT) return { position: newest, prompt: true, options }
  return { position: newest, prompt: false, options }
}
