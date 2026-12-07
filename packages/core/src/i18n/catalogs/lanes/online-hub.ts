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
  'online.hub.clans.contribute': 'Contribute {n} XP',
  'online.hub.clans.join': 'Join Clan',
  'online.hub.clans.level': 'Level {level} Clan',
  'online.hub.clans.xpBonus': '+{pct}% XP',
  'online.hub.library.panel.lic.CC0': 'CC0 — anyone may reuse it, no credit needed',
  'online.hub.library.panel.lic.CC-BY-4.0': 'CC BY 4.0 — reuse with credit',
  'online.hub.library.panel.lic.CC-BY-SA-4.0': 'CC BY-SA 4.0 — reuse with credit, share alike',
  'online.hub.library.panel.lic.ARR': 'All rights reserved — kept on this device only',
  'online.hub.library.panel.lic.unstated': 'Licence not stated',
  'online.hub.library.panel.type.deck': 'Deck',
  'online.hub.library.panel.type.course': 'Course',
  'online.hub.library.panel.by': 'By',
  'online.hub.library.panel.publish.title': 'Publish to the library',
  'online.hub.library.panel.publish.intro':
    'Say what licence it carries before it leaves this device. A remix keeps the credit line of the item it came from.',
  'online.hub.library.panel.publish.field.title': 'Title',
  'online.hub.library.panel.publish.field.titlePlaceholder': 'What the deck or course is about',
  'online.hub.library.panel.publish.field.type': 'Type',
  'online.hub.library.panel.publish.type.deck': 'Flashcard deck',
  'online.hub.library.panel.publish.type.course': 'Course',
  'online.hub.library.panel.publish.field.description': 'Description',
  'online.hub.library.panel.publish.field.descriptionPlaceholder':
    'One or two lines a reader can scan',
  'online.hub.library.panel.publish.field.tags': 'Tags',
  'online.hub.library.panel.publish.field.tagsPlaceholder': 'psychology, memory',
  'online.hub.library.panel.publish.field.licence': 'Licence',
  'online.hub.library.panel.publish.callout': 'Publish',
  'online.hub.library.panel.publish.refused': 'The publish was refused.',
  'online.hub.library.panel.publish.refused.register':
    'This device is not registered with the online server. Register it in Identity, then publish again.',
  'online.hub.library.panel.publish.refused.unverified':
    'The online server is not set up for verified publishing yet.',
  'online.hub.library.panel.publish.refused.signature':
    "The online server rejected this device's signature.",
  'online.hub.library.panel.publish.refused.closed':
    'The online library is closed right now. Try again later.',
  'online.hub.library.panel.publish.savedLocal':
    'Saved as a local copy. An all-rights item is never uploaded.',
  'online.hub.library.panel.publish.localOnly':
    'Published on this device only: the library server could not be reached.',
  'online.hub.library.panel.publish.done': 'Published.',
  'online.hub.library.panel.publish.doneCredit': 'Published — {credit}.',
  'online.hub.library.panel.publish.busy': 'Publishing…',
  'online.hub.library.panel.publish.action': 'Publish',
  'online.hub.library.panel.rating.summary':
    '{score} out of {max} · {count, plural, one {# rating} other {# ratings}}',
  'online.hub.library.panel.rating.none': 'Not rated yet',
  'online.hub.library.panel.rating.yours': 'Your rating',
  'online.hub.library.panel.rating.rate': 'Rate {value} out of {max}',
  'online.hub.library.panel.rating.importFirst': 'Import the item before rating it',
  'online.hub.library.panel.themes.title': 'Themes on this device',
  'online.hub.library.panel.themes.intro':
    'A theme installs with the licence its author gave it. An update keeps the version it replaced until you decide, so going back is one press.',
  'online.hub.library.panel.themes.empty': 'No themes installed yet. Install one from the library.',
  'online.hub.library.panel.themes.rtl': 'Right-to-left',
  'online.hub.library.panel.themes.version': 'Version {version}',
  'online.hub.library.panel.themes.replaces': 'replaces {version}',
  'online.hub.library.panel.themes.back': 'Back to {version}',
  'online.hub.library.panel.themes.remove': 'Remove',
  'online.hub.library.panel.themes.rolledBack': 'Went back to the version you had.',
  'online.hub.library.panel.themes.removed': 'Theme removed from this device.',
  'online.hub.library.panel.status.checking': 'Checking whether the library is open…',
  'online.hub.library.panel.status.unreachable': 'Could not reach the library just now',
  'online.hub.library.panel.status.open': 'Library open',
  'online.hub.library.panel.status.closed':
    'Library closed — items already on this device keep working',
  'online.hub.library.panel.status.closedReason':
    'Library closed ({reason}) — items already on this device keep working',
  'online.hub.library.panel.status.reason.maintenance': 'maintenance',
  'online.hub.library.panel.status.reason.incident': 'incident',
  'online.hub.library.panel.status.reason.review': 'review',
  'online.hub.library.panel.insights.loading': 'Loading your publisher insights…',
  'online.hub.library.panel.insights.unavailable.title': 'Insights unavailable',
  'online.hub.library.panel.insights.unavailable.body':
    'Your install numbers could not be read just now.',
  'online.hub.library.panel.insights.title': 'How your items are doing',
  'online.hub.library.panel.insights.intro':
    'Counts up to {date}. A day with fewer than five installs reads as “under five” rather than a number, so nobody can be singled out from timing.',
  'online.hub.library.panel.insights.yesterday': 'yesterday',
  'online.hub.library.panel.insights.empty': 'Nothing of yours is listed yet.',
  'online.hub.library.panel.insights.noInstalls': 'No installs in the window yet',
  'online.hub.library.panel.insights.installed':
    'Installed on {count, plural, one {# device} other {# devices}}',
  'online.hub.library.panel.insights.underFive': 'Installed on fewer than five devices',
  'online.hub.library.panel.bundle.title': 'Import a bundle',
  'online.hub.library.panel.bundle.intro':
    'A bundle is several items in one file. Each item keeps the licence its author gave it, and an item that is all rights reserved is refused on its own rather than stopping the rest.',
  'online.hub.library.panel.bundle.file': 'Bundle file',
  'online.hub.library.panel.bundle.deck': 'Deck to put them in',
  'online.hub.library.panel.bundle.busy': 'Importing…',
  'online.hub.library.panel.bundle.action': 'Import bundle',
  'online.hub.library.panel.bundle.unreadable': 'That is not a bundle file this app can read.',
  'online.hub.library.panel.bundle.result':
    '{imported, plural, one {Imported # item.} other {Imported # items.}} Nothing was activated and your default deck is unchanged.',
  'online.hub.library.panel.bundle.resultFailed':
    '{imported, plural, one {Imported # item,} other {Imported # items,}} {failed, plural, one {# could not be imported.} other {# could not be imported.}} Nothing was activated and your default deck is unchanged.',
  'online.hub.library.panel.gov.title': 'Before your workspace shares designs',
  'online.hub.library.panel.gov.intro':
    'Sharing stays off until every row is answered. Three of these the app checks itself; the other three are yours to tick.',
  'online.hub.library.panel.gov.row.default_design': 'A default design is set for this workspace',
  'online.hub.library.panel.gov.row.policy_set': 'The design policy is in place',
  'online.hub.library.panel.gov.row.member_theme_decided': 'Members may choose their own theme',
  'online.hub.library.panel.gov.row.contrast_minimum': 'We have chosen a contrast minimum',
  'online.hub.library.panel.gov.row.audit_enabled': 'Audit is on, so every change is recorded',
  'online.hub.library.panel.gov.row.exit_plan':
    'We have written down how to switch sharing off again',
  'online.hub.library.panel.gov.state.verifiedYes': 'checked by the app',
  'online.hub.library.panel.gov.state.verifiedNo': 'the app cannot see this yet',
  'online.hub.library.panel.gov.state.answeredYes': 'you answered this',
  'online.hub.library.panel.gov.state.answeredNo': 'not answered yet',
  'online.hub.library.panel.gov.recorded':
    'Recorded. Shared designs may be turned on; {name} cleared the checklist.',
  'online.hub.library.panel.gov.satisfied': 'Every row is satisfied.',
  'online.hub.library.panel.gov.busy': 'Checking…',
  'online.hub.library.panel.gov.action': 'Clear the checklist',
}
