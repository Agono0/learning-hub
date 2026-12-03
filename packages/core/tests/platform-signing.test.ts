import { describe, expect, it } from 'vitest'
import {
  LINUX_V1_FORMATS,
  checksumsPublished,
  debugKeystoreShipped,
  directApkSigningKey,
  entitlementJustified,
  iosAdHocChannel,
  postInstallNeedsExtraRoot,
  supportedPathGatekeeperWarning,
  unsignedBuildReachesUsers,
  unstapledBuildReleasable,
  versionCodeValid,
  windowsStoreInScope,
} from '../src/platform-signing'

describe('keystores and channels', () => {
  it('never ships debug keys and signs direct APKs with the Play key (PLAT-230)', () => {
    expect(debugKeystoreShipped()).toBe(false)
    expect(directApkSigningKey()).toBe('same-as-play')
  })

  it('increases version codes monotonically (PLAT-230 rule 3)', () => {
    expect(versionCodeValid(101, 100)).toBe(true)
    expect(versionCodeValid(100, 100)).toBe(false)
    expect(versionCodeValid(50, 100)).toBe(false)
  })

  it('rules out ad-hoc iOS and store Windows channels (PLAT-231, PLAT-232)', () => {
    expect(iosAdHocChannel()).toBe(false)
    expect(windowsStoreInScope()).toBe(false)
    expect(unsignedBuildReachesUsers()).toBe(false)
  })

  it('requires entitlement justifications (PLAT-231 rule 4)', () => {
    expect(entitlementJustified('local network discovery')).toBe(true)
    expect(entitlementJustified(' ')).toBe(false)
  })
})

describe('macos and linux', () => {
  it('fails unstapled releases and never warns on supported paths (PLAT-233)', () => {
    expect(unstapledBuildReleasable()).toBe(false)
    expect(supportedPathGatekeeperWarning()).toBe(false)
  })

  it('ships appimage and deb with published checksums (PLAT-234)', () => {
    expect(LINUX_V1_FORMATS).toEqual(['appimage', 'deb'])
    expect(checksumsPublished()).toBe(true)
    expect(postInstallNeedsExtraRoot()).toBe(false)
  })
})
