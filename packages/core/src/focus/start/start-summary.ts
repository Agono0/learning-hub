/**
 * The start screen summary (spec 08 file 27, AMB-2700). One screen states
 * length, scene, sound, break rhythm and what will be recorded, and every line
 * can be edited in place. Pure data: the page renders these lines.
 */
import type { SessionDraft } from '../session'

export type SummaryLineId = 'length' | 'scene' | 'sound' | 'breaks' | 'records'

export interface SummaryLine {
  id: SummaryLineId
  label: string
  value: string
  /** Rule 2: every line is editable in place. */
  editable: true
}

export interface SoundChoice {
  name: string
  volumePct: number
}

/** Rule 1: the five lines, always in this order. */
export const SUMMARY_LINE_ORDER: SummaryLineId[] = ['length', 'scene', 'sound', 'breaks', 'records']

/** Rule 1: the break rhythm in one line. */
export function breakRhythmText(intervalMin: number, lengthMin: number | null): string {
  if (intervalMin <= 0) return 'No breaks'
  if (lengthMin === null) return `A break every ${intervalMin} min, open ended`
  return `A break every ${intervalMin} min for ${lengthMin} min`
}

/**
 * Rule 7: plain words about records, never the word tracking, and the line
 * says exactly what is kept.
 */
export function recordsText(keepRecords: boolean): string {
  return keepRecords
    ? 'The session and any note you write are kept in your record.'
    : 'This session is not kept: no record and no note.'
}

export function summaryLines(draft: SessionDraft, sound: SoundChoice | null): SummaryLine[] {
  const soundValue = sound ? `${sound.name} at ${sound.volumePct}%` : 'No sound'
  const values: Record<SummaryLineId, string> = {
    length: `${draft.plannedMinutes} min`,
    scene: draft.sceneName ?? 'No scene',
    sound: soundValue,
    breaks: breakRhythmText(draft.breakIntervalMin, draft.breakLengthMin),
    records: recordsText(draft.keepRecords),
  }
  const labels: Record<SummaryLineId, string> = {
    length: 'Length',
    scene: 'Scene',
    sound: 'Sound',
    breaks: 'Breaks',
    records: 'Record',
  }
  return SUMMARY_LINE_ORDER.map((id) => ({
    id,
    label: labels[id],
    value: values[id],
    editable: true as const,
  }))
}

/** Rule 4: an edit applies to this session only unless it is saved as the default. */
export interface EditScope {
  sessionOnly: boolean
}

export function editScope(saveAsDefault: boolean): EditScope {
  return { sessionOnly: !saveAsDefault }
}

/** Rule 5: the start action is the first focusable control on the screen. */
export const START_IS_FIRST_FOCUSABLE = true

/** Rule 6: nothing here starts a session on its own, on a timer or on a wake. */
export function autoStartAllowed(): false {
  return false
}
