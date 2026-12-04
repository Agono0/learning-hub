'use client'

/**
 * What this device remembered about each capture permission (CAP-23, spec 17.06 CAP-008).
 *
 * The rules live in `@learning-hub/core/capture/capture-consent`: one question per kind, a denial
 * that disables only that kind with a way back, and a permission revoked in the browser noticed on
 * the next use. This is the browser half: where the answer is kept, and how the browser's own
 * permission state is read without asking for it.
 *
 * The answer is one localStorage object keyed by feature, so the microphone and the camera are
 * answered separately and neither can answer for the other. A storage that refuses to write (private
 * mode, a blocked origin) keeps the answer for this page only: the person is asked again next time,
 * which is the safe direction to fail in.
 *
 * `permissionState` never prompts. `navigator.permissions.query` reports what the browser already
 * holds, and a browser without it answers `unknown`, which the caller treats as "no news" rather than
 * as a revocation.
 */
import type { CapturePermission, ConsentRecord } from '@learning-hub/core/capture'

/** The one storage key. Bumping the version forgets every answer, which is a deliberate reset. */
export const CONSENT_KEY = 'lh.capture.consent.v1'

type Answers = Partial<Record<CapturePermission, ConsentRecord>>

type ConsentStorage = Pick<Storage, 'getItem' | 'setItem'>

/** Answers kept in this page when the browser refuses to store them. */
let memory: Answers = {}

function read(storage: ConsentStorage | null): Answers {
  if (storage === null) return memory
  try {
    const raw = JSON.parse(storage.getItem(CONSENT_KEY) ?? '{}') as unknown
    if (raw === null || typeof raw !== 'object') return memory
    const out: Answers = {}
    for (const [feature, value] of Object.entries(raw as Record<string, unknown>)) {
      if (value === 'granted' || value === 'declined' || value === 'blocked')
        out[feature as CapturePermission] = value
    }
    return out
  } catch {
    return memory
  }
}

/** The answer this device kept for one kind, or null when it has never been asked. */
export function readConsent(
  feature: CapturePermission,
  storage: ConsentStorage | null = typeof window === 'undefined' ? null : window.localStorage,
): ConsentRecord | null {
  return read(storage)[feature] ?? null
}

/** Records the answer for one kind. Returns false when the browser refused to keep it. */
export function writeConsent(
  feature: CapturePermission,
  record: ConsentRecord,
  storage: ConsentStorage | null = typeof window === 'undefined' ? null : window.localStorage,
): boolean {
  const next: Answers = { ...read(storage), [feature]: record }
  memory = next
  if (storage === null) return false
  try {
    storage.setItem(CONSENT_KEY, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

/** Forgets one kind's answer, which is the "turn it back on" way back on our own screen. */
export function forgetConsent(
  feature: CapturePermission,
  storage: ConsentStorage | null = typeof window === 'undefined' ? null : window.localStorage,
): void {
  const next = { ...read(storage) }
  delete next[feature]
  memory = next
  if (storage === null) return
  try {
    storage.setItem(CONSENT_KEY, JSON.stringify(next))
  } catch {
    // The page-level copy above still holds for this session.
  }
}

/** What the browser currently holds for one kind. `unknown` is a browser that will not say. */
export type BrowserPermission = 'granted' | 'denied' | 'prompt' | 'unknown'

/**
 * The browser's own permission state, read without prompting. A browser that does not expose
 * `permissions.query` for this name answers `unknown`, so a caller never treats silence as a
 * revocation and never turns a working microphone into a settings link.
 */
export async function permissionState(
  feature: Exclude<CapturePermission, 'clipboard'>,
): Promise<BrowserPermission> {
  try {
    const permissions = navigator.permissions as
      | { query?: (d: { name: string }) => Promise<{ state: string }> }
      | undefined
    if (!permissions?.query) return 'unknown'
    const status = await permissions.query({ name: feature })
    if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt')
      return status.state
    return 'unknown'
  } catch {
    return 'unknown'
  }
}
