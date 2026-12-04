/**
 * Site access for the extension (CAP-25, CAP-26, CAP-27): the grants a person has allowed, the
 * denials that suppress our ask, and the clip counts behind the options list.
 *
 * Everything here takes `chrome.storage` and `chrome.permissions` as arguments, so the rules run in
 * Node under a stub. The rules themselves live in `@learning-hub/core/capture/access/*` and
 * `extension-settings`; this file only keeps their state and calls the browser.
 */
import {
  APP_ORIGIN,
  addGrant,
  normalizeOrigin,
  rememberSite,
  type SiteGrant,
} from '@learning-hub/core/capture/access/grants'
import {
  denialState,
  deniedClipState,
  requestAllowedFrom,
} from '@learning-hub/core/capture/access/prompt'
import { removeAll, removeOne, siteRows } from '@learning-hub/core/capture/access/site-list'
import { siteListEntry } from '@learning-hub/core/capture/access/private-context'
import type { SiteAccess } from '@learning-hub/core/capture/extension-settings'

export const ACCESS_KEYS = [
  'siteGrants',
  'accessDenials',
  'clipCounts',
  'lastClip',
  'accessMode',
  'firstRunSeen',
  'versionCheckedAt',
  'latestVersion',
] as const

export interface AccessState {
  grants: SiteGrant[]
  denials: Record<string, number[]>
  clipCounts: Record<string, number>
  lastClip: Record<string, number>
  mode: SiteAccess
  firstRunSeen: boolean
  versionCheckedAt: number | null
  latestVersion: string | null
}

export interface AccessStore {
  get(keys: readonly string[]): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
}

export interface PermissionsApi {
  contains(p: { origins?: string[] }): Promise<boolean>
  request(p: { origins?: string[] }): Promise<boolean>
  remove(p: { origins?: string[] }): Promise<boolean>
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const numberRecord = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {}
  if (isRecord(v)) for (const [k, n] of Object.entries(v)) if (typeof n === 'number') out[k] = n
  return out
}

/** Storage can be stale or hand edited, so nothing is trusted without checking its shape. */
export function parseAccessState(raw: Record<string, unknown>): AccessState {
  const grants: SiteGrant[] = []
  if (Array.isArray(raw.siteGrants)) {
    for (const g of raw.siteGrants) {
      if (!isRecord(g) || typeof g.origin !== 'string' || typeof g.grantedAt !== 'number') continue
      const origin = normalizeOrigin(g.origin)
      if (origin !== null) grants.push({ origin, grantedAt: g.grantedAt, source: 'remembered' })
    }
  }
  const denials: Record<string, number[]> = {}
  if (isRecord(raw.accessDenials)) {
    for (const [origin, list] of Object.entries(raw.accessDenials)) {
      if (Array.isArray(list))
        denials[origin] = list.filter((n): n is number => typeof n === 'number')
    }
  }
  const mode: SiteAccess =
    raw.accessMode === 'active-tab' || raw.accessMode === 'all-sites'
      ? raw.accessMode
      : 'allow-list'
  return {
    grants,
    denials,
    clipCounts: numberRecord(raw.clipCounts),
    lastClip: numberRecord(raw.lastClip),
    mode,
    firstRunSeen: raw.firstRunSeen === true,
    versionCheckedAt: typeof raw.versionCheckedAt === 'number' ? raw.versionCheckedAt : null,
    latestVersion: typeof raw.latestVersion === 'string' ? raw.latestVersion : null,
  }
}

export async function loadAccess(store: AccessStore): Promise<AccessState> {
  return parseAccessState(await store.get(ACCESS_KEYS))
}

/** The origin pattern the browser's permission API takes for one site. */
export const originPattern = (origin: string): string => `${origin}/*`
export const ALL_SITES_PATTERN = '<all_urls>'

export type RequestResult =
  | { kind: 'private' }
  | { kind: 'unsupported' }
  | { kind: 'already'; origin: string }
  | { kind: 'suppressed'; origin: string; until: number }
  | { kind: 'granted'; origin: string; remembered: boolean }
  | { kind: 'denied'; origin: string; suppressedNow: boolean; template: string }

/**
 * CPA-001, CPA-002: ask the browser for one origin, from a click only. A private window never joins
 * the site list (CAP-27 rule 5) and so is never asked. A second denial suppresses our ask for thirty
 * days; a click grant is remembered only when the mode keeps a list.
 */
export async function requestSiteAccess(
  deps: { store: AccessStore; permissions: PermissionsApi; now: number },
  tab: { url?: string; incognito?: boolean },
  trigger: 'install' | 'timer' | 'user-action' = 'user-action',
): Promise<RequestResult> {
  if (!requestAllowedFrom(trigger)) return { kind: 'unsupported' }
  const entry = siteListEntry({
    incognito: tab.incognito === true,
    origin: normalizeOrigin(tab.url ?? '') ?? '',
  })
  if (tab.incognito === true) return { kind: 'private' }
  const origin = entry === null || entry === '' ? null : normalizeOrigin(entry)
  if (origin === null) return { kind: 'unsupported' }
  const state = await loadAccess(deps.store)
  const pattern = originPattern(origin)
  if (state.mode === 'all-sites' || (await deps.permissions.contains({ origins: [pattern] }))) {
    return { kind: 'already', origin }
  }
  const denial = denialState(state.denials[origin] ?? [], deps.now)
  if (denial.suppressed && denial.until !== null) {
    return { kind: 'suppressed', origin, until: denial.until }
  }
  // The call sits directly under the click that got us here.
  const granted = await deps.permissions.request({ origins: [pattern] })
  if (!granted) {
    const denials = { ...state.denials, [origin]: [...(state.denials[origin] ?? []), deps.now] }
    await deps.store.set({ accessDenials: denials })
    return {
      kind: 'denied',
      origin,
      suppressedNow: denialState(denials[origin] ?? [], deps.now).suppressed,
      template: deniedClipState().template,
    }
  }
  const remembered = state.mode === 'allow-list'
  const grant = rememberSite(origin, deps.now)
  if (remembered && grant !== null)
    await deps.store.set({ siteGrants: addGrant(state.grants, grant) })
  // A granted ask clears the denial record for that origin.
  if (state.denials[origin]) {
    const { [origin]: _gone, ...rest } = state.denials
    await deps.store.set({ accessDenials: rest })
  }
  return { kind: 'granted', origin, remembered }
}

/**
 * Counts a clip against its site. A private window's origin is never recorded (CAP-27 rule 5), so
 * nothing about it reaches the list, the count or the last clip time.
 */
export async function recordClip(
  store: AccessStore,
  clip: { url?: string; incognito: boolean },
  now: number,
): Promise<boolean> {
  const origin = normalizeOrigin(clip.url ?? '')
  const entry = origin === null ? null : siteListEntry({ incognito: clip.incognito, origin })
  if (entry === null) return false
  const state = await loadAccess(store)
  await store.set({
    clipCounts: { ...state.clipCounts, [entry]: (state.clipCounts[entry] ?? 0) + 1 },
    lastClip: { ...state.lastClip, [entry]: now },
  })
  return true
}

/** The rows the options list shows: origin, grant date, last clip and the clip count. */
export function optionRows(state: AccessState) {
  const { rows } = siteRows(state.grants, state.lastClip)
  return rows.map((row) => ({ ...row, clips: state.clipCounts[row.origin] ?? 0 }))
}

/** CPA-003 rule 2: remove one site revokes that origin only, and touches no captured item. */
export async function removeSite(
  deps: { store: AccessStore; permissions: PermissionsApi },
  origin: string,
): Promise<{ removed: string | null; template: string }> {
  const state = await loadAccess(deps.store)
  const result = removeOne(state.grants, origin)
  if (result.removed === null) return { removed: null, template: result.template }
  await deps.permissions.remove({ origins: [originPattern(result.removed)] })
  await deps.store.set({ siteGrants: result.grants })
  return { removed: result.removed, template: result.template }
}

/** CPA-003 rule 3: remove all keeps the app origin, and revokes each other origin by name. */
export async function removeAllSites(deps: {
  store: AccessStore
  permissions: PermissionsApi
}): Promise<{ removed: number; kept: string }> {
  const state = await loadAccess(deps.store)
  const result = removeAll(state.grants)
  for (const grant of state.grants) {
    if (grant.origin === APP_ORIGIN) continue
    await deps.permissions.remove({ origins: [originPattern(grant.origin)] })
  }
  await deps.store.set({ siteGrants: result.grants })
  return { removed: result.removed, kept: result.kept }
}

/**
 * CAP-25 rule 2: switching the mode. Widening to all sites asks for the browser's grant only after the
 * caller has shown the confirmation; narrowing away from it gives the grant back.
 */
export async function setAccessMode(
  deps: { store: AccessStore; permissions: PermissionsApi },
  next: SiteAccess,
  confirmed: boolean,
): Promise<{ ok: boolean; mode: SiteAccess }> {
  const state = await loadAccess(deps.store)
  if (next === 'all-sites') {
    if (!confirmed) return { ok: false, mode: state.mode }
    const granted = await deps.permissions.request({ origins: [ALL_SITES_PATTERN] })
    if (!granted) return { ok: false, mode: state.mode }
  } else if (state.mode === 'all-sites') {
    await deps.permissions.remove({ origins: [ALL_SITES_PATTERN] })
  }
  await deps.store.set({ accessMode: next })
  return { ok: true, mode: next }
}

export type SavePlan =
  | { step: 'save'; origin: string | null; private: boolean }
  | { step: 'ask'; origin: string }
  | { step: 'suppressed'; origin: string; until: number }

/**
 * CAP-26: what pressing Save page does next. Capture reads no page content, so it never waits on
 * access. When the site is not granted we say why we would like it first (the click that follows is
 * the one that calls the browser); after a second denial we say we stopped asking and save anyway.
 */
export async function planSave(
  deps: { store: AccessStore; permissions: PermissionsApi; now: number },
  tab: { url?: string; incognito?: boolean },
): Promise<SavePlan> {
  if (tab.incognito === true) return { step: 'save', origin: null, private: true }
  const origin = normalizeOrigin(tab.url ?? '')
  if (origin === null) return { step: 'save', origin: null, private: false }
  const state = await loadAccess(deps.store)
  if (
    state.mode === 'all-sites' ||
    (await deps.permissions.contains({ origins: [originPattern(origin)] }))
  ) {
    return { step: 'save', origin, private: false }
  }
  const denial = denialState(state.denials[origin] ?? [], deps.now)
  if (denial.suppressed && denial.until !== null) {
    return { step: 'suppressed', origin, until: denial.until }
  }
  return { step: 'ask', origin }
}
