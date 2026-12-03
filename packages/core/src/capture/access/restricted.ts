/**
 * CPA-007: restricted pages and honest failure. Only an http(s) target produces a request, a refused
 * page says what to do instead, and nothing is retried (spec 17.11).
 */
const ALLOWED_SCHEMES = ['http:', 'https:']

/** Proposal from the entry: refuse the browser store hosts by name, since they answer with a wall. */
export const REFUSED_HOSTS = [
  'chromewebstore.google.com',
  'chrome.google.com',
  'addons.mozilla.org',
  'microsoftedge.microsoft.com',
]

export type UrlVerdict = 'clippable' | 'wrong-scheme' | 'refused-host' | 'invalid'

/** Rules 1 and 3: a scheme test, case insensitive, with no script and no page content needed. */
export function urlVerdict(url: string): UrlVerdict {
  const trimmed = url.trim()
  if (trimmed === '') return 'invalid'
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return 'invalid'
  }
  if (!ALLOWED_SCHEMES.includes(parsed.protocol)) return 'wrong-scheme'
  if (REFUSED_HOSTS.includes(parsed.host.toLowerCase())) return 'refused-host'
  return 'clippable'
}

/** Rule 5: one line naming the alternative, shown once, with no retry. */
export function refusalMessage(verdict: UrlVerdict): {
  template: string | null
  namesAlternative: boolean
  retries: false
} {
  if (verdict === 'clippable') return { template: null, namesAlternative: false, retries: false }
  return {
    template: 'capture.a11y.access.refusedPage',
    namesAlternative: true,
    retries: false,
  }
}

/** Rule 3: a link click saves the target without a title; a page click cuts the title to 300. */
export function clickRequest(context: 'page' | 'link' | 'selection'): {
  hasTitle: boolean
  titleMax: number
} {
  return { hasTitle: context !== 'link', titleMax: 300 }
}

/** Rule 7: a login wall or a partial page is the server's verdict, not the extension's. */
export function serverWord(): { template: string; decidedBy: 'server' } {
  return { template: 'capture.a11y.access.publicPage', decidedBy: 'server' }
}

/** Rule 8: a capped item carries the server's truncation word. */
export function truncationWord(truncated: boolean): { template: string | null } {
  return { template: truncated ? 'capture.a11y.access.truncated' : null }
}
