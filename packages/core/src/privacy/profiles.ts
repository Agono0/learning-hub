/**
 * @file profiles.ts
 * @description Several people, one device, separate data (spec 16.46 PRO-001).
 *
 * A shared tablet in a classroom or a family kitchen has more than one reader. If the app treats it as
 * one account, the second person's practice history becomes the first person's, and the only fix left
 * is a sign out that loses everything.
 *
 * This module is the rule set: one profile active at a time, switching locks the one you left, local
 * data is keyed by profile so nothing can be read across, and signing out clears the cache only when
 * the reader says so.
 */

/** One person on the device. The name is what the switcher shows, because a switch is a clear action. */
export interface Profile {
  id: string
  name: string
}

/** The device's view of who is using it. */
export interface SharedDeviceState {
  /** The one profile in use, or null before anyone signs in. */
  activeId: string | null
  /** The profiles that are locked, which includes every profile the device has left (rule 2). */
  locked: readonly string[]
}

/** A device nobody has signed in on yet. */
export const EMPTY_DEVICE: SharedDeviceState = { activeId: null, locked: [] }

/** True when a profile is locked, which means it needs its own sign in to open. */
export function isLocked(state: SharedDeviceState, profileId: string): boolean {
  return state.locked.includes(profileId)
}

/**
 * Switches to another profile (rules 1 and 2): the previous one is locked on the way out, and only one
 * profile is ever active. Switching to the profile already in use changes nothing.
 */
export function switchProfile(
  state: SharedDeviceState,
  targetId: string,
  profiles: readonly Profile[],
): { state: SharedDeviceState; lockedPrevious: string | null } {
  if (!profiles.some((profile) => profile.id === targetId)) {
    return { state, lockedPrevious: null }
  }
  if (state.activeId === targetId) return { state, lockedPrevious: null }
  const previous = state.activeId
  const locked = new Set(state.locked)
  if (previous !== null) locked.add(previous)
  locked.delete(targetId)
  return { state: { activeId: targetId, locked: [...locked].sort() }, lockedPrevious: previous }
}

/** Opens a locked profile again after its own sign in, keeping one active profile (rule 1). */
export function unlockProfile(state: SharedDeviceState, profileId: string): SharedDeviceState {
  return { activeId: profileId, locked: state.locked.filter((id) => id !== profileId) }
}

/**
 * The storage key for a profile (rule 3). Every local key is built through this, so two profiles cannot
 * address the same entry by accident, which is the mechanism behind "no data crosses profiles".
 */
export function storageKeyFor(profileId: string, key: string): string {
  return `profile:${profileId}:${key}`
}

/** True when a key belongs to another profile than the active one, which must never be read (rule 6). */
export function crossesProfiles(activeId: string | null, key: string): boolean {
  if (activeId === null) return true
  const prefix = `profile:${activeId}:`
  return key.startsWith('profile:') && !key.startsWith(prefix)
}

/** Whether signing out also clears this profile's cache, which is the reader's choice (rule 5). */
export function clearsCacheOnSignOut(choice: boolean): boolean {
  return choice
}
