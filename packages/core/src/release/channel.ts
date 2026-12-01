/**
 * Release channels (spec 22/07 REL-801, REL-808).
 *
 * A build knows which channel it came from, and the channel decides what the
 * build may do. The matrix is the whole rule: a store build never self-updates
 * (the store owns updates), a beta build never runs a destructive migration
 * without a backup, and no channel gets a capability it did not declare.
 */

import type { ReleaseChannel } from './version'

export const RELEASE_CHANNELS: readonly ReleaseChannel[] = ['dev', 'beta', 'store', 'prod']

export const CHANNEL_CAPABILITIES = [
  'self-update',
  'crash-upload',
  'telemetry',
  'experiments',
  'debug-menu',
  'store-submission',
] as const

export type ChannelCapability = (typeof CHANNEL_CAPABILITIES)[number]

/**
 * Who may do what. `store` is the Play Store / App Store build: the store
 * delivers updates, so the in-app updater is off. `prod` is a direct download
 * (Windows installer, APK from the site): it updates itself.
 */
export const CHANNEL_MATRIX: Readonly<Record<ReleaseChannel, readonly ChannelCapability[]>> = {
  dev: ['crash-upload', 'telemetry', 'experiments', 'debug-menu'],
  beta: ['self-update', 'crash-upload', 'telemetry', 'experiments'],
  store: ['crash-upload', 'telemetry', 'store-submission'],
  prod: ['self-update', 'crash-upload', 'telemetry'],
}

/** Throws on a channel this build does not know. */
export function assertChannel(channel: string): asserts channel is ReleaseChannel {
  if (!RELEASE_CHANNELS.includes(channel as ReleaseChannel)) {
    throw new Error(`Unknown release channel "${channel}"`)
  }
}

/** Whether a channel may use a capability. An unknown channel gets nothing. */
export function channelAllows(channel: ReleaseChannel, capability: ChannelCapability): boolean {
  return CHANNEL_MATRIX[channel].includes(capability)
}

/** Every capability a channel lacks, for a settings screen that must not lie. */
export function channelDenials(channel: ReleaseChannel): ChannelCapability[] {
  return CHANNEL_CAPABILITIES.filter((capability) => !channelAllows(channel, capability))
}

export const BETA_FORBIDDEN_ACTIONS = [
  'destructive-migration-without-backup',
  'charge-a-user',
  'publish-a-material',
  'delete-an-account',
] as const

export type BetaForbiddenAction = (typeof BETA_FORBIDDEN_ACTIONS)[number]

/**
 * What a beta build may never do (REL-808): anything irreversible, anything
 * that spends a user's money, or anything that reaches another person. A beta
 * is for the person who installed it, and it must stay reversible.
 */
export function betaGuard(action: BetaForbiddenAction): { allowed: boolean; reason: string } {
  return {
    allowed: false,
    reason: `A beta build may not ${action.replace(/-/g, ' ')}`,
  }
}

/** Whether a build from this channel may offer an in-app update. */
export function maySelfUpdate(channel: ReleaseChannel): boolean {
  return channelAllows(channel, 'self-update')
}
