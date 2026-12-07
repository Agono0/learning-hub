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
 *
 * Two things about this file are load-bearing, and both were learned from the defect it now
 * prevents - an Arabic notification center with English channel names under it.
 *
 * The key is a template written inside the `t(` call. The web app does not ship the whole lane
 * catalog; it ships a generated subset of the keys a surface paints
 * (`scripts/gen-surface-catalogs.mjs`). That generator reads `t('literal')` and `t(\`family.${x}\`)`
 * and cannot see a key built into a variable first, so a variable here drops the entire
 * `notif.channel.` family from the subset: `t()` then returns the key, the fallback below turns that
 * into the English literal, and the panel looks right in the wrong language.
 *
 * This module lives in `components/` rather than `lib/` for the same reason. Subsets are per
 * surface, and the notification components import the `src-components` subset; a template written in
 * `src/lib` would have generated a subset nothing on that screen loads.
 */
import {
  NOTIFICATION_CHANNELS,
  type NotificationChannelId,
} from '@learning-hub/core/notification-center'

/** A translator bound to the reader's locale. */
export type ChannelTranslator = (key: string) => string

/**
 * The value, or the English fallback when the catalog did not resolve the key.
 *
 * An unresolved key comes back as itself, which is how this tells the two apart without rebuilding
 * the key a second time.
 */
const resolved = (value: string, namespace: string, fallback: string): string =>
  value.startsWith(namespace) ? fallback : value

/** The channel's name. */
export function channelTitle(t: ChannelTranslator, id: NotificationChannelId): string {
  return resolved(t(`notif.channel.${id}.title`), 'notif.channel.', NOTIFICATION_CHANNELS[id].title)
}

/** One sentence: when does this channel fire. */
export function channelDescription(t: ChannelTranslator, id: NotificationChannelId): string {
  return resolved(
    t(`notif.channel.${id}.description`),
    'notif.channel.',
    NOTIFICATION_CHANNELS[id].description,
  )
}

/** One sentence: the most this channel can send, matching the cadence the server enforces. */
export function channelMaxFrequency(t: ChannelTranslator, id: NotificationChannelId): string {
  return t(`notifications.channel.${id}.maxFrequency`)
}

/** One sentence: what is lost when the channel is off. */
export function channelOffConsequence(t: ChannelTranslator, id: NotificationChannelId): string {
  return t(`notifications.channel.${id}.offConsequence`)
}
