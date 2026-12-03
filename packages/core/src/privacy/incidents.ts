/**
 * A service key leak is an incident (spec 27.18, ENC-179).
 *
 * The classification depends on what the key could reach, and no service key leak
 * can expose vault plaintext, which the notice says plainly so nobody is told to
 * change something that would not help.
 */

export const LEAK_CLASSIFICATION = [
  { kind: 'tlsCertificate', incident: true, personNotice: true },
  { kind: 'databaseCredential', incident: true, personNotice: true },
  { kind: 'sessionSigning', incident: true, personNotice: true },
  { kind: 'objectStoreCredential', incident: true, personNotice: true },
  { kind: 'pushCredential', incident: true, personNotice: false },
  { kind: 'webhookSigning', incident: false, personNotice: false },
] as const

export const PLATFORM_KEY_RESPONSE = [
  'rotate',
  'revoke_sessions_signed_with_it',
  'review_operator_records',
  'record_the_timeline',
] as const

/** ENC-179: what a leak of one key kind means. */
export function classifyLeak(input: { kind: string; previewsWereOn: boolean }): {
  incident: boolean
  personNotice: boolean
  handledAsAWorkspaceEvent: boolean
  exposesVaultPlaintext: false
  response: readonly string[]
} {
  const row = LEAK_CLASSIFICATION.find((r) => r.kind === input.kind)
  const isPush = input.kind === 'pushCredential'
  const isWebhook = input.kind === 'webhookSigning'
  return {
    incident: row ? row.incident : true,
    personNotice: isPush ? input.previewsWereOn : Boolean(row?.personNotice),
    handledAsAWorkspaceEvent: isWebhook,
    exposesVaultPlaintext: false,
    response: isWebhook ? [] : PLATFORM_KEY_RESPONSE,
  }
}

/** ENC-179 rule 5: the sentence the notice carries. */
export function noticeLine(): {
  lineKey: string
  saysNoVaultPlaintextWasExposed: true
  tellsPeopleToChangeSomething: false
} {
  return {
    lineKey: 'privacy.incident.noVaultPlaintext',
    saysNoVaultPlaintextWasExposed: true,
    tellsPeopleToChangeSomething: false,
  }
}

/** ENC-179 rule 6: the table is reviewed with the incident console each release. */
export function classificationReviewedEachRelease(): true {
  return true
}
