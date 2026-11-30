/**
 * The notes command catalog: every command the notes system exposes by name.
 *
 * Ids are a contract shared with the other notes lanes (editor, graph, daily
 * notes, history). They are stable and namespaced `notes.*`. Each lane
 * registers a handler for the ids it owns; this file only declares them and
 * their default hotkeys, which users can remap in Settings.
 *
 * Title i18n keys are `command.<id>` so a missing translation is easy to
 * find: the catalog test asserts every definition has an English string.
 */
import type { CommandDefinition } from './registry'

/** Build the i18n key for a command id. */
export function commandTitleKey(id: string): string {
  return `command.${id}`
}

type Row = [
  id: string,
  group: CommandDefinition['group'],
  hotkey?: string,
  context?: CommandDefinition['context'],
  keywords?: readonly string[],
]

const ROWS: readonly Row[] = [
  [
    'notes.quick-switcher.open',
    'navigate',
    'mod+o',
    'global',
    ['open', 'switch', 'find note', 'jump'],
  ],
  ['notes.create', 'notes', 'alt+n', 'global', ['new', 'add', 'page']],
  ['notes.rename', 'notes', 'f2', 'note', ['title']],
  ['notes.duplicate', 'notes', undefined, 'note', ['copy', 'clone']],
  ['notes.move', 'notes', undefined, 'note', ['folder', 'parent']],
  ['notes.delete', 'notes', undefined, 'note', ['trash', 'remove']],
  ['notes.pin.toggle', 'notes', undefined, 'note', ['star', 'favorite', 'bookmark']],
  ['notes.copy-link', 'notes', undefined, 'note', ['url', 'share', 'wikilink']],
  ['notes.history.open', 'notes', undefined, 'note', ['versions', 'restore', 'revisions']],
  ['notes.export.markdown', 'notes', undefined, 'note', ['download', 'md']],
  ['notes.daily.open', 'daily', 'alt+d', 'global', ['today', 'journal']],
  ['notes.daily.prev', 'daily', 'alt+shift+arrowleft', 'daily', ['yesterday', 'previous']],
  ['notes.daily.next', 'daily', 'alt+shift+arrowright', 'daily', ['tomorrow']],
  ['notes.periodic.weekly.open', 'daily', 'alt+w', 'global', ['week', 'weekly review']],
  ['notes.periodic.monthly.open', 'daily', undefined, 'global', ['month', 'monthly review']],
  ['notes.periodic.quarterly.open', 'daily', undefined, 'global', ['quarter', 'q1', 'q2']],
  ['notes.periodic.yearly.open', 'daily', undefined, 'global', ['year', 'annual review']],
  ['notes.search.tag', 'navigate', undefined, 'global', ['hashtag', 'filter by tag', 'tag search']],
  [
    'notes.search.property',
    'navigate',
    undefined,
    'global',
    ['metadata', 'frontmatter', 'property search'],
  ],
  ['notes.tag.rename', 'links', undefined, 'global', ['relabel', 'merge tags', 'move tag']],
  ['notes.backlinks.toggle', 'links', undefined, 'note', ['linked mentions', 'references']],
  ['notes.outgoing-links.toggle', 'links', undefined, 'note', ['links out']],
  ['notes.link.insert', 'links', 'mod+shift+k', 'editor', ['wikilink', '[[']],
  ['notes.embed.insert', 'links', undefined, 'editor', ['transclude', 'embed']],
  ['notes.template.insert', 'links', 'alt+t', 'editor', ['snippet', 'boilerplate']],
  ['notes.tags.open', 'links', undefined, 'global', ['labels', 'hashtag']],
  ['notes.graph.open', 'navigate', 'alt+g', 'global', ['network', 'map']],
  ['notes.graph.local', 'navigate', undefined, 'note', ['neighbors', 'neighbours']],
  ['notes.search.vault', 'navigate', 'mod+shift+f', 'global', ['find in all notes', 'full text']],
  ['notes.search.in-note', 'tools', undefined, 'editor', ['find', 'replace']],
  ['notes.back', 'navigate', 'alt+arrowleft', 'global', ['previous note', 'history']],
  ['notes.forward', 'navigate', 'alt+arrowright', 'global', ['next note']],
  ['notes.outline.toggle', 'view', undefined, 'note', ['headings', 'toc', 'table of contents']],
  ['notes.properties.toggle', 'view', undefined, 'note', ['metadata', 'frontmatter', 'fields']],
  ['notes.reading-mode.toggle', 'view', 'mod+e', 'note', ['preview', 'edit mode']],
  ['notes.focus-mode.toggle', 'view', undefined, 'note', ['zen', 'distraction free']],
  ['notes.fold.all', 'view', undefined, 'editor', ['collapse']],
  ['notes.unfold.all', 'view', undefined, 'editor', ['expand']],
  ['notes.split.right', 'panes', undefined, 'note', ['side by side', 'duplicate pane']],
  ['notes.split.down', 'panes', undefined, 'note', ['stack', 'below']],
  ['notes.pane.close', 'panes', undefined, 'note', ['close tab']],
  ['notes.pane.focus-next', 'panes', undefined, 'note', ['switch pane']],
  ['notes.hotkeys.open', 'tools', 'mod+/', 'global', ['shortcuts', 'keybindings', 'keyboard']],
  ['notes.canvas.new', 'tools', undefined, 'global', ['whiteboard', 'board']],
]

/** The full notes catalog, in palette order. */
export const NOTES_COMMANDS: readonly CommandDefinition[] = ROWS.map(
  ([id, group, hotkey, context, keywords]) => ({
    id,
    titleKey: commandTitleKey(id),
    group,
    ...(hotkey ? { hotkey } : {}),
    ...(context ? { context } : {}),
    ...(keywords ? { keywords } : {}),
  }),
)

/** Section headings in the palette, in display order. */
export const COMMAND_GROUP_ORDER: readonly CommandDefinition['group'][] = [
  'navigate',
  'notes',
  'daily',
  'links',
  'view',
  'panes',
  'tools',
]

/** i18n key for a group heading. */
export function commandGroupKey(group: CommandDefinition['group']): string {
  return `command.group.${group}`
}
