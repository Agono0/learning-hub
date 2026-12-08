/**
 * Message keys owned by the advanced share panel (the power-user fallbacks on the share surface):
 * raw manifest JSON for publish, subscribe, manual updates and hosting, and applying a manifest
 * offline. The panel own copy lives here, in both locales, and nowhere else.
 *
 * The version numbers and merge counts are the handler own output and are printed by the component
 * through the stored-numerals formatter, so no value here carries a placeholder.
 */
export const en: Record<string, string> = {
  'share.advanced.panel.create':
    'Create a channel from item JSON',
  'share.advanced.panel.apply':
    'Apply a manifest offline',
  'share.advanced.channelId':
    'Channel id',
  'share.advanced.title':
    'Channel title',
  'share.advanced.handle':
    'Your public handle for this channel',
  'share.advanced.items':
    'Items JSON, e.g. [{"id":"c1","content":{"front":"Q","back":"A"}}]',
  'share.advanced.manifest':
    'Manifest JSON',
  'share.advanced.update':
    'Updated manifest JSON',
  'share.advanced.create':
    'Create channel',
  'share.advanced.host':
    'Host a manifest',
  'share.advanced.subscribe':
    'Subscribe by manifest',
  'share.advanced.merge':
    'Merge into my copy',
  'share.advanced.notice.created':
    'Channel created at version',
  'share.advanced.notice.hostFailed':
    'Could not host that manifest.',
  'share.advanced.notice.hosting':
    'The manifest is now hosted and served to subscribers.',
  'share.advanced.notice.subscribed':
    'Subscribed to',
  'share.advanced.notice.atVersion':
    'at version',
  'share.advanced.notice.merged':
    'Merged offline: now at version',
  'share.advanced.notice.added':
    'added',
  'share.advanced.notice.updated':
    'updated',
  'share.advanced.notice.keptYours':
    'kept yours',
  'share.advanced.what':
    'the channel change',
}
