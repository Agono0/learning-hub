/**
 * CNV-008: a degraded capture always keeps its cleaned source, a lossy one keeps it only when the
 * user enabled that, the snapshot is capped and expires in thirty days, and an edited item is never
 * re-converted (spec 17.09).
 */
import type { ConversionState } from './loss'

export const SNAPSHOT_MAX_BYTES = 8 * 1024 * 1024
export const SNAPSHOT_TTL_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

const encoder = new TextEncoder()

/** Rule 1: degraded always, lossy only with the setting on, clean never. */
export function snapshotPolicy(
  state: ConversionState,
  settingEnabled: boolean,
): { keep: boolean; reason: string | null } {
  if (state === 'degraded') return { keep: true, reason: 'degraded' }
  if (state === 'lossy' && settingEnabled) return { keep: true, reason: 'setting' }
  return { keep: false, reason: null }
}

/** Rule 2: the snapshot is the cleaned HTML, capped at 8 MB. */
export function snapshotCapped(html: string): { html: string; truncated: boolean } {
  const bytes = encoder.encode(html)
  if (bytes.length <= SNAPSHOT_MAX_BYTES) return { html, truncated: false }
  const decoder = new TextDecoder()
  return { html: decoder.decode(bytes.slice(0, SNAPSHOT_MAX_BYTES)), truncated: true }
}

/** Rule 3: thirty days from the capture. */
export function snapshotExpires(keptAt: number): number {
  return keptAt + SNAPSHOT_TTL_DAYS * DAY_MS
}

export interface ReconvertInput {
  snapshotExists: boolean
  expiresAt: number | null
  userEdited: boolean
  now: number
}

/** Rules 5 and 6: no snapshot means no offer, and an edited item is refused with its reason. */
export function reconvertAllowed(input: ReconvertInput): {
  allowed: boolean
  reason: string | null
  template: string | null
} {
  if (!input.snapshotExists) {
    return { allowed: false, reason: 'no_snapshot', template: 'capture.conversion.snapshotGone' }
  }
  if (input.expiresAt !== null && input.now >= input.expiresAt) {
    return { allowed: false, reason: 'expired', template: 'capture.conversion.snapshotGone' }
  }
  if (input.userEdited) {
    return { allowed: false, reason: 'edited', template: 'capture.conversion.editedRefused' }
  }
  return { allowed: true, reason: null, template: null }
}

/** Rule 4: the new text replaces the body and the old text stays as a revision. */
export function reconvertResult(
  oldText: string,
  newText: string,
  revisions: readonly string[],
): { text: string; revisions: string[]; template: string } {
  return {
    text: newText,
    revisions: [...revisions, oldText],
    template: 'capture.conversion.reconverted',
  }
}

/** Rule 7: the snapshot travels in an export only when source files are asked for. */
export function snapshotInExport(includeSource: boolean): boolean {
  return includeSource
}
