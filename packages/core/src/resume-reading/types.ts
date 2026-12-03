/**
 * Resume and reading history (spec area 46, RSM-001 to RSM-008).
 *
 * AS-BUILT: the reader stored a percentage and nothing else, so an edited
 * document resumed in the wrong place and a second device silently overwrote the
 * first. A position here is a percentage plus an anchor: the anchor is the truth,
 * the percentage is the fallback, and a fallback is always labelled as one.
 */
import type { TextAnchor } from '../anchors'

export interface ReadingPosition {
  docId: string
  deviceId: string
  /** 0 to 100. */
  percent: number
  anchor?: TextAnchor
  updatedAt: string
}

/** RSM-006 rule 3: devices further apart than this ask instead of jumping. */
export const DEVICE_GAP_PROMPT = 20
/** RSM-001 rule 6: a position saves after this much quiet, not on every scroll. */
export const SAVE_IDLE_MS = 2000
/** RSM-005 rule 1: the optional auto finish line. */
export const FINISH_PERCENT = 98

export function clampPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.min(100, Math.max(0, percent))
}
