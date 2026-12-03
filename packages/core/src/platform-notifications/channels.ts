/**
 * @file channels.ts
 * @description Notification channels and their drift rules (spec 25, PLAT-180, PLAT-722, PLAT-907).
 *
 * Pure, no I/O. Channel IDs are stable English strings forever; names and descriptions localize
 * (PLAT-180 rule 4). The four groups mirror across Android and iOS (rules 1 and 2).
 */

export type NotificationChannel = 'reminders' | 'sync' | 'sharing' | 'account'

export const NOTIFICATION_CHANNELS: readonly NotificationChannel[] = [
  'reminders',
  'sync',
  'sharing',
  'account',
]

/** Importance per channel; sync activity is silent by default (PLAT-180 rule 3). */
export type ChannelImportance = 'default' | 'low'

export function channelImportance(channel: NotificationChannel): ChannelImportance {
  return channel === 'sync' ? 'low' : 'default'
}

/**
 * Reconcile the platform's channel registry with the app's definitions on upgrade or before a
 * post (PLAT-722, PLAT-907). Missing channels recreate with the original definition (722 rule 1);
 * user-renamed channels keep their id and are never duplicated (rule 2); user importance demotions
 * are respected permanently (rule 3); user-modified settings are never reset by updates
 * (907 rule 2).
 */
export interface ObservedChannel {
  id: string
  /** Importance the user set on the platform, if they changed it. */
  userImportance?: ChannelImportance
  renamedByUser?: boolean
}

export type ChannelDriftAction =
  | { kind: 'keep' }
  | { kind: 'recreate'; channel: NotificationChannel }
  | { kind: 'keep-user-importance' }

export function reconcileChannel(
  channel: NotificationChannel,
  observed: ObservedChannel | null,
): ChannelDriftAction {
  if (observed === null || observed.id !== channel) {
    return { kind: 'recreate', channel }
  }
  if (
    observed.userImportance !== undefined &&
    observed.userImportance !== channelImportance(channel)
  ) {
    return { kind: 'keep-user-importance' }
  }
  return { kind: 'keep' }
}

/**
 * Where a notification posts when its channel no longer exists: a documented fallback channel,
 * never silence (PLAT-907 rule 4).
 */
export function fallbackChannel(channel: NotificationChannel): NotificationChannel {
  return channel === 'account' ? 'account' : 'reminders'
}
