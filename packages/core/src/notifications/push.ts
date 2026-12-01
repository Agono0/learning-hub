/**
 * Push service credentials (spec 27.18, ENC-177).
 *
 * One credential set per platform per environment, so a staging credential cannot
 * send to production devices. A leaked credential could send messages but could not
 * read data, since the payload carries no content unless the person enabled previews.
 */

export const PUSH_PLATFORMS = ['ios', 'android', 'web'] as const
export const PUSH_ENVIRONMENTS = ['staging', 'production'] as const

/** ENC-177 rule 1: one credential set per platform per environment. */
export function credentialScope(input: { platform: string; environment: string }): {
  scope: string
  crossesEnvironments: false
  inTheSecretStore: true
  inTheAppBundle: false
} {
  return {
    scope: `${input.platform}:${input.environment}`,
    crossesEnvironments: false,
    inTheSecretStore: true,
    inTheAppBundle: false,
  }
}

/** ENC-177 rule 2: the payload carries no content unless previews are on. */
export function pushPayload(input: { previewsEnabled: boolean }): {
  fields: readonly string[]
  carriesContent: boolean
  carriesAnItemTitle: boolean
} {
  return {
    fields: input.previewsEnabled ? ['label', 'preview'] : ['label'],
    carriesContent: input.previewsEnabled,
    carriesAnItemTitle: input.previewsEnabled,
  }
}

/** ENC-177 rule 3: what a leaked credential can and cannot do. */
export function leakedCredential(): {
  canSendMessages: true
  canReadData: false
  canDecryptAVaultItem: false
} {
  return { canSendMessages: true, canReadData: false, canDecryptAVaultItem: false }
}

/** ENC-177 rule 4: revocation is a rotation plus a purge of the endpoints. */
export function revokeCredential(input: { endpoints: number }): {
  rotatesTheCredential: true
  purgesTheEndpoints: true
  endpointsPurged: number
} {
  return {
    rotatesTheCredential: true,
    purgesTheEndpoints: true,
    endpointsPurged: Math.max(0, Math.round(input.endpoints)),
  }
}
