/**
 * @file validate.ts
 * @description What to do with a link that is unknown, malformed or not ours (spec 16.12 DPL-005).
 *
 * Most links that arrive are fine, and the ones that are not are the interesting case: a truncated link
 * from a mail client, a link to an item that has been deleted, and a link from another product that
 * happens to use a similar path. Each deserves a different answer, and none of them deserves a blank
 * screen.
 */

import { parseLink } from './index'

/** What a link turned out to be. */
export type LinkVerdict = 'ok' | 'foreign' | 'malformed' | 'unknown_target'

/**
 * Classifies a link before anything routes it.
 *
 * A link on another host is `foreign` rather than `malformed`, because the reader followed something
 * real and the app should say so rather than claim the link is broken. A link on our host whose path is
 * not in the map is `unknown_target`, which is what a deleted item or an older route looks like.
 */
export function validateLink(base: string, url: string): LinkVerdict {
  let parsed: URL
  let baseParsed: URL
  try {
    parsed = new URL(url)
    baseParsed = new URL(base)
  } catch {
    return 'malformed'
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'malformed'
  if (parsed.host !== baseParsed.host) return 'foreign'
  return parseLink(base, url) === null ? 'unknown_target' : 'ok'
}
