import { describe, expect, it } from 'vitest'
import {
  PUSH_ENVIRONMENTS,
  PUSH_PLATFORMS,
  credentialScope,
  leakedCredential,
  pushPayload,
  revokeCredential,
} from '../src/notifications/push'

describe('credential scope', () => {
  it('is per platform per environment and never in the app bundle', () => {
    const scope = credentialScope({ platform: 'ios', environment: 'production' })
    expect(scope.scope).toBe('ios:production')
    expect(scope.crossesEnvironments).toBe(false)
    expect(scope.inTheSecretStore).toBe(true)
    expect(scope.inTheAppBundle).toBe(false)
  })

  it('covers three platforms and two environments', () => {
    expect(PUSH_PLATFORMS.length).toBe(3)
    expect(PUSH_ENVIRONMENTS).toEqual(['staging', 'production'])
  })
})

describe('payload', () => {
  it('carries a label only unless previews are on', () => {
    const quiet = pushPayload({ previewsEnabled: false })
    expect(quiet.fields).toEqual(['label'])
    expect(quiet.carriesContent).toBe(false)
    expect(quiet.carriesAnItemTitle).toBe(false)
    const preview = pushPayload({ previewsEnabled: true })
    expect(preview.fields).toEqual(['label', 'preview'])
    expect(preview.carriesContent).toBe(true)
  })
})

describe('leaked credential', () => {
  it('can send but cannot read or decrypt', () => {
    const leaked = leakedCredential()
    expect(leaked.canSendMessages).toBe(true)
    expect(leaked.canReadData).toBe(false)
    expect(leaked.canDecryptAVaultItem).toBe(false)
  })
})

describe('revocation', () => {
  it('rotates the credential and purges the endpoints', () => {
    const revoked = revokeCredential({ endpoints: 12 })
    expect(revoked.rotatesTheCredential).toBe(true)
    expect(revoked.purgesTheEndpoints).toBe(true)
    expect(revoked.endpointsPurged).toBe(12)
    expect(revokeCredential({ endpoints: -4 }).endpointsPurged).toBe(0)
  })
})
