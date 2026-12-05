/**
 * Links that leave a template (VTB-360). A template can send the learner outside the app, so
 * every external address is checked before it is offered, and the learner's first confirmation
 * is remembered per template and per address on this device. These rules are pure: the runner
 * stores the confirmations, and this module decides what they mean.
 */

/** Longest query string (without the leading "?") a template link may carry (proposal). */
export const TEMPLATE_LINK_MAX_QUERY = 100

export type TemplateLinkProblem = 'invalid' | 'not-https' | 'query-too-long'

export type TemplateLinkCheck =
  { ok: true; url: string } | { ok: false; reason: TemplateLinkProblem }

/**
 * Only https addresses are offered. Credentials in the address are refused, and so is a query
 * string longer than the limit, because a long query is the usual carrier for tracking data.
 */
export function checkTemplateLink(raw: string): TemplateLinkCheck {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (url.protocol !== 'https:' || url.hostname.length === 0)
    return { ok: false, reason: 'not-https' }
  if (url.username !== '' || url.password !== '') return { ok: false, reason: 'invalid' }
  if (url.search.slice(1).length > TEMPLATE_LINK_MAX_QUERY) {
    return { ok: false, reason: 'query-too-long' }
  }
  return { ok: true, url: url.toString() }
}

/** Host of an address, lowercased, with one leading "www." removed so both spellings match. */
function comparableHost(host: string): string {
  const lower = host.toLowerCase()
  return lower.startsWith('www.') ? lower.slice(4) : lower
}

/** A visible link text that reads like a web address, e.g. "example.com/notes" or "https://x.org". */
const ADDRESS_LIKE = /^(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?:[/?#].*)?$/i

/**
 * True when the text the learner sees names one site and the address points at another. A text
 * that does not look like an address is never a mismatch. An address that cannot be read counts
 * as a mismatch, so it gets the warning too.
 */
export function linkTextMismatch(visibleText: string, href: string): boolean {
  const shown = ADDRESS_LIKE.exec(visibleText.trim())
  if (!shown) return false
  let target: URL
  try {
    target = new URL(href)
  } catch {
    return true
  }
  return comparableHost(shown[1] ?? '') !== comparableHost(target.hostname)
}

/** The key one confirmation is stored under: a template and an address, nothing else. */
export function templateLinkConfirmationKey(templateId: string, url: string): string {
  return JSON.stringify([templateId, url])
}

/** Has the learner already allowed this address for this template on this device? */
export function hasTemplateLinkConfirmation(
  templateId: string,
  url: string,
  confirmed: ReadonlySet<string>,
): boolean {
  return confirmed.has(templateLinkConfirmationKey(templateId, url))
}

/**
 * Drop the confirmations of one template for addresses it no longer uses. An update that changes
 * an address therefore asks again, and the old address does not linger in storage. Confirmations
 * of other templates are kept as they are.
 */
export function pruneTemplateLinkConfirmations(
  templateId: string,
  currentUrls: readonly string[],
  confirmed: ReadonlySet<string>,
): Set<string> {
  const keep = new Set(currentUrls.map((url) => templateLinkConfirmationKey(templateId, url)))
  const next = new Set<string>()
  for (const key of confirmed) {
    let parsed: unknown
    try {
      parsed = JSON.parse(key)
    } catch {
      next.add(key)
      continue
    }
    const owner = Array.isArray(parsed) ? parsed[0] : undefined
    if (owner !== templateId || keep.has(key)) next.add(key)
  }
  return next
}
