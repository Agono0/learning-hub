/**
 * CPA-001: site access on demand, per site. A click grants the current tab, remembering a site stores
 * one origin, and the manifest narrowing is described as data because this PR edits no manifest
 * (spec 17.11).
 */
export const APP_ORIGIN = 'http://127.0.0.1'

export interface SiteGrant {
  origin: string
  grantedAt: number
  source: 'remembered' | 'click'
}

/** Rule 3 and 7: only a remembered grant is stored; a click grant is used once and not kept. */
export function rememberSite(origin: string, grantedAt: number): SiteGrant | null {
  const clean = normalizeOrigin(origin)
  if (clean === null) return null
  return { origin: clean, grantedAt, source: 'remembered' }
}

export function normalizeOrigin(origin: string): string | null {
  const trimmed = origin.trim()
  if (trimmed === '') return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return `${url.protocol}//${url.host}`
  } catch {
    return null
  }
}

/** Rule 4: the choice is per origin, never per page. */
export function grantCovers(grants: readonly SiteGrant[], url: string): boolean {
  const origin = normalizeOrigin(url)
  if (origin === null) return false
  return grants.some((grant) => grant.origin === origin)
}

export function addGrant(grants: readonly SiteGrant[], grant: SiteGrant): SiteGrant[] {
  const without = grants.filter((existing) => existing.origin !== grant.origin)
  return [...without, grant]
}

/** Rule 4 of CPA-003: revoking a site keeps its stored settings for thirty days. */
export const SETTINGS_RETENTION_DAYS = 30

export interface ManifestNarrowing {
  required: string[]
  optionalHost: string[]
  removedFromRequired: string[]
  usesActiveTab: true
  manifestUnchanged: true
  manifestEditRequired: 'apps/extension/src/manifest.json'
}

/**
 * Rule 1, 2 and 5: what the manifest would say. This is data: the manifest in this PR still requests
 * `<all_urls>` and the narrowing is `[ ]` in the baseline.
 */
export function manifestNarrowing(): ManifestNarrowing {
  return {
    required: ['storage', 'alarms', 'contextMenus', 'tabs'],
    optionalHost: ['http://*/*', 'https://*/*'],
    removedFromRequired: [
      'declarativeNetRequest',
      'declarativeNetRequestWithHostAccess',
      '<all_urls>',
    ],
    usesActiveTab: true,
    manifestUnchanged: true,
    manifestEditRequired: 'apps/extension/src/manifest.json',
  }
}

/** Rule 6: every permission in the manifest gets a line saying which feature needs it. */
export function permissionJustifications(): {
  permission: string
  feature: string
  readsHistory: false
}[] {
  return [
    { permission: 'storage', feature: 'capture.a11y.permission.storage', readsHistory: false },
    { permission: 'alarms', feature: 'capture.a11y.permission.alarms', readsHistory: false },
    {
      permission: 'contextMenus',
      feature: 'capture.a11y.permission.contextMenus',
      readsHistory: false,
    },
    { permission: 'tabs', feature: 'capture.a11y.permission.tabs', readsHistory: false },
  ]
}
