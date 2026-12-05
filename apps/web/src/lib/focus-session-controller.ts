/**
 * Web controller for the focus session lifecycle machine (AMB-2700,
 * 2701, 2500, 1600): bridges the pure core FocusSession to the page.
 *
 * Adapter-based like pack-import/audio-session: persistence and the
 * clock are injected, so the controller is unit-testable without jsdom.
 * The legacy /api/focus session (XP, economy) is untouched; the 5f
 * session record is written here when the draft keeps records
 * (AMB-900), and the note lands through the notes adapter (AMB-1601).
 */

import {
  FocusSession,
  buildWrapUpSummary,
  type SessionDraft,
  type SessionOutcome,
  type SessionTickEvent,
  type WrapUpSummary,
} from '@learning-hub/core/focus/session'
import type { type SessionInterruptionStats } from '@learning-hub/core/focus/session-record'

export interface FocusSessionControllerAdapters {
  /** Persists the finished session record (POST /api/sessions in the app). */
  saveRecord(outcome: SessionOutcome, extra?: FinishExtra): Promise<string | null>
  /** Saves the wrap-up note and returns its id (AMB-1601). */
  saveNote(text: string): Promise<string>
  /** Links the note to the session record (PATCH /api/sessions/[id]). */
  linkNote(recordId: string, noteId: string): Promise<void>
  now(): number
  /** Local date key for the record (viewer-local, AMB-902 rule 6). */
  localDateKey(): string
  newId(): string
}

/** Facts only the UI holds, added to the record when the session ends (slice 5k). */
export interface FinishExtra {
  /** Time-only interruption facts (AMB-2905). */
  interruptions?: SessionInterruptionStats
  /** Restored after a close or crash (AMB-2900 rule 7). */
  restored?: boolean
  /** Automatic pause was off, so interruptions were not tracked (AMB-2906 rule 7). */
  interruptionsUntracked?: boolean
  /** Notes written during the session, attached once the record exists (AMB-2600). */
  sessionNoteIds?: string[]
}

export interface FocusSessionController {
  readonly machine: FocusSession
  /** Tick the machine and return events for the UI to announce. */
  tick(): SessionTickEvent[]
  /** End the session, persist the record when kept, return the wrap-up. */
  finish(
    rating?: number,
    extra?: FinishExtra,
  ): Promise<{ outcome: SessionOutcome; wrapUp: WrapUpSummary; recordId: string | null }>
  /** Save a note from the wrap-up and link it to the record (AMB-1601). */
  saveWrapUpNote(recordId: string | null, text: string): Promise<void>
}

export function createFocusSessionController(
  draft: SessionDraft,
  todayFocusedSecondsBefore: number,
  adapters: FocusSessionControllerAdapters,
  /** A machine restored from a persisted snapshot (AMB-2900). */
  existing?: FocusSession,
): FocusSessionController {
  const machine = existing ?? new FocusSession(draft, adapters.now)
  return {
    machine,
    tick: () => machine.tick(),
    async finish(rating, extra) {
      const outcome = machine.end({
        id: adapters.newId(),
        localDate: adapters.localDateKey(),
        rating,
        interruptions: extra?.interruptions,
        restored: extra?.restored,
      })
      const recordId = outcome.record ? await adapters.saveRecord(outcome, extra) : null
      return {
        outcome,
        wrapUp: buildWrapUpSummary(outcome, draft, todayFocusedSecondsBefore),
        recordId,
      }
    },
    async saveWrapUpNote(recordId, text) {
      const trimmed = text.trim()
      // Skipping leaves no empty entry behind (AMB-1601 rule 4).
      if (trimmed === '') return
      const noteId = await adapters.saveNote(trimmed.slice(0, 500))
      if (recordId) await adapters.linkNote(recordId, noteId)
    },
  }
}
