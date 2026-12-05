/**
 * @file audio-rights.ts
 * @description OI-AU1 (spec 23, original ideas): a rights and consent record
 * per clip, enforced at publish (AC-09).
 *
 * A voice identifies a person in a way a sentence usually does not, so every
 * clip carries a rights record and publishing is blocked unless the record
 * shows the permitted use being requested. The block names the missing field
 * rather than saying "not allowed". A speaker's release is separate from the
 * content license. A clip that fails the check still works privately, with a
 * visible private-only state. Every change is logged with who changed it and
 * when.
 *
 * The record describes terms; it does not clear them. Only the rights holder
 * can grant use. Pure, no I/O.
 */

export const AUDIO_USES = ['private', 'class', 'public'] as const
export type AudioUse = (typeof AUDIO_USES)[number]

export const SPEAKER_RELEASE_STATES = ['released', 'pending', 'none'] as const
export type SpeakerReleaseState = (typeof SPEAKER_RELEASE_STATES)[number]

export interface AudioRights {
  clipId: string
  /** Where the clip came from: 'own-recording', a podcast URL, a reader's name. */
  source: string
  /** The license or permission reference, or null when none is recorded. */
  licenseRef: string | null
  speakerRelease: SpeakerReleaseState
  allowedUses: AudioUse[]
  /** ISO instant after which the clip may not be published, or null. */
  expiresAt: string | null
  /** Who a takedown request goes to, or null when none is recorded. */
  takedownContact: string | null
}

export interface AudioRightsChange {
  clipId: string
  field: string
  oldValue: unknown
  newValue: unknown
  actor: string
  ts: string
}

/** The fields a publish block can name. */
export type AudioRightsMissingField =
  'speaker_release' | 'license_ref' | 'allowed_use' | 'expired' | 'takedown_contact'

export type AudioPublishVerdict =
  { allowed: true } | { allowed: false; missingField: AudioRightsMissingField; reason: string }

/**
 * The publish gate (AC-09). Private use is never blocked - a teacher is not
 * blocked from their own recordings. Class and public use need the full
 * record, and the block names exactly the field that is missing.
 */
export function checkAudioPublish(
  rights: AudioRights,
  use: AudioUse,
  now: Date,
): AudioPublishVerdict {
  if (use === 'private') return { allowed: true }
  if (rights.licenseRef === null) {
    return {
      allowed: false,
      missingField: 'license_ref',
      reason: 'no license or permission reference is recorded for this clip',
    }
  }
  if (rights.speakerRelease !== 'released') {
    return {
      allowed: false,
      missingField: 'speaker_release',
      reason: `the speaker release is ${rights.speakerRelease}, not released`,
    }
  }
  if (!rights.allowedUses.includes(use)) {
    return {
      allowed: false,
      missingField: 'allowed_use',
      reason: `the rights record does not permit ${use} use`,
    }
  }
  if (rights.expiresAt !== null && new Date(rights.expiresAt).getTime() <= now.getTime()) {
    return {
      allowed: false,
      missingField: 'expired',
      reason: `the permission expired at ${rights.expiresAt}`,
    }
  }
  if (rights.takedownContact === null) {
    return {
      allowed: false,
      missingField: 'takedown_contact',
      reason: 'no takedown contact is recorded for this clip',
    }
  }
  return { allowed: true }
}

export interface AudioPublishCheckResult {
  use: AudioUse
  /** Clips that may be published. */
  allowed: string[]
  /** Clips that may not, each with the field that blocks it. */
  blocked: { clipId: string; missingField: AudioRightsMissingField; reason: string }[]
}

/** The deck-level publish check: which clips block, and why per clip. */
export function audioPublishCheck(
  clips: readonly AudioRights[],
  use: AudioUse,
  now: Date,
): AudioPublishCheckResult {
  const allowed: string[] = []
  const blocked: AudioPublishCheckResult['blocked'] = []
  for (const clip of clips) {
    const verdict = checkAudioPublish(clip, use, now)
    if (verdict.allowed) allowed.push(clip.clipId)
    else
      blocked.push({
        clipId: clip.clipId,
        missingField: verdict.missingField,
        reason: verdict.reason,
      })
  }
  return { use, allowed, blocked }
}

/** True when the clip is usable for `use` at `now`; private always is. */
export function audioUseAllowed(rights: AudioRights, use: AudioUse, now: Date): boolean {
  return checkAudioPublish(rights, use, now).allowed
}

/**
 * The visible state of a clip that fails the publish check: usable privately,
 * labeled private-only so nobody mistakes it for shareable.
 */
export function audioClipVisibility(rights: AudioRights, now: Date): 'shareable' | 'private-only' {
  const classVerdict = checkAudioPublish(rights, 'class', now)
  const publicVerdict = checkAudioPublish(rights, 'public', now)
  return classVerdict.allowed || publicVerdict.allowed ? 'shareable' : 'private-only'
}

const TRACKED_FIELDS = [
  'source',
  'licenseRef',
  'speakerRelease',
  'allowedUses',
  'expiresAt',
  'takedownContact',
] as const

/**
 * Applies an edit to the record and returns the change entries, one per field
 * that actually changed, with the actor and the time. The log is evidence for
 * a later dispute, so it is append-only on the caller's side.
 */
export function updateAudioRights(
  rights: AudioRights,
  patch: Partial<Omit<AudioRights, 'clipId'>>,
  actor: string,
  ts: string,
): { rights: AudioRights; changes: AudioRightsChange[] } {
  const next: AudioRights = { ...rights, ...patch, clipId: rights.clipId }
  const changes: AudioRightsChange[] = []
  for (const field of TRACKED_FIELDS) {
    if (!(field in patch)) continue
    const oldValue = rights[field]
    const newValue = next[field]
    if (JSON.stringify(oldValue) === JSON.stringify(newValue)) continue
    changes.push({ clipId: rights.clipId, field, oldValue, newValue, actor, ts })
  }
  return { rights: next, changes }
}

/**
 * Renews an expiring clip without re-recording: a new expiry with the change
 * logged like any other edit.
 */
export function renewAudioRights(
  rights: AudioRights,
  newExpiresAt: string | null,
  actor: string,
  ts: string,
): { rights: AudioRights; changes: AudioRightsChange[] } {
  return updateAudioRights(rights, { expiresAt: newExpiresAt }, actor, ts)
}
