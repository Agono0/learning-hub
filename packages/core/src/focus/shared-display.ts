/**
 * Learning HUB: shared screens and privacy (spec 08 file 22, AMB-2200 to
 * AMB-2205).
 *
 * A screen other people can see must not leak what the user is working on.
 * These pure rules decide what a surface may show: the task title, the plan
 * block, the note field, the streak, the journal, participant names and the
 * account name. Shared space mode changes only what is displayed, never what
 * is recorded. Everything here is a local check and nothing is uploaded.
 */

// ---------------------------------------------------------------------------
// AMB-2200, AMB-2201, AMB-2202: what each surface shows
// ---------------------------------------------------------------------------

/** The things a screen could show that may be private (AMB-2205 rule 2). */
export const SHARED_SURFACES = [
  'task-title',
  'plan-block',
  'note',
  'streak',
  'journal',
  'participant-names',
  'account-name',
] as const
export type SharedSurface = (typeof SHARED_SURFACES)[number]

/** The user's choices for the screen. Both are per device settings. */
export interface DisplayPrivacy {
  /** Shared space mode (AMB-2200). */
  shared: boolean
  /** Hide the task title on its own, in private mode too (AMB-2201). */
  hideTitle: boolean
}

export const PRIVATE_DISPLAY: DisplayPrivacy = { shared: false, hideTitle: false }

export type Shown = 'shown' | 'hidden'

/**
 * What the ambient screen shows for each item. Shared mode shows the timer,
 * the soundscape name and a neutral background, and hides the title, plan
 * block, note, streak and account name. The journal is hidden in every mode
 * because it is never a content source for the screen (AMB-2202 rule 2).
 * Participant names are shown only when each person turned on "show me"
 * (AMB-2203), so they are hidden here by default.
 */
export function surfaceVisibility(p: DisplayPrivacy): Record<SharedSurface, Shown> {
  return {
    'task-title': p.shared || p.hideTitle ? 'hidden' : 'shown',
    'plan-block': p.shared ? 'hidden' : 'shown',
    note: p.shared ? 'hidden' : 'shown',
    streak: p.shared ? 'hidden' : 'shown',
    journal: 'hidden',
    'participant-names': 'hidden',
    'account-name': p.shared ? 'hidden' : 'shown',
  }
}

/** The note field is not rendered at all in shared mode, not just disabled. */
export function noteFieldRendered(p: DisplayPrivacy): boolean {
  return !p.shared
}

/** Catalog key for the neutral label that replaces a hidden title. */
export const HIDDEN_TITLE_LABEL_KEY = 'focus.shared.titleHidden'

/** Places a task title could appear (AMB-2201 rules 3 to 6, AMB-2204). */
export type TitlePlace =
  'screen' | 'window-title' | 'tray' | 'notification' | 'lock-screen' | 'screen-reader' | 'wrap-up'

export interface TitleChoice {
  /** The title to use, or null when the neutral label must be used. */
  title: string | null
  /** Catalog key of the neutral label when the title is not used. */
  labelKey: string | null
}

/**
 * The title a place may use. A hidden title never reaches the window title,
 * the tray, a notification or a screen reader (rules 3 and 6). A
 * notification and the lock screen never carry a title unless the user chose
 * the separate lock screen opt in (AMB-2204 rules 1 to 3), and shared mode
 * overrides even that (rule 5). The wrap up shows the title in private mode
 * and follows the hide setting in shared mode (AMB-2201 rule 4).
 */
export function titleFor(
  place: TitlePlace,
  title: string | null,
  p: DisplayPrivacy,
  opts: { lockScreenOptIn?: boolean } = {},
): TitleChoice {
  const neutral: TitleChoice = { title: null, labelKey: HIDDEN_TITLE_LABEL_KEY }
  if (title === null || title === '') return { title: null, labelKey: null }
  if (place === 'notification' || place === 'lock-screen') {
    if (p.shared) return neutral
    // A notification states the session and time, never the title (rule 1);
    // only the lock screen has an opt in, and it follows the hide setting.
    if (place === 'notification') return neutral
    return opts.lockScreenOptIn && !p.hideTitle ? { title, labelKey: null } : neutral
  }
  if (place === 'wrap-up') {
    return p.shared && p.hideTitle ? neutral : { title, labelKey: null }
  }
  return p.shared || p.hideTitle ? neutral : { title, labelKey: null }
}

/**
 * Notification text: the session state and the time left, the same words in
 * every mode, never the title, a note or the plan (AMB-2204). In shared mode
 * only "session running" remains.
 */
export function notificationBody(
  p: DisplayPrivacy,
  remainingLabel: string | null,
): { keyId: 'running' | 'runningWithTime'; time: string | null } {
  if (p.shared || remainingLabel === null) return { keyId: 'running', time: null }
  return { keyId: 'runningWithTime', time: remainingLabel }
}

// ---------------------------------------------------------------------------
// AMB-2202: quick exit
// ---------------------------------------------------------------------------

/**
 * Quick exit hides every item at once behind a neutral screen. It works in
 * every mode, does not end the session and leaves the timer running. Coming
 * back needs a deliberate action (rules 3 to 7).
 */
export interface QuickExit {
  active: boolean
}

export const QUICK_EXIT_OFF: QuickExit = { active: false }

export function quickExit(): QuickExit {
  return { active: true }
}

/** Leaves quick exit only for a deliberate action, never for a bare event. */
export function returnFromQuickExit(state: QuickExit, deliberate: boolean): QuickExit {
  return state.active && !deliberate ? state : QUICK_EXIT_OFF
}

/** What the neutral screen shows: a background and "session running" only. */
export const QUICK_EXIT_SCREEN = {
  background: 'neutral',
  items: ['session-running-indicator'],
} as const

/** The session itself is untouched by quick exit. */
export function quickExitAffectsSession(): false {
  return false
}

// ---------------------------------------------------------------------------
// AMB-2203: room and class display
// ---------------------------------------------------------------------------

/** A participant as the display receives them. */
export interface RoomParticipant {
  name: string
  /** Each person's own "show me on the room display"; default off. */
  showMe: boolean
}

export interface RoomDisplayInput {
  sessionMinutes: number
  sceneName: string
  participants: RoomParticipant[]
}

export interface RoomDisplayModel {
  sessionMinutes: number
  sceneName: string
  participantCount: number
  /** Only names of people who opted in. No task, note, stats or ranking. */
  names: string[]
}

/** A participant who leaves is gone from the display within this long. */
export const ROOM_DISPLAY_LEAVE_MS = 5000

/**
 * The room display model. It carries the length, the count and the scene,
 * and nothing per person beyond an opted in name. The host cannot turn names
 * on for others, so only `showMe` counts. There is never a ranking.
 */
export function roomDisplayModel(input: RoomDisplayInput): RoomDisplayModel {
  return {
    sessionMinutes: input.sessionMinutes,
    sceneName: input.sceneName,
    participantCount: input.participants.length,
    names: input.participants.filter((p) => p.showMe).map((p) => p.name),
  }
}

// ---------------------------------------------------------------------------
// AMB-2205: reviewing what a shared screen shows
// ---------------------------------------------------------------------------

export interface ChecklistRow {
  surface: SharedSurface
  state: Shown
  /** True when this item would be shown and the user marked it sensitive. */
  warning: boolean
}

/**
 * The checklist for a mode: every item with shown or hidden, plus a warning
 * for an item that would be shown and that the user marked sensitive by their
 * own choice. It is a local check; nothing is uploaded.
 */
export function privacyChecklist(
  p: DisplayPrivacy,
  sensitive: readonly SharedSurface[] = [],
): ChecklistRow[] {
  const vis = surfaceVisibility(p)
  return SHARED_SURFACES.map((surface) => ({
    surface,
    state: vis[surface],
    warning: vis[surface] === 'shown' && sensitive.includes(surface),
  }))
}

/** Sample content for a preview run without a session. */
export const PREVIEW_SAMPLE = {
  taskTitle: 'Sample task',
  planBlock: 'Sample plan block',
  note: 'Sample note',
  streak: '3',
  accountName: 'Sample account',
} as const

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------

/** Catalog keys for the shared display copy, checked by the wording test. */
export const SHARED_COPY_KEYS = [
  'focus.shared.titleHidden',
  'focus.shared.confirm',
  'focus.shared.quickExit',
  'focus.shared.quickExitRunning',
  'focus.shared.quickExitBack',
  'focus.shared.checklist.shown',
  'focus.shared.checklist.hidden',
  'focus.shared.checklist.warning',
  'focus.shared.item.task-title',
  'focus.shared.item.plan-block',
  'focus.shared.item.note',
  'focus.shared.item.streak',
  'focus.shared.item.journal',
  'focus.shared.item.participant-names',
  'focus.shared.item.account-name',
] as const

/**
 * Words the copy must not use: no promise of safety or secrecy and no
 * comparison or ranking (AMB-2203 rule 6).
 */
export const SHARED_COPY_BANNED =
  /secure|safe|guarantee|private mode on|leaderboard|ranking|rank\b/i
