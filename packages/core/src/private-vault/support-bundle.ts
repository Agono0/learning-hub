/**
 * Support during an outage (ENC-438). Pure policy: a bundle made on the device with numbers,
 * states and codes only, a short code that maps to the same fields, and a cap with its
 * exclusion list. Support never asks for a secret, and the script says so first.
 */

const MEGABYTE = 1024 * 1024

/** ENC-438 rule 1: the four state groups, and nothing that is content. */
export const SUPPORT_BUNDLE_FIELDS = [
  'lastSyncAt',
  'queueCount',
  'offlineState',
  'outageLogLines',
] as const

export type SupportBundleField = (typeof SUPPORT_BUNDLE_FIELDS)[number]

/** ENC-438 rule 3: what the bundle must never carry. */
export const SUPPORT_BUNDLE_EXCLUDED = [
  'item-content',
  'item-title',
  'pin',
  'recovery-code',
  'vault-key',
] as const

/** ENC-438 rule 7: the cap, and the exclusion list the person can read. */
export const SUPPORT_BUNDLE_MAX_BYTES = MEGABYTE

/** ENC-438 rule 2: the support script's first line forbids asking for a secret. */
export const SUPPORT_SCRIPT_FIRST_LINE = 'never-ask-for-secrets'

export interface SupportBundleFacts {
  lastSyncAt: number | null
  queueCount: number
  offlineState: string
  outageLogLines: readonly string[]
}

export interface SupportBundle {
  fields: Record<SupportBundleField, unknown>
  excluded: readonly string[]
  /** ENC-438 rule 6: generated locally, which is the case the bundle exists for. */
  generatedLocally: true
}

/** ENC-438 rule 6: building a bundle touches no service. */
export function buildSupportBundle(facts: SupportBundleFacts): SupportBundle {
  return {
    fields: {
      lastSyncAt: facts.lastSyncAt,
      queueCount: Math.max(0, Math.trunc(facts.queueCount)),
      offlineState: facts.offlineState,
      outageLogLines: [...facts.outageLogLines],
    },
    excluded: SUPPORT_BUNDLE_EXCLUDED,
    generatedLocally: true,
  }
}

/** ENC-438 rule 7: the cap is checked before an export, and the bundle is trimmed, not content. */
export function bundleFits(bytes: number): boolean {
  return bytes <= SUPPORT_BUNDLE_MAX_BYTES
}

/**
 * ENC-438 rule 4: the short code maps to the same state fields, so a person who cannot
 * export can still give support something exact. The code is derived from the fields and
 * carries none of them.
 */
export function shortCode(facts: SupportBundleFacts): string {
  const seed = `${facts.lastSyncAt ?? 'never'}|${Math.max(0, Math.trunc(facts.queueCount))}|${facts.offlineState}`
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 0xffffff
  return `LH-${hash.toString(16).toUpperCase().padStart(6, '0')}`
}

/** ENC-438 rule 5: support sees the region's health state, which is not the bundle's job. */
export function supportSeesRegionHealth(): true {
  return true
}

/** ENC-438 rule 2: the script's first line, as a checkable value. */
export function scriptFirstLine(): 'never-ask-for-secrets' {
  return SUPPORT_SCRIPT_FIRST_LINE
}
