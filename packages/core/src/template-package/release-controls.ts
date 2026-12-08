/**
 * Creator controls after publishing (VTB-540). A creator can correct a release without reaching
 * into anyone's device: withdraw hides it from new installs and new updates while copies that
 * already applied it keep it (rule 1); yank marks a release unsafe, so devices that have not
 * applied it do not, and devices that did get a notice with the reason and an offer to roll back
 * (rule 2). Pausing a channel says only "creator paused updates" (rule 4). Insights are counts the
 * host already keeps, per version and never per learner (rule 3).
 */
export type ReleaseStatus = 'live' | 'withdrawn' | 'yanked'

export interface ReleaseState {
  version: string
  status: ReleaseStatus
  /** Why it was yanked; required for a yank, shown to the learner with the notice. */
  reason?: string
  at?: number
}

export type YankResult =
  | { ok: true; state: ReleaseState }
  | { ok: false; code: 'reason-required' | 'reason-too-long'; message: string }

export const REASON_MAX = 300

export function liveRelease(version: string): ReleaseState {
  return { version, status: 'live' }
}

/** Rule 1: withdrawn releases stay in every copy that already applied them. */
export function withdraw(state: ReleaseState, at: number): ReleaseState {
  if (state.status !== 'live') return state
  return { ...state, status: 'withdrawn', at }
}

/** Rule 2: a yank needs a reason the learner can read. */
export function yank(state: ReleaseState, reason: string, at: number): YankResult {
  const text = reason.trim()
  if (text.length === 0)
    return { ok: false, code: 'reason-required', message: 'a yank needs a reason for the learner' }
  if (text.length > REASON_MAX)
    return {
      ok: false,
      code: 'reason-too-long',
      message: `a reason allows ${REASON_MAX} characters`,
    }
  return { ok: true, state: { ...state, status: 'yanked', reason: text, at } }
}

/** Rule 1: hidden from new installs and from the next update. */
export function visibleToNewInstalls(state: ReleaseState): boolean {
  return state.status === 'live'
}

/** Rule 2: a device that has not applied it will not. */
export function mayApply(state: ReleaseState): boolean {
  return state.status === 'live'
}

export type AppliedNotice = { code: 'yanked' | 'withdrawn'; reason: string | null }

/** What a device that already applied the release shows, if anything. */
export function appliedNotice(state: ReleaseState): AppliedNotice | null {
  if (state.status === 'yanked') return { code: 'yanked', reason: state.reason ?? null }
  if (state.status === 'withdrawn') return { code: 'withdrawn', reason: null }
  return null
}

export interface ChannelState {
  paused: boolean
  pausedAt?: number
}

export const LIVE_CHANNEL: ChannelState = { paused: false }

/** Rule 4: a paused channel says only that the creator paused updates. */
export function pauseChannel(state: ChannelState, at: number): ChannelState {
  return state.paused ? state : { paused: true, pausedAt: at }
}

export function resumeChannel(state: ChannelState): ChannelState {
  return state.paused ? { paused: false } : state
}

export function channelBlocksUpdates(state: ChannelState): boolean {
  return state.paused
}

/** Rule 3: counts per version, never per learner. A row that names a learner is refused. */
export interface VersionInsight {
  version: string
  manifestFetches: number
  downloads: number
}

export interface InsightInput {
  version: string
  manifestFetches?: number
  downloads?: number
  /** A host that records learners would send one of these; it is refused, not read. */
  learnerId?: string
  installId?: string
  deviceId?: string
}

export interface CreatorInsights {
  perVersion: VersionInsight[]
  totals: { manifestFetches: number; downloads: number }
  /** True when an input row carried a per-learner field and was dropped. */
  refusedPerLearner: boolean
}

const n = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0

export function creatorInsights(rows: readonly InsightInput[]): CreatorInsights {
  const byVersion = new Map<string, VersionInsight>()
  let refusedPerLearner = false
  for (const row of rows) {
    if (row.learnerId !== undefined || row.installId !== undefined || row.deviceId !== undefined) {
      refusedPerLearner = true
      continue
    }
    const version = String(row.version ?? '').trim()
    if (!version) continue
    const current = byVersion.get(version) ?? { version, manifestFetches: 0, downloads: 0 }
    current.manifestFetches += n(row.manifestFetches)
    current.downloads += n(row.downloads)
    byVersion.set(version, current)
  }
  const perVersion = [...byVersion.values()].sort((a, b) => (a.version < b.version ? -1 : 1))
  return {
    perVersion,
    totals: {
      manifestFetches: perVersion.reduce((s, v) => s + v.manifestFetches, 0),
      downloads: perVersion.reduce((s, v) => s + v.downloads, 0),
    },
    refusedPerLearner,
  }
}

/** Rule 5: a beta channel is a separate channel id, so nothing here mixes it with stable. */
export function betaChannelId(stableId: string): string {
  return `${stableId}-beta`
}

export function isBetaVersion(version: string): boolean {
  return /-(?:alpha|beta|rc)(?:\.\d+)?$/.test(version.trim())
}
