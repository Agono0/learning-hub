/**
 * Minimum extension permissions and install disclosure (spec 17.01, CLP-011).
 *
 * The extension's real permissions today are broader than a clipper needs, and the disclosure has
 * to say so plainly (rules 1 to 3). This module holds the permission table with one plain sentence
 * each (rule 5), the check that every manifest permission has a description (rule 8), and the
 * Clip only mode that needs no all sites access (rule 7). A clip preview that reads page text
 * would need activeTab and scripting, and that stays out of the manifest until the feature exists
 * (rule 6).
 *
 * Pure data and checks: the extension imports the table, and a test compares it with
 * apps/extension/src/manifest.json. Nothing here requests a permission or changes a manifest.
 */

export interface PermissionLine {
  name: string
  /** The plain sentence the install screen shows. */
  plainWords: string
  /** Every current permission is required; the optional ones are listed separately. */
  required: boolean
  /** The feature that needs it, so a stale line can be spotted. */
  feature: 'blocker' | 'clip' | 'session' | 'storage' | 'menus' | 'navigation'
  /** The message key for the translated sentence. */
  template: string
}

/** CLP-011 rules 1 and 5: the seven permissions the manifest declares, in manifest order. */
export const EXTENSION_PERMISSIONS: readonly PermissionLine[] = [
  {
    name: 'declarativeNetRequest',
    plainWords: 'Block the sites you listed.',
    required: true,
    feature: 'blocker',
    template: 'capture.permission.declarativeNetRequest',
  },
  {
    name: 'declarativeNetRequestWithHostAccess',
    plainWords: 'Apply those blocks on the sites you listed.',
    required: true,
    feature: 'blocker',
    template: 'capture.permission.declarativeNetRequestWithHostAccess',
  },
  {
    name: 'storage',
    plainWords: 'Remember your list and your clip queue.',
    required: true,
    feature: 'storage',
    template: 'capture.permission.storage',
  },
  {
    name: 'alarms',
    plainWords: 'End a focus session on time.',
    required: true,
    feature: 'session',
    template: 'capture.permission.alarms',
  },
  {
    name: 'tabs',
    plainWords: 'See the address of the open tab so the blocker can compare it with your list.',
    required: true,
    feature: 'blocker',
    template: 'capture.permission.tabs',
  },
  {
    name: 'contextMenus',
    plainWords: 'Add Save to Reader and Create flashcard to the right click menu.',
    required: true,
    feature: 'menus',
    template: 'capture.permission.contextMenus',
  },
  {
    name: 'webNavigation',
    plainWords: 'Notice when a page loads.',
    required: true,
    feature: 'navigation',
    template: 'capture.permission.webNavigation',
  },
]

/** CLP-011 rule 1: the three host permission entries the manifest declares. */
export const EXTENSION_HOST_PERMISSIONS: readonly string[] = [
  'http://127.0.0.1/*',
  'http://localhost/*',
  '<all_urls>',
]

/** CLP-011 rule 3: the warning the browser shows, restated in plain words for the install screen. */
export const ALL_SITES_DISCLOSURE = {
  template: 'capture.permission.allSites',
  readsAllWebsites: true,
} as const

/** CLP-011 rule 8: a manifest permission with no description line is a failed check. */
export function missingDescriptions(manifestPermissions: readonly string[]): readonly string[] {
  const described = new Set(EXTENSION_PERMISSIONS.map((line) => line.name))
  return manifestPermissions.filter((name) => !described.has(name))
}

/** CLP-011 rule 8: the same check for the host entries. */
export function missingHostDisclosure(manifestHosts: readonly string[]): readonly string[] {
  const described = new Set(EXTENSION_HOST_PERMISSIONS)
  return manifestHosts.filter((host) => !described.has(host))
}

/** CLP-011 rule 6: scripting and activeTab are absent until a feature needs them. */
export function hasPreviewPermissions(manifestPermissions: readonly string[]): boolean {
  return manifestPermissions.includes('scripting') || manifestPermissions.includes('activeTab')
}

/** CLP-011 rule 7: the Clip only mode needs no all sites access. */
export const CLIP_ONLY_PERMISSIONS: readonly string[] = ['contextMenus', 'storage']
export const CLIP_ONLY_HOSTS: readonly string[] = ['http://127.0.0.1/*', 'http://localhost/*']

export function clipOnlyMode(): {
  permissions: readonly string[]
  hosts: readonly string[]
  includesAllUrls: false
} {
  return { permissions: CLIP_ONLY_PERMISSIONS, hosts: CLIP_ONLY_HOSTS, includesAllUrls: false }
}

/** CLP-011 rule 4: blocked.html is reachable from every page, which the disclosure states. */
export function blockedPageExposure(): {
  template: 'capture.permission.blockedPage'
  reachableFromAnySite: true
} {
  return { template: 'capture.permission.blockedPage', reachableFromAnySite: true }
}
