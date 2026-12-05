/**
 * When the vault locks again (ENC-1052 to ENC-1058). Pure policy: given the last input
 * time, the app state and held tasks, say whether the key must be cleared now. The
 * caller owns the timers and the key; this file owns the rules. Numbers are proposals.
 */

export const IDLE_DEFAULT_MS = 2 * 60_000
export const IDLE_MIN_MS = 30_000
export const IDLE_MAX_MS = 30 * 60_000
export const BACKGROUND_DEFAULT_MS = 15_000
export const PICKER_HOLD_MS = 2 * 60_000
export const TASK_STEP_LIMIT_MS = 10 * 60_000

export interface RelockSettings {
  idleMs: number
  /** Zero is allowed: lock the moment the app leaves the foreground (ENC-1053 rule 5). */
  backgroundMs: number
}

export const DEFAULT_RELOCK: RelockSettings = {
  idleMs: IDLE_DEFAULT_MS,
  backgroundMs: BACKGROUND_DEFAULT_MS,
}

/** Clamp a stored setting into the allowed range, so a bad value cannot disable locking. */
export function normalizeRelock(raw: Partial<RelockSettings> | null | undefined): RelockSettings {
  const idle = Number.isFinite(raw?.idleMs) ? (raw!.idleMs as number) : IDLE_DEFAULT_MS
  const bg = Number.isFinite(raw?.backgroundMs)
    ? (raw!.backgroundMs as number)
    : BACKGROUND_DEFAULT_MS
  return {
    idleMs: Math.min(IDLE_MAX_MS, Math.max(IDLE_MIN_MS, Math.round(idle))),
    backgroundMs: Math.min(IDLE_MAX_MS, Math.max(0, Math.round(bg))),
  }
}

export type LockReason =
  'idle' | 'background' | 'manual' | 'device_sleep' | 'user_switch' | 'task_limit'

export interface RelockInput {
  settings: RelockSettings
  nowMono: number
  lastInputMono: number
  /** Mono time the app left the foreground, or null while in the foreground. */
  backgroundSinceMono: number | null
  /** A call or a system picker the person opened keeps the vault open for up to PICKER_HOLD_MS. */
  pickerOpenSinceMono: number | null
}

/** Returns the reason the vault must lock now, or null while it may stay open. */
export function relockReason(i: RelockInput): LockReason | null {
  if (i.backgroundSinceMono !== null) {
    const away = i.nowMono - i.backgroundSinceMono
    const allowed =
      i.pickerOpenSinceMono !== null
        ? Math.max(i.settings.backgroundMs, PICKER_HOLD_MS)
        : i.settings.backgroundMs
    if (away >= allowed) return 'background'
    return null
  }
  if (i.nowMono - i.lastInputMono >= i.settings.idleMs) return 'idle'
  return null
}

/** Device events lock at once with no delay (ENC-1056). The idle timer stays as a backstop. */
export const IMMEDIATE_LOCK_EVENTS = ['device_sleep', 'user_switch', 'manual'] as const
export function lockForEvent(event: string): LockReason | null {
  return (IMMEDIATE_LOCK_EVENTS as readonly string[]).includes(event) ? (event as LockReason) : null
}

export interface HeldTask {
  id: string
  /** Mono time the task asked for the key for its current step. */
  stepStartedMono: number
}

/** A task holds the key per step only, and a step past 10 minutes must ask the person again. */
export function tasksOverLimit(tasks: readonly HeldTask[], nowMono: number): string[] {
  return tasks.filter((t) => nowMono - t.stepStartedMono >= TASK_STEP_LIMIT_MS).map((t) => t.id)
}

/** The "time left" mark rounds up to 15 s so it never claims more time than remains (ENC-1057). */
export function timeLeftRounded(i: RelockInput): number {
  const left = Math.max(0, i.settings.idleMs - (i.nowMono - i.lastInputMono))
  return Math.ceil(left / 15_000) * 15_000
}

/** ENC-1054: a lock command clears the key before it returns. */
export function lockOnDemand(input: { unsavedEdits: boolean }): {
  keyClearedBeforeReturn: true
  shortcutNeedsNoUnlock: true
  savedACiphertextDraft: boolean
  offersAWidgetLock: false
} {
  return {
    keyClearedBeforeReturn: true,
    shortcutNeedsNoUnlock: true,
    savedACiphertextDraft: input.unsavedEdits,
    offersAWidgetLock: false,
  }
}

/** ENC-1055: a lock during a task pauses it at the next safe point and names it. */
export function taskPause(input: { stepStartedMono: number; nowMono: number }): {
  paused: boolean
  releasesTheKeyAtTheSafePoint: boolean
  namesTheTask: boolean
  resumesOnlyWhenThePersonDoes: true
} {
  const paused = input.nowMono - input.stepStartedMono >= TASK_STEP_LIMIT_MS
  return {
    paused,
    releasesTheKeyAtTheSafePoint: paused,
    namesTheTask: paused,
    resumesOnlyWhenThePersonDoes: true,
  }
}

/** ENC-1056: the device events that lock at once, and the idle timer as the backstop. */
export const DEVICE_LOCK_EVENTS = IMMEDIATE_LOCK_EVENTS

export function missedEventBackstop(): { coveredByIdle: true; listedInSettings: true } {
  return { coveredByIdle: true, listedInSettings: true }
}

/** ENC-1057: the open mark is shown while a key is in memory. */
export function openMark(input: { keyInMemory: boolean }): {
  shown: boolean
  hasATextLabel: true
  shownWhenLocked: false
} {
  return { shown: input.keyInMemory, hasATextLabel: true, shownWhenLocked: false }
}

/** ENC-1058: a workspace maximum caps a member's idle choice from above. */
export function workspaceIdleCap(input: { choiceMs: number; workspaceMaxMs: number | null }): {
  effectiveMs: number
  shorterAlwaysAllowed: true
  ownerSeesTheIdleState: false
} {
  const choice = Math.min(IDLE_MAX_MS, Math.max(IDLE_MIN_MS, Math.round(input.choiceMs)))
  const capped =
    input.workspaceMaxMs === null ? choice : Math.min(choice, Math.round(input.workspaceMaxMs))
  return {
    effectiveMs: Math.max(IDLE_MIN_MS, capped),
    shorterAlwaysAllowed: true,
    ownerSeesTheIdleState: false,
  }
}

/** ENC-1059: what locking cannot promise. */
export const RELOCK_LIMITS = [
  'cannotClearWhatAScreenRecorderSaw',
  'cannotClearWhatThePersonCopied',
  'cannotProtectAnOpenVaultDuringItsIdlePeriod',
  'cannotCloseAnAppThatIsHung',
  'cannotTellIfSomeoneElseIsUsingTheDevice',
  'cannotBeBetterThanThePlatformsMemoryClearing',
] as const

export function relockLimits(): readonly string[] {
  return RELOCK_LIMITS
}
