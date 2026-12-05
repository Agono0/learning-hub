/**
 * What the first reading remembers on this device, as one stored blob: the hint state, the
 * accessibility choice and whether the adjust prompt and the tour were shown (spec 18/49 WLC-002,
 * WLC-003, WLC-005, WLC-007). WLC-008: the first use flows are tested in tests/firstread.test.ts and
 * apps/web/tests/dom/reading-welcome.test.tsx.
 */
import { cleanA11y, type ReadingA11y } from './a11y'
import { cleanHints, type HintState } from './hints'
import type { TourState } from './tour'

export interface FirstReadState {
  v: 1
  hints: HintState
  a11y: ReadingA11y
  /** Time the first reading began, for the three minute prompt. */
  startedAt: number | null
  adjustPrompted: boolean
  tourFinished: boolean
}

export const FIRST_READ_KEY = 'reading.firstread'

export function emptyFirstRead(): FirstReadState {
  return {
    v: 1,
    hints: cleanHints(null),
    a11y: cleanA11y(null),
    startedAt: null,
    adjustPrompted: false,
    tourFinished: false,
  }
}

export function parseFirstRead(raw: string | null): FirstReadState {
  if (!raw) return emptyFirstRead()
  try {
    const p = JSON.parse(raw) as Partial<FirstReadState> | null
    if (!p || p.v !== 1) return emptyFirstRead()
    return {
      v: 1,
      hints: cleanHints(p.hints),
      a11y: cleanA11y(p.a11y),
      startedAt:
        typeof p.startedAt === 'number' && Number.isFinite(p.startedAt) ? p.startedAt : null,
      adjustPrompted: p.adjustPrompted === true,
      tourFinished: p.tourFinished === true,
    }
  } catch {
    return emptyFirstRead()
  }
}

export function serializeFirstRead(s: FirstReadState): string {
  return JSON.stringify(s)
}

export function withTour(s: FirstReadState, tour: TourState): FirstReadState {
  return tour.finished ? { ...s, tourFinished: true } : s
}
