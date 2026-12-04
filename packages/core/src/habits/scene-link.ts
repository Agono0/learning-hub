/**
 * Scenes linked to habits (spec 08 file 33, AMB-400 to AMB-406).
 *
 * Pure rules, no storage of its own. The link is a display shortcut the
 * user set up, nothing more:
 *  - one scene and one soundscape per habit, or none (AMB-400 rule 1);
 *  - it never marks a habit done and never touches its schedule (rule 3);
 *  - removing it leaves the habit and the scene unchanged (rule 4);
 *  - a scene missing on this device falls back to the default with a note
 *    while the habit keeps its reference (rule 5);
 *  - links are local to the device (rule 6) and, on a shared device, stay
 *    hidden until the owner signs in (AMB-404).
 * Nothing here reads a habit's completion, streak or lapse, so a missed
 * habit cannot change a scene, a sound or the tone (AMB-403), and nothing
 * here suggests a habit, a scene or a start time (AMB-406).
 */

import { ROUTINE_ABANDON_HOURS, MAX_ROUTINE_STEPS } from '../focus/habit-link/routine'
import { REVIEW_DAYS } from '../focus/habit-link/review'

/** The stored link: ids of a scene and of a sound preset, each optional. */
export interface HabitSceneLink {
  sceneId: string | null
  soundscapeId: string | null
}

export const EMPTY_HABIT_LINK: HabitSceneLink = { sceneId: null, soundscapeId: null }

export function hasHabitLink(link: HabitSceneLink | null | undefined): boolean {
  return !!link && (link.sceneId !== null || link.soundscapeId !== null)
}

export interface ResolvedHabitLink {
  sceneId: string | null
  soundscapeId: string | null
  /** Set when a stored reference is missing here and the default was used. */
  notes: ('scene-missing' | 'sound-missing')[]
}

/**
 * Resolves a link against what exists on this device (rule 5). The stored
 * link is never changed: the caller keeps it so the reference can resolve
 * later, for example after a pack is installed again.
 */
export function resolveHabitLink(
  link: HabitSceneLink,
  availableSceneIds: readonly string[],
  availableSoundscapeIds: readonly string[],
  defaults: { sceneId: string | null; soundscapeId: string | null },
): ResolvedHabitLink {
  const notes: ResolvedHabitLink['notes'] = []
  let sceneId = link.sceneId
  let soundscapeId = link.soundscapeId
  if (sceneId !== null && !availableSceneIds.includes(sceneId)) {
    sceneId = defaults.sceneId
    notes.push('scene-missing')
  }
  if (soundscapeId !== null && !availableSoundscapeIds.includes(soundscapeId)) {
    soundscapeId = defaults.soundscapeId
    notes.push('sound-missing')
  }
  return { sceneId, soundscapeId, notes }
}

/** Plain key value storage the link store works over (localStorage fits). */
export interface LinkStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** Storage key; `owner` keeps one account's links apart from another's (AMB-404 rule 1). */
export function habitLinkKey(owner: string): string {
  return `habit.scene-links.v1:${owner}`
}

type LinkMap = Record<string, HabitSceneLink>

function readMap(storage: LinkStorage, owner: string): LinkMap {
  try {
    const raw = storage.getItem(habitLinkKey(owner))
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: LinkMap = {}
    for (const [id, v] of Object.entries(parsed as Record<string, unknown>)) {
      const l = v as Partial<HabitSceneLink>
      const link: HabitSceneLink = {
        sceneId: typeof l.sceneId === 'string' ? l.sceneId : null,
        soundscapeId: typeof l.soundscapeId === 'string' ? l.soundscapeId : null,
      }
      if (hasHabitLink(link)) out[id] = link
    }
    return out
  } catch {
    return {}
  }
}

export function getHabitLink(
  storage: LinkStorage,
  owner: string,
  habitId: number,
): HabitSceneLink | null {
  return readMap(storage, owner)[String(habitId)] ?? null
}

/** Saves a link; an empty link removes the entry (rule 4). */
export function setHabitLink(
  storage: LinkStorage,
  owner: string,
  habitId: number,
  link: HabitSceneLink,
): void {
  const map = readMap(storage, owner)
  if (hasHabitLink(link)) map[String(habitId)] = link
  else delete map[String(habitId)]
  try {
    storage.setItem(habitLinkKey(owner), JSON.stringify(map))
  } catch {
    // Storage full or blocked: the link simply is not kept.
  }
}

/**
 * The links a start screen may read. A shared device shows none until the
 * owner is signed in, and a signed out device shows none (AMB-404 rules 1,
 * 2, 5): the store is not even read in that case, so nothing can leak.
 */
export function visibleHabitLinks(
  storage: LinkStorage,
  owner: string | null,
  device: { shared: boolean },
): LinkMap {
  if (owner === null) return {}
  if (device.shared && owner === '') return {}
  return readMap(storage, owner)
}

/** Sign out on a shared device removes the cached links (AMB-404 rule 4). */
export function clearHabitLinksOnSignOut(
  storage: LinkStorage,
  owner: string,
  device: { shared: boolean },
): void {
  if (device.shared) storage.removeItem(habitLinkKey(owner))
}

export type OfferBlock = 'no-link' | 'session-running' | 'shared-view' | 'dismissed' | 'unchecked'

/**
 * Whether ticking a habit offers a session (AMB-401). The offer is only a
 * line the user can accept; it never starts anything. No offer without a
 * link, none while a session runs, none in a shared or public view and
 * none once dismissed for this check in.
 */
export function offerSession(input: {
  link: HabitSceneLink | null
  sessionRunning: boolean
  sharedView: boolean
  dismissedForThisCheckIn: boolean
  /** The habit's own target when it is a duration in minutes. */
  targetMinutes: number | null
  /** The mode default length. */
  defaultMinutes: number
}): { offer: true; minutes: number } | { offer: false; reason: OfferBlock } {
  if (!hasHabitLink(input.link)) return { offer: false, reason: 'no-link' }
  if (input.sharedView) return { offer: false, reason: 'shared-view' }
  if (input.sessionRunning) return { offer: false, reason: 'session-running' }
  if (input.dismissedForThisCheckIn) return { offer: false, reason: 'dismissed' }
  const t = input.targetMinutes
  const minutes = t !== null && Number.isInteger(t) && t >= 1 && t <= 600 ? t : input.defaultMinutes
  return { offer: true, minutes }
}

/** Query string the offer opens the focus page with (id and length only). */
export function habitStartQuery(habitId: number, minutes: number): string {
  return `habit=${habitId}&minutes=${minutes}`
}

/** Reads and checks the start query; returns null for anything out of range. */
export function parseHabitStartQuery(
  habit: string | null,
  minutes: string | null,
): { habitId: number; minutes: number | null } | null {
  const id = Number(habit)
  if (!habit || !Number.isInteger(id) || id < 1) return null
  const m = minutes === null || minutes === '' ? null : Number(minutes)
  if (m !== null && (!Number.isInteger(m) || m < 1 || m > 600))
    return { habitId: id, minutes: null }
  return { habitId: id, minutes: m }
}

// ---------------------------------------------------------------- routines

export const ROUTINE_MAX_STEPS = MAX_ROUTINE_STEPS
/** A routine left open this long is closed and its remaining steps dropped (rule 6). */
export const ROUTINE_STALE_HOURS = ROUTINE_ABANDON_HOURS

export interface RoutineStep {
  minutes: number
  sceneId: string | null
  soundscapeId: string | null
}

export interface Routine {
  id: string
  name: string
  steps: RoutineStep[]
}

export function validateRoutine(r: Routine): string[] {
  const errors: string[] = []
  if (r.name.trim() === '') errors.push('A routine needs a name.')
  if (r.steps.length < 1) errors.push('A routine needs at least one step.')
  if (r.steps.length > ROUTINE_MAX_STEPS) {
    errors.push(`A routine can have at most ${ROUTINE_MAX_STEPS} steps.`)
  }
  r.steps.forEach((s, i) => {
    if (!Number.isInteger(s.minutes) || s.minutes < 1 || s.minutes > 600) {
      errors.push(`Step ${i + 1} needs a length from 1 to 600 minutes.`)
    }
  })
  return errors
}

/**
 * Progress of one run. There is no score and no completion percentage
 * (rule 7); only which step comes next and which were done or skipped.
 */
export interface RoutineRun {
  routineId: string
  startedAtMs: number
  /** Index of the step that comes next (equals the step count when finished). */
  next: number
  done: number[]
  /** Skipped steps are recorded as skipped, with no reason (rule 4). */
  skipped: number[]
  status: 'waiting' | 'running' | 'closed'
  /** Index of the step whose session is running, or null. */
  active: number | null
}

export function startRoutineRun(routine: Routine, nowMs: number): RoutineRun {
  return {
    routineId: routine.id,
    startedAtMs: nowMs,
    next: 0,
    done: [],
    skipped: [],
    status: 'waiting',
    active: null,
  }
}

/** Nothing chains by itself: a step only starts through this call, made on the user's action (rule 2). */
export function beginStep(run: RoutineRun, routine: Routine): RoutineRun {
  if (run.status !== 'waiting' || run.next >= routine.steps.length) return run
  return { ...run, status: 'running', active: run.next }
}

/** The running step's session ended: the next step waits for the user. */
export function finishStep(run: RoutineRun, routine: Routine): RoutineRun {
  if (run.status !== 'running' || run.active === null) return run
  const next = run.active + 1
  return {
    ...run,
    done: [...run.done, run.active],
    next,
    active: null,
    status: next >= routine.steps.length ? 'closed' : 'waiting',
  }
}

/** Skip the step that waits. Silent: nothing records why. */
export function skipStep(run: RoutineRun, routine: Routine): RoutineRun {
  if (run.status !== 'waiting' || run.next >= routine.steps.length) return run
  const next = run.next + 1
  return {
    ...run,
    skipped: [...run.skipped, run.next],
    next,
    status: next >= routine.steps.length ? 'closed' : 'waiting',
  }
}

/** Ending early keeps the finished sessions as their own records (rule 5). */
export function endRoutineEarly(run: RoutineRun): RoutineRun {
  return { ...run, status: 'closed', active: null }
}

/** Closes a run left open for more than 6 hours (rule 6), or one from an earlier day. */
export function closeIfStale(
  run: RoutineRun,
  nowMs: number,
  sameLocalDay: boolean = true,
): RoutineRun {
  if (run.status === 'closed') return run
  const stale = nowMs - run.startedAtMs > ROUTINE_STALE_HOURS * 3_600_000
  return stale || !sameLocalDay ? endRoutineEarly(run) : run
}

// ------------------------------------------------- time per habit (AMB-405)

export const HABIT_TIME_WINDOW_DAYS = REVIEW_DAYS

export interface HabitSessionFact {
  habitId?: number
  localDate: string
  focusedSeconds: number
  /** Private sessions are left out (AMB-3103). No record carries the flag yet. */
  private?: boolean
}

export interface HabitTime {
  habitId: number
  seconds: number
}

function dayIndex(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
}

/**
 * Time spent in sessions per habit over the last 30 days ending on
 * `today` (rules 1 to 3, 5). Durations only: no rate, no ratio, no
 * comparison. Every id in `habitIds` appears, with zero when it has no
 * sessions. A rename changes nothing because the link is by id (rule 6).
 */
export function habitTimeTotals(
  records: HabitSessionFact[],
  habitIds: number[],
  today: string,
): HabitTime[] {
  const end = dayIndex(today)
  const start = end - (HABIT_TIME_WINDOW_DAYS - 1)
  const sums = new Map<number, number>(habitIds.map((id) => [id, 0]))
  for (const r of records) {
    if (r.habitId === undefined || r.private) continue
    const d = dayIndex(r.localDate)
    if (d < start || d > end) continue
    if (!sums.has(r.habitId)) continue
    sums.set(r.habitId, (sums.get(r.habitId) ?? 0) + Math.max(0, r.focusedSeconds))
  }
  return habitIds.map((id) => ({ habitId: id, seconds: sums.get(id) ?? 0 }))
}

/** Plain table export: habit names and whole minutes (rule 7). */
export function habitTimeCsv(rows: { name: string; seconds: number }[]): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const lines = ['habit,minutes']
  for (const r of rows) lines.push(`${cell(r.name)},${Math.round(r.seconds / 60)}`)
  return `${lines.join('\n')}\n`
}
