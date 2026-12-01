/**
 * Minimum supported version (spec 22/07 REL-806).
 *
 * An old build is told, in one sentence and with one action, that it is too old
 * to work with the current data. The check is pure so the app, the worker and
 * a release check all agree on what "supported" means.
 */

import { compareVersions, type ReleaseChannel } from './version'

export interface VersionSupportRule {
  readonly platform: string
  readonly minimum: string
  /** Where an update comes from for this platform. */
  readonly updateChannel: ReleaseChannel
  /** Why this floor exists; shown in the docs, not to the user. */
  readonly reason: string
}

/**
 * The floors. They move only with a change that an older build cannot read,
 * such as a schema migration with no compatibility path.
 */
export const MIN_SUPPORTED: readonly VersionSupportRule[] = [
  {
    platform: 'web',
    minimum: '0.1.0',
    updateChannel: 'prod',
    reason: 'The web build is served fresh; no floor has been raised yet.',
  },
  {
    platform: 'windows',
    minimum: '0.1.0',
    updateChannel: 'prod',
    reason: 'Direct download; the updater can move any older build forward.',
  },
  {
    platform: 'android',
    minimum: '0.1.0',
    updateChannel: 'prod',
    reason: 'Same as Windows; the APK updates in place.',
  },
]

export type SupportState = 'supported' | 'update-available' | 'unsupported' | 'unknown-platform'

export interface SupportVerdict {
  readonly state: SupportState
  /** A message key the UI translates; never a sentence. */
  readonly messageKey: string
  /** The version the user should move to, when one is known. */
  readonly targetVersion: string | null
  readonly updateChannel: ReleaseChannel | null
}

/** The rule for a platform, or undefined when the platform is not listed. */
export function supportRule(platform: string): VersionSupportRule | undefined {
  return MIN_SUPPORTED.find((rule) => rule.platform === platform)
}

/**
 * Decide what an old build is told. A version below the floor is unsupported
 * and gets the update action; an unknown platform is reported as unknown rather
 * than guessed into support.
 */
export function checkVersionSupport(
  platform: string,
  version: string,
  latestVersion?: string,
): SupportVerdict {
  const rule = supportRule(platform)
  if (!rule) {
    return {
      state: 'unknown-platform',
      messageKey: 'version.unknown-platform',
      targetVersion: null,
      updateChannel: null,
    }
  }
  if (compareVersions(version, rule.minimum) === -1) {
    return {
      state: 'unsupported',
      messageKey: 'version.unsupported',
      targetVersion: latestVersion ?? rule.minimum,
      updateChannel: rule.updateChannel,
    }
  }
  if (latestVersion && compareVersions(version, latestVersion) === -1) {
    return {
      state: 'update-available',
      messageKey: 'version.update-available',
      targetVersion: latestVersion,
      updateChannel: rule.updateChannel,
    }
  }
  return {
    state: 'supported',
    messageKey: 'version.supported',
    targetVersion: null,
    updateChannel: rule.updateChannel,
  }
}
