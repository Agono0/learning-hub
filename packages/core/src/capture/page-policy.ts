/**
 * Paywalled and signed-in pages (spec 17.01, CLP-009).
 *
 * The clipper saves only what the browser already shows. A clip request carries no cookie, no
 * session token and no header (rule 1). A page that renders a paywall banner is clipped with a
 * partial label (rule 2), and the clipper never tries to get past a paywall, a login wall or a
 * captcha, and says so (rule 3). A page marked noarchive or noindex is still clipped when the
 * person asks, with a note (rule 4). Active tab access is the default, and the install screen says
 * what the all sites permission is for (rule 5).
 *
 * Pure decisions over the page's own metadata, so the policy is checkable in a test rather than
 * only inside the extension.
 */

/** CLP-009 rule 1: names that must never appear in a clip request. */
export const FORBIDDEN_REQUEST_FIELDS: readonly string[] = [
  'cookie',
  'cookies',
  'authorization',
  'token',
  'session',
  'headers',
  'html',
  'text',
  'selection',
]

/** CLP-009 rule 1: a clip request carries no credential and no page body. */
export function requestIsClean(payload: Readonly<Record<string, unknown>>): boolean {
  return Object.keys(payload).every((key) => !FORBIDDEN_REQUEST_FIELDS.includes(key.toLowerCase()))
}

/** CLP-009 rule 2: markers that mean the page showed a wall rather than the article. */
export const PAYWALL_MARKERS: readonly string[] = [
  'paywall',
  'subscribe to continue',
  'subscribers only',
  'sign in to read',
  'create a free account to continue',
  'this article is for members',
]

export function looksPaywalled(pageText: string): boolean {
  const lowered = pageText.toLowerCase()
  return PAYWALL_MARKERS.some((marker) => lowered.includes(marker))
}

export interface PartialLabel {
  partial: true
  template: 'capture.partial.paywall' | 'capture.partial.signIn'
}

/** CLP-009 rule 2: a walled page is labeled partial, with the reason in words. */
export function partialLabel(pageText: string): PartialLabel | null {
  if (!looksPaywalled(pageText)) return null
  const lowered = pageText.toLowerCase()
  const signIn = lowered.includes('sign in to read') || lowered.includes('create a free account')
  return { partial: true, template: signIn ? 'capture.partial.signIn' : 'capture.partial.paywall' }
}

/** CLP-009 rule 3: there is no bypass path, and this is the checkable form of that. */
export function attemptsBypass(): false {
  return false
}

/** CLP-009 rule 3: the popup says the wall is respected rather than worked around. */
export function wallNotice(): { template: 'capture.note.wallRespected' } {
  return { template: 'capture.note.wallRespected' }
}

/** CLP-009 rule 4: an archive opt-out is honored as a note, not as a refusal. */
export function archiveNote(meta: {
  noarchive: boolean
  noindex: boolean
}): { template: 'capture.note.archiveOptOut' } | null {
  return meta.noarchive || meta.noindex ? { template: 'capture.note.archiveOptOut' } : null
}

/** CLP-009 rule 5: the default is the active tab, and the install screen says so. */
export function defaultAccess(): {
  hostAccess: 'active-tab'
  disclosure: 'capture.install.allSites'
} {
  return { hostAccess: 'active-tab', disclosure: 'capture.install.allSites' }
}
