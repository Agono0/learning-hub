/**
 * Message keys for the share-link recipient pages (spec 52): the channel detail page and the join
 * page. Counts take plural blocks. Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'sl52.detail.notFoundTitle': 'Channel not found',
  'sl52.detail.noId': 'No channel id was given.',
  'sl52.detail.unknown': 'This channel is neither hosted here nor in your subscriptions.',
  'sl52.detail.loadingTitle': 'Loading channel',
  'sl52.detail.loading': 'Loading…',
  'sl52.detail.back': 'Back to Shared Materials',
  'sl52.detail.hosted': 'hosted here',
  'sl52.detail.localVersion': 'local v{version}',
  'sl52.detail.by': 'by {author}',
  'sl52.detail.currentItems':
    '{count, plural, =0 {Current items (0)} one {Current items (1)} other {Current items (#)}}',
  'sl52.detail.firstOf': '{count, plural, one {Showing the first {shown} of # item.} other {Showing the first {shown} of # items.}}',
  'sl52.detail.history':
    '{count, plural, =0 {Version history (0)} one {Version history (1)} other {Version history (#)}}',
  'sl52.detail.current': '(current)',
  'sl52.detail.noChangelog': 'no changelog',
  'sl52.detail.versionItems': '{count, plural, one {1 item} other {# items}}',
  'sl52.detail.andMore': '…and {count, plural, one {1 more} other {# more}}',
  'sl52.detail.untitled': '(untitled item)',
  'sl52.detail.rev': 'rev {revision}',
  'sl52.join.title': 'Join a shared channel',
  'sl52.join.subtitle':
    'Preview what you would get, then join. Nothing is copied until you press Join.',
  'sl52.join.incompleteTitle': 'This link is incomplete',
  'sl52.join.incompleteBody':
    'The link is missing its channel id. Ask the person who shared it for a fresh link.',
  'sl52.join.opening': 'Opening the shared channel…',
  'sl52.join.noOrigin': 'This window has no web address to fetch the channel from.',
  'sl52.join.notFound': 'That channel was not found on its host.',
  'sl52.join.needsInvite': 'This channel needs an invite.',
  'sl52.join.errorTitle': 'This link did not open a channel',
  'sl52.join.unreachable': 'The host could not be reached.',
  'sl52.join.retry': 'Try again',
  'sl52.join.author': 'by {author}',
  'sl52.join.version': 'version {version}',
  'sl52.join.invite': 'Invite only',
  'sl52.join.anyone': 'Anyone with the link',
  'sl52.join.itemCount': '{count, plural, =0 {0 items} one {1 item} other {# items}}',
  'sl52.join.more': 'and {count, plural, one {1 more} other {# more}}',
  'sl52.join.promise':
    'Joining copies the material into your own library. Your notes, review schedule and progress stay yours, and a creator update never overwrites them.',
  'sl52.join.joining': 'Joining…',
  'sl52.join.join': 'Join this channel',
  'sl52.join.joined': 'You are following this channel.',
  'sl52.join.importedAs': 'Added to your decks as "{name}".',
  'sl52.join.yourDecks': 'your decks',
  'sl52.join.importFailed': 'The deck could not be created.',
  'sl52.join.adding': 'Adding…',
  'sl52.join.addDecks': 'Add it to my decks now',
  'sl52.join.openShared': 'Open Shared Materials',
  'sl52.join.openSharedTail': 'to review updates when the creator publishes them.',
}
