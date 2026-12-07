/**
 * The words for a notification channel, in the reader's language.
 *
 * Channel ids are stable English strings and their names and descriptions localize (PLAT-180 rule
 * 4), so every place that shows a channel has to ask the catalog. Two places showed one: the center
 * asked the catalog and fell back to the core English literal, and the details panel printed the
 * literal directly and never asked at all, so an Arabic reader got an English row name next to
 * Arabic labels. The fallback belongs in one function so the next panel cannot forget it.
 *
 * The fallback itself stays: a channel added to `NOTIFICATION_CHANNELS` before its copy lands still
 * shows its English name rather than a raw `notif.channel.*` key on screen.
 */
import {
  NOTIFICATION_CHANNELS,
  type NotificationChannelId,
} from '@learning-hub/core/notification-center'

/** A translator bound to the reader's locale. */
export type ChannelTranslator = (key: string) => string

const copy = (t: ChannelTranslator, key: string, fallback: string): string => {
  const value = t(key)
  return value === key ? fallback : value
}

/** The channel's name. */
export function channelTitle(t: ChannelTranslator, id: NotificationChannelId): string {
  return copy(t, `notif.channel.${id}.title`, NOTIFICATION_CHANNELS[id].title)
}

/** One sentence: when does this channel fire. */
export function channelDescription(t: ChannelTranslator, id: NotificationChannelId): string {
  return copy(t, `notif.channel.${id}.description`, NOTIFICATION_CHANNELS[id].description)
}
