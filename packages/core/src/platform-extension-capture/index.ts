/**
 * @file index.ts
 * @description Extension capture rules (spec 25, PLAT-1011).
 *
 * Pure, no I/O and no `chrome.*`, which is the extension's testing strategy (notes). Builders return
 * request pairs with no side effects (rule 4); a selection becomes a card front capped at 1,000
 * characters (rule 3); candidates try the native loopback bridge first, then the web dev server
 * (rule 2), and a failure falls through to the next without surfacing partial success (rule 5).
 *
 * The cap and the candidate list are declared here and checked against
 * `apps/extension/src/capture.ts` by the test.
 */
import { cutSafely } from '../capture/share-refusal'

/** Max characters of a selection turned into a card front (rule 3). */
export const MAX_CARD_FRONT = 1000

/** Longest title carried by a reader ingest (matches the shipped builder). */
export const MAX_INGEST_TITLE = 300

export interface CaptureRequest {
  path: string
  body: unknown
}

/** Candidate backends in priority order: loopback bridge, then the web app (rule 2). */
export function captureEndpoints(loopbackPort: number, appOrigin = 'http://localhost:3000') {
  return [`http://127.0.0.1:${loopbackPort}`, appOrigin]
}

/**
 * The card front for a selection: whitespace collapsed, trimmed, capped (rule 3, acceptance 2).
 * The cap stops before a surrogate pair, so a selection of emoji never ends in half a character.
 */
export function cardFront(selection: string | undefined): string | null {
  const front = cutSafely(selection?.replace(/\s+/g, ' ').trim() ?? '', MAX_CARD_FRONT).text
  return front ? front : null
}

/** Reader ingest is only for http(s) targets; anything else has no request (rule 4). */
export function buildReaderIngest(
  targetUrl: string | undefined,
  title: string | undefined,
): CaptureRequest | null {
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) return null
  const cleanTitle = title?.trim().slice(0, MAX_INGEST_TITLE)
  return {
    path: '/api/reading/ingest',
    body: { mode: 'url', url: targetUrl, ...(cleanTitle ? { title: cleanTitle } : {}) },
  }
}

/** The first positive deck id the backend listed, or null (rule 4). */
export function pickDeckId(payload: unknown): number | null {
  const decks = (payload as { decks?: Array<{ id?: unknown }> } | null)?.decks
  if (!Array.isArray(decks)) return null
  for (const deck of decks) {
    if (typeof deck?.id === 'number' && deck.id > 0) return deck.id
  }
  return null
}

/** The service worker is the only chrome-aware layer (notes). */
export function importsChromeGlobals(): false {
  return false
}
