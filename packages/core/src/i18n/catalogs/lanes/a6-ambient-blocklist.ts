/**
 * Message keys owned by lane A6: the site block list (spec 37) and the scene
 * catalog additions (spec 08 AMB-1203, AMB-1206). Both locales live here and
 * nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'focus.block.title': 'Sites you keep away from',
  'focus.block.subtitle':
    'While a Max Focus session runs, the session allowlist decides. The rest of the day, this list does.',
  'focus.block.empty.title': 'Sites you block land here',
  'focus.block.empty.body':
    'Add a site you open without meaning to. It is matched with its subdomains, so one entry covers the whole site.',
  'focus.block.add': 'Add a site',
  'focus.block.add.placeholder': 'example.com',
  'focus.block.add.note': 'Why (optional)',
  'focus.block.add.save': 'Block this site',
  'focus.block.add.failed': 'That entry was not added. Check the address and try again.',
  'focus.block.add.duplicate': 'That site is already on the list.',
  'focus.block.add.credentials': 'Remove the username and password from the address.',
  'focus.block.add.invalid': 'Enter a site address, such as example.com.',
  'focus.block.add.tooLong': 'That entry is too long.',
  'focus.block.add.listFull': 'The list is full. Remove an entry before adding another.',
  'focus.block.remove': 'Remove',
  'focus.block.remove.confirm': 'Remove this site from the list?',
  'focus.block.row.subdomains': 'Includes subdomains',
  'focus.block.row.hostOnly': 'This address only',
  'focus.block.row.hits': 'Blocked attempts',
  'focus.block.row.neverHit': 'Not attempted yet',
  'focus.block.conflict':
    'A saved allowlist already permits this site. The session allowlist wins while a lock runs.',
  'focus.block.reason.lock': 'This site is not in the allowlist for the session that is running.',
  'focus.block.reason.blocklist': 'This site is on the list you keep to stay away from it.',
  'focus.block.reason.loopback': 'The app itself is always reachable during a session.',
  'focus.block.reason.allowed': 'Nothing blocks this site right now.',
  'focus.block.limit': 'You can keep up to {count} sites on this list.',
  'scenes.order.limit': 'You can keep up to {count} scenes.',
  'scenes.name.tooLong': 'Use 80 characters or fewer.',
  'ambient.presets.nameTooLong': 'Use 60 characters or fewer for the preset name.',
  'ambient.scenes.hidden.control':
    'Hidden scenes ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'ambient.scenes.hidden.show': 'Show {name} in the list',
  'ambient.scenes.hidden.failed': 'That scene was not brought back. Try again.',
  'focus.allowlist.loading': 'Loading presets…',
  'focus.allowlist.empty': 'No presets yet — create one below.',
  'focus.allowlist.nameLabel': 'New allowlist preset name',
  'focus.allowlist.addDomainLabel': 'Add an allowed domain',
  'focus.allowlist.addAppLabel': 'Add an allowed desktop app',
}
