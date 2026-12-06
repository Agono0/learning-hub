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
  'focus.block.empty.title': 'No blocked sites yet',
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
  'scenes.order.title': 'Scene order',
  'scenes.order.moveUp': 'Move up',
  'scenes.order.moveDown': 'Move down',
  'scenes.order.failed': 'The new order was not saved. Nothing was changed.',
  'scenes.order.limit': 'You can keep up to {count} scenes.',
  'scenes.name.duplicate': 'Another scene already uses that name. It was saved as {name}.',
  'scenes.name.empty': 'Give the scene a name.',
  'scenes.name.tooLong': 'Use 80 characters or fewer.',
  'scenes.slots.title': 'Scenes for parts of the day',
  'scenes.slots.subtitle': 'A scene opens on its own when that part of the day starts.',
  'scenes.slots.morning': 'Morning',
  'scenes.slots.day': 'Day',
  'scenes.slots.evening': 'Evening',
  'scenes.slots.night': 'Night',
  'scenes.slots.none': 'No scene',
  'scenes.slots.fallback':
    'The scene for this part of the day is missing, so the one before it opened instead.',
  'scenes.reset': 'Reset this scene',
  'scenes.reset.confirm': 'Reset the background, sounds and timer to the defaults? The name stays.',
  'scenes.reset.done': 'Scene reset. The name and the scene itself were kept.',
  'scenes.cleanup.missing':
    'A background file for this scene is missing on this device. The default background is shown instead.',
  'ambient.presets.title': 'Sound presets',
  'ambient.presets.save': 'Save these sounds as a preset',
  'ambient.presets.name': 'Preset name',
  'ambient.presets.empty': 'No presets yet',
  'ambient.presets.empty.body': 'Save the mix you like, then apply it to any scene in one tap.',
  'ambient.presets.apply': 'Apply',
  'ambient.presets.delete': 'Delete preset',
  'ambient.presets.delete.confirm': 'Delete this preset? Scenes that use it keep their sounds.',
  'ambient.presets.limit':
    'You can keep up to {count, plural, zero {no presets} one {# preset} two {# presets} few {# presets} many {# presets} other {# presets}}.',
  'ambient.presets.nameTooLong': 'Use 60 characters or fewer for the preset name.',
  'ambient.presets.noChannels': 'Turn on at least one sound before saving a preset.',
  'ambient.presets.saved': 'Preset saved.',
  'ambient.presets.failed': 'The preset was not saved. Nothing was changed.',
  'ambient.presets.switched': 'Switching scene. The sounds fade over {seconds} seconds.',
  'ambient.scenes.hidden.control':
    'Hidden scenes ({count, plural, zero {none} one {#} two {#} few {#} many {#} other {#}})',
  'ambient.scenes.hidden.show': 'Show {name} in the list',
  'ambient.scenes.hidden.failed': 'That scene was not brought back. Try again.',
}
