/**
 * Offline exam packs (spec 24/07 ARE-086 to ARE-091).
 *
 * A pack is a downloaded, self-contained copy of an assembled exam: the sealed
 * paper (answer key included, it is the offline grader's input), the profile
 * config it was built under, and the download-time facts integrity reporting
 * needs. A pack runs its downloaded version forever; it never silently adopts
 * a newer profile (ARE-090 rule 1).
 */
import type { ExamPaper } from '../exam-profiles/paper'
import type { ExamProfileConfig } from '../exam-profiles/types'

/** Lifecycle of a pack on one device (ARE-088 rule 4). */
export type ExamPackState = 'downloaded' | 'started' | 'synced' | 'expired'

export interface ExamPack {
  id: number
  profileId: number
  /** The profile version this pack runs under, forever (ARE-090 rule 1). */
  profileVersion: number
  seed: number
  /** The sealed assembly: questions WITH the answer key for offline grading. */
  paper: ExamPaper
  configSnapshot: ExamProfileConfig
  downloadedAt: string
  /** Start-by instant (ISO); after it the pack offers refresh, never a dead start. */
  expiresAt: string
  state: ExamPackState
  /** Byte size of the sealed paper plus config, shown before download (ARE-086 rule 5). */
  sizeBytes: number
  /** Device clock skew recorded at download (ARE-089 rule 1), server minus device ms. */
  clockSkewMs: number
  startedAt: string | null
  syncedAt: string | null
}

/** A pack row for lists: everything except the sealed paper. */
export type ExamPackSummary = Omit<ExamPack, 'paper'> & {
  /** True when the profile has moved past the pack's version (ARE-090 rule 2). */
  stale: boolean
}
