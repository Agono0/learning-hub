/**
 * Where recognition runs, and what has to be true before a page image leaves the device
 * (spec 18/15 TLR-007).
 *
 * The default path is local recognition with no network request (rule 1). When no local model covers
 * the chosen language the app says recognition is unavailable and offers nothing else by default
 * (rule 2). A server side run is a separate consent that names the pages, the purpose and the
 * retention, is off until the user turns it on, is per document rather than global, and expires when
 * the run finishes (rules 3 and 4).
 *
 * This module is the guard, not the transport: it decides whether a run may be sent, and the run
 * row records the consent it was sent under (rule 5). Nothing here reads the network.
 */

/** Rule 2: the two answers a device gives about local recognition. There is no third. */
export type RecognitionPath = 'local' | 'unavailable'

/** Rule 2: local when a model covers the language, otherwise unavailable. */
export function recognitionPath(localModelAvailable: boolean): RecognitionPath {
  return localModelAvailable ? 'local' : 'unavailable'
}

export interface ServerConsent {
  /** Rule 4: consent is per document, so the document it was given for is part of it. */
  documentId: string
  /** Rule 3: the consent names the pages it covers. */
  pages: string[]
  /** Rule 3: why the pages would be sent, in the words the user agreed to. */
  purpose: string
  /** Rule 3: how long the pages may be held. Zero means they are not held after the run. */
  retentionDays: number
  grantedAtMs: number
  /** Rule 4: consent expires when the run finishes. Null until the run ends. */
  expiresAtMs: number | null
}

/** Rule 3: off until the user turns it on, and never a default. */
export const DEFAULT_SERVER_CONSENT: ServerConsent | null = null

export type ConsentRefusal =
  | 'local-unavailable'
  | 'consent-missing'
  | 'consent-other-document'
  | 'consent-other-pages'
  | 'consent-expired'

export interface ServerRunRequest {
  documentId: string
  pages: readonly string[]
  consent: ServerConsent | null
  nowMs: number
}

/**
 * Rules 3 and 4: the guard a server run passes before a single page image is read. A consent for
 * another document, for other pages, or one that has expired is no consent.
 */
export function checkServerRun(
  request: ServerRunRequest,
): { ok: true } | { ok: false; reason: ConsentRefusal } {
  const consent = request.consent
  if (!consent) return { ok: false, reason: 'consent-missing' }
  if (consent.documentId !== request.documentId)
    return { ok: false, reason: 'consent-other-document' }
  if (consent.pages.length === 0) return { ok: false, reason: 'consent-other-pages' }
  const covered = request.pages.every((page) => consent.pages.includes(page))
  if (!covered) return { ok: false, reason: 'consent-other-pages' }
  if (consent.expiresAtMs !== null && request.nowMs >= consent.expiresAtMs)
    return { ok: false, reason: 'consent-expired' }
  return { ok: true }
}

export interface ConsentInput {
  documentId: string
  pages: readonly string[]
  purpose: string
  retentionDays: number
  nowMs: number
}

/**
 * Rule 3: a consent the user gave. It is refused when it names no pages, no purpose, or a retention
 * that is not a number of days, because a consent that does not say those things is not a consent.
 */
export function grantConsent(input: ConsentInput): ServerConsent {
  const pages = [...input.pages]
  if (pages.length === 0) throw new Error('consent names no pages')
  if (!input.purpose.trim()) throw new Error('consent names no purpose')
  if (!Number.isFinite(input.retentionDays) || input.retentionDays < 0)
    throw new Error('consent has no retention')
  return {
    documentId: input.documentId,
    pages,
    purpose: input.purpose.trim(),
    retentionDays: Math.round(input.retentionDays),
    grantedAtMs: input.nowMs,
    expiresAtMs: null,
  }
}

/** Rule 4: the consent ends with the run that was sent under it. */
export function expireWithRun(consent: ServerConsent, finishedAtMs: number): ServerConsent {
  return { ...consent, expiresAtMs: finishedAtMs }
}

/** Rule 5: what the run row keeps, so a sent run can always say what it was sent under. */
export interface ConsentRecord {
  pages: string[]
  purpose: string
  retentionDays: number
  grantedAtMs: number
}

export function consentRecord(consent: ServerConsent): ConsentRecord {
  return {
    pages: [...consent.pages],
    purpose: consent.purpose,
    retentionDays: consent.retentionDays,
    grantedAtMs: consent.grantedAtMs,
  }
}

/**
 * Rule 7: turning the server option off deletes the page images held from previous runs. The pages
 * to delete are every page a consented run sent, which is what this returns.
 */
export function pagesToDeleteOnDisable(
  sentRuns: readonly { pages: readonly string[] }[],
): string[] {
  const out = new Set<string>()
  for (const run of sentRuns) for (const page of run.pages) out.add(page)
  return [...out]
}

/**
 * Rule 6: page images are never used to improve a model. Training is a separate consent that says
 * so, and no run carries one, so this is always false today.
 */
export function permitsTraining(_consent: ServerConsent): boolean {
  return false
}
