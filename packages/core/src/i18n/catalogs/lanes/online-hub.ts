/**
 * The /online hub's own words: what the route is for, its five modes, and the copy inside each one.
 *
 * Reused instead of rewritten, because the same English already lives in another lane:
 * the title is `shell.nav.online`, the offline and magic-link badges are
 * `settings.online.mode.offline.title` and `settings.online.badge.magicLink`, and the alias
 * fallback is `settings.online.defaultAlias`. Only the copy that exists nowhere else is here.
 */
export const en: Record<string, string> = {
  'online.hub.subtitle':
    'Live study rooms, multiplayer boss raids, community deck & course library, and accountability buddies.',
  'online.hub.tabs.label': 'Online hub modes',
  'online.hub.tab.rooms': 'Study Rooms',
  'online.hub.tab.raids': 'Party Raids',
  'online.hub.tab.guilds': 'Study Clans',
  'online.hub.tab.library': 'Community Library',
  'online.hub.tab.buddies': 'Buddies & Inbox',
  'online.hub.identity.devicekey': 'Device Key',
  'online.hub.you': 'You',

  // Study rooms: only the default room title, the section is otherwise on `rooms.*` keys.
  'online.hub.rooms.defaultTitle': 'Deep Work Session',

  // Party raids.
  'online.hub.raid.title': 'Cooperative Party Boss Raids',
  'online.hub.raid.subtitle':
    'Form a party of learners to take down massive world bosses. Every card reviewed by party members deals combined damage to the boss!',
  'online.hub.raid.launch': 'Launch Party Raid',
  'online.hub.raid.deal': 'Deal Review Damage',
  'online.hub.raid.end': 'End Raid',
  'online.hub.raid.bossHp': 'Colossus Boss HP',
  'online.hub.raid.partyHp': 'Party Shared Health',
  'online.hub.raid.members': 'Party Members',
  'online.hub.raid.log': 'Raid Combat Log',
  'online.hub.raid.boss.label': 'Raid boss',
  'online.hub.raid.live': ' · LIVE (real worker)',
  'online.hub.raid.offline': ' · OFFLINE SIMULATION',
  'online.hub.raid.offlineNotice':
    'OFFLINE SIMULATION — the engagement worker is unreachable. Launch it with `npm run worker:deploy` for real multiplayer.',
  'online.hub.raid.log.localStart': 'Local raid against {boss} started.',
  'online.hub.raid.log.created': 'Raid {id} created on the live worker.',
  'online.hub.raid.log.crit': '{who} scored critical reviews dealing {damage} damage!',
  'online.hub.raid.log.victory': '🏆 Victory! The party vanquished {boss}!',
  'online.hub.raid.bossMeta': '{title} · {hp} HP',
  'online.hub.raid.dmg': '+{n} dmg',

  // Community library.
  'online.hub.library.subtitle':
    'Discover, download, and share community-curated decks and LHCF courses with 1-click import.',
  'online.hub.library.search.label': 'Search library',
  'online.hub.library.search.placeholder': 'Search by title, subject, or tag...',
  'online.hub.library.filter.label': 'Type Filter',
  'online.hub.library.filter.all': 'All Materials',
  'online.hub.library.filter.deck': 'Flashcard Decks',
  'online.hub.library.filter.course': 'LHCF Curricula / Courses',
  'online.hub.library.unavailable.title': 'Library unavailable',
  'online.hub.library.unavailable.body':
    'The community library could not be reached. Try refining your search or come back later.',
  'online.hub.library.empty.title': 'Nothing in the library yet',
  'online.hub.library.empty.body':
    'No community materials match. Clear the search or share your own deck from the Library share panel.',
  'online.hub.library.imported': 'Imported!',
  'online.hub.library.import': 'Import to Library',
  'online.hub.library.noDescription': 'No description provided.',
  'online.hub.library.downloads': '{n} downloads',

  // Buddies and inbox.
  'online.hub.buddies.title': 'Accountability Buddy Nudges',
  'online.hub.buddies.subtitle':
    'Support your study partners with friendly streak reminders or room study invites.',
  'online.hub.buddies.send': 'Send Study Nudge',
  'online.hub.buddies.alias.label': 'Buddy Alias',
  'online.hub.buddies.alias.placeholder': 'e.g. Alice',
  'online.hub.buddies.cheer.label': 'Custom Cheer / Note (Optional)',
  'online.hub.buddies.cheer.placeholder': 'Keep your daily streak going!',
  'online.hub.inbox.title': 'Inbox & Study Nudges',
  'online.hub.inbox.unavailable.title': 'Inbox unavailable',
  'online.hub.inbox.unavailable.body': 'Nudges and invitations could not be loaded.',
  'online.hub.inbox.empty.title': 'Inbox zero',
  'online.hub.inbox.empty.body':
    'No nudges or invitations received yet. Send a study nudge to a buddy above.',
  'online.hub.inbox.markRead': 'Mark Read',

  // Study clans.
  'online.hub.clans.title': 'Study Clans & Guild Houses',
  'online.hub.clans.subtitle':
    'Form or join a study clan. Pool recall XP to level up your clan and unlock collaborative study perks.',
  'online.hub.clans.found': 'Found a Study Clan',
  'online.hub.clans.foundAction': 'Found Clan',
  'online.hub.clans.closeForm': 'Close Form',
  'online.hub.clans.name.label': 'Clan Name',
  'online.hub.clans.name.placeholder': 'e.g. Oxford Scholars',
  'online.hub.clans.tag.label': 'Clan Tag (2-6 letters)',
  'online.hub.clans.tag.placeholder': 'e.g. OXF',
  'online.hub.clans.mission.label': 'Mission Description',
  'online.hub.clans.mission.placeholder': 'Daily deliberate recall practice in STEM & literature',
  'online.hub.clans.unavailable.title': 'Clans unavailable',
  'online.hub.clans.unavailable.body':
    'The clan roster could not be loaded. Founding a clan still works once the service is back.',
  'online.hub.clans.empty.title': 'No clans yet',
  'online.hub.clans.empty.body': 'Found the first study clan and invite your buddies to pool XP.',
  'online.hub.clans.contribute': 'Contribute 100 XP',
  'online.hub.clans.join': 'Join Clan',
  'online.hub.clans.level': 'Level {level} Clan',
  'online.hub.clans.xpBonus': '+{pct}% XP',
}
