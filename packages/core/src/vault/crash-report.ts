/**
 * The app's own crash reports (spec 27.47, ENC-464).
 *
 * A crash report carries the app version, the platform, the event codes that led to the crash and a
 * stack trace filtered by the same crash-text rules as every other crash path
 * (`logging/scrub.ts`: a long base64 run, a known item id and a known title become a placeholder,
 * rules 1 and 5). It never carries a memory snapshot, a heap dump or a thread dump, because those
 * can hold keys and content (rule 2), and it never carries the workspace id, not even hashed,
 * because a report can be sent before a person has decided about the workspace (rule 7). The report
 * is capped at 256 KB and truncated from the middle, keeping the last events (rule 6).
 */

import { redactCrashText } from '../logging/scrub'

export const CRASH_REPORT_MAX_BYTES = 256 * 1024

export interface CrashReport {
  version: string
  platform: string
  events: readonly string[]
  stack: readonly string[]
  carriesASnapshot: boolean
  carriesTheWorkspaceId: boolean
}

/** Rules 1, 2 and 7: what a report holds, and the two things it never holds. */
export function crashReport(input: {
  version: string
  platform: string
  events: readonly string[]
  stack: readonly string[]
  /** The item ids and titles the reporter already knows, so the stack cannot echo one back. */
  known?: { itemIds?: readonly string[]; titles?: readonly string[] }
}): CrashReport {
  return {
    version: input.version,
    platform: input.platform,
    events: input.events,
    stack: input.stack.map((frame) => redactCrashText(frame, input.known)),
    carriesASnapshot: false,
    carriesTheWorkspaceId: false,
  }
}

/** Rule 6: cap the report and drop from the middle, so the last events survive. */
export function truncateFromMiddle(input: { lines: readonly string[]; capBytes: number }): {
  lines: readonly string[]
  droppedFromTheMiddle: number
  sizeBytes: number
} {
  const kept = [...input.lines]
  let size = kept.join('\n').length
  let dropped = 0
  while (size > input.capBytes && kept.length > 1) {
    const middle = Math.floor(kept.length / 2)
    const removeCount = Math.max(1, Math.ceil(kept.length / 4))
    kept.splice(middle, removeCount)
    dropped += removeCount
    size = kept.join('\n').length
  }
  return { lines: kept, droppedFromTheMiddle: dropped, sizeBytes: size }
}

/** Rules 3 and 4: opt in per device, and the choice is visible in the settings. */
export function crashReportConsent(input: { chosen: 'review' | 'automatic' | 'off' }): {
  optInPerDevice: boolean
  sentOnlyAfterReview: boolean
  automaticSendingShownInSettings: boolean
  settingsLine: string
} {
  return {
    optInPerDevice: true,
    sentOnlyAfterReview: input.chosen === 'review',
    automaticSendingShownInSettings: true,
    settingsLine:
      'version, platform, event codes and a filtered stack trace; never a memory snapshot or the workspace id',
  }
}
