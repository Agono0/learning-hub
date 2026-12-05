import { describe, expect, it } from 'vitest'
import {
  LINK_STATES,
  SEARCH_FIXTURE_LANGUAGES,
  SEARCH_TOKENIZER_VERIFIED_PER_PLATFORM,
  SYSTEM_SEARCH_SURFACES,
  arabicSearchUsesNormalization,
  breakingCliChangeBumpsMajor,
  brokenAssociationFilePages,
  cjkSearchNeedsSpaces,
  cliAccepted,
  customSchemeFallsBackToWeb,
  expiredShareState,
  expiryEnforcedByClientClock,
  foregroundResumesDeferred,
  futureIntegrationNeedsMinimization,
  mcpClientSupport,
  mcpToolDescription,
  mcpToolDescriptionComplete,
  mcpToolsMergeOverlapping,
  movedItemResolves,
  notFoundView,
  pinFailureCode,
  pinOverrideAllowed,
  pinRotationOverlaps,
  pinningPolicy,
  sharerSeesExpiry,
  systemSearchIndexed,
  throttledTransferState,
  universalLinkFallback,
  unknownCapabilityOutcome,
  versionSkewInMachineOutput,
} from '../src/platform-integrations-edge'

describe('System search scope (PLAT-311..313)', () => {
  it('indexes nothing in v1, so an upgrade needs no cleanup (rules 1 and 4)', () => {
    expect(SYSTEM_SEARCH_SURFACES).toEqual(['windows-search', 'android-app-search', 'spotlight'])
    expect(systemSearchIndexed('spotlight')).toBe(false)
    expect(systemSearchIndexed('windows-search')).toBe(false)
  })

  it('keeps a future integration under the minimization rules (rule 3)', () => {
    expect(futureIntegrationNeedsMinimization()).toBe(true)
  })
})

describe('Dead and moved links (PLAT-539)', () => {
  it('lands on a not-found view that reveals nothing (rules 1 and 2)', () => {
    expect(LINK_STATES).toEqual(['resolved', 'not-found', 'expired'])
    expect(notFoundView()).toEqual({
      state: 'not-found',
      searchAffordance: true,
      revealsExistence: false,
    })
  })

  it('resolves a moved item through its stable id (rule 3)', () => {
    expect(movedItemResolves(true)).toBe('resolved')
    expect(movedItemResolves(false)).toBe('not-found')
  })
})

describe('Universal link fallbacks (PLAT-542)', () => {
  it('falls back to web content or an install prompt (rules 1 and 2)', () => {
    expect(universalLinkFallback(true)).toBe('web-content')
    expect(universalLinkFallback(false)).toBe('install-prompt')
  })

  it('never falls back for a custom scheme and pages on a broken association file (rules 3, 4)', () => {
    expect(customSchemeFallsBackToWeb()).toBe(false)
    expect(brokenAssociationFilePages()).toBe(true)
  })
})

describe('Expired and revoked shares (PLAT-544)', () => {
  it('shows one expired state with no reason detail (rules 1 and 2)', () => {
    expect(expiredShareState('expired')).toEqual({ state: 'expired', reasonDetail: null })
    expect(expiredShareState('revoked')).toEqual({ state: 'expired', reasonDetail: null })
  })

  it('never trusts the client clock alone and shows expiry to the sharer (rules 3 and 4)', () => {
    expect(expiryEnforcedByClientClock()).toBe(false)
    expect(sharerSeesExpiry()).toBe(true)
  })
})

describe('Search localization (PLAT-631)', () => {
  it('keeps tokenizers unverified per platform and covers the fixture languages (rules 1 and 4)', () => {
    expect(SEARCH_TOKENIZER_VERIFIED_PER_PLATFORM).toBe(false)
    expect(SEARCH_FIXTURE_LANGUAGES).toEqual(['en', 'ar', 'zh', 'ja'])
  })

  it('normalizes Arabic and needs no spaces for CJK (rules 2 and 3)', () => {
    expect(arabicSearchUsesNormalization()).toBe(true)
    expect(cjkSearchNeedsSpaces()).toBe(false)
  })
})

describe('CLI version compatibility (PLAT-694)', () => {
  it('rejects a CLI below the minimum version (rule 1)', () => {
    expect(cliAccepted(3, 2)).toBe(true)
    expect(cliAccepted(1, 2)).toBe(false)
  })

  it('warns in machine output and bumps major on a breaking change (rules 2 and 3)', () => {
    expect(versionSkewInMachineOutput()).toBe(true)
    expect(breakingCliChangeBumpsMajor()).toBe(true)
  })
})

describe('MCP client compatibility (PLAT-714, PLAT-720)', () => {
  it('lists tested client versions and degrades unknown capabilities (rules 1 and 2)', () => {
    expect(mcpClientSupport('reference-client', '1.4.0')).toEqual({
      client: 'reference-client',
      testedVersion: '1.4.0',
    })
    expect(unknownCapabilityOutcome()).toBe('degrade-safely')
  })

  it('requires complete tool descriptions with parameter examples (PLAT-720 rules 1 and 2)', () => {
    expect(mcpToolDescriptionComplete(mcpToolDescription('search', 'Search notes', 2))).toBe(true)
    expect(mcpToolDescriptionComplete(mcpToolDescription('search', 'Search notes', 0))).toBe(false)
  })

  it('merges overlapping tools (rule 3)', () => {
    expect(mcpToolsMergeOverlapping(true)).toBe('merge')
    expect(mcpToolsMergeOverlapping(false)).toBe('keep')
  })
})

describe('Background network limits (PLAT-757)', () => {
  it('surfaces a throttled transfer as deferred and resumes in the foreground (rules 2 and 3)', () => {
    expect(throttledTransferState()).toBe('deferred')
    expect(foregroundResumesDeferred()).toBe(true)
  })
})

describe('Certificate pinning (PLAT-758)', () => {
  it('documents pins and rotation with a refuse-and-explain failure (rule 1)', () => {
    expect(pinningPolicy(['sha256/abc'], 'rotate 30 days ahead')).toEqual({
      pins: ['sha256/abc'],
      rotationPlan: 'rotate 30 days ahead',
      failureBehavior: 'refuse-and-explain',
    })
  })

  it('distinguishes a pin failure, overlaps rotation and limits overrides to dev builds', () => {
    expect(pinFailureCode()).toBe('pin-mismatch')
    expect(pinRotationOverlaps()).toBe(true)
    expect(pinOverrideAllowed(false)).toBe(false)
    expect(pinOverrideAllowed(true)).toBe(true)
  })
})
