/**
 * Message keys owned by the co-editing surfaces: soft edit hints (COL-006), the conflict log
 * (COL-011) and undo grouping (COL-010). Both locales live here, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.hint.one': '{name} is editing',
  'collab.hint.plural': '{count, plural, one {1 person editing} other {# people editing}}',
  'collab.hint.overlap-one': 'you and {name}',
  'collab.hint.overlap-plural': '{count, plural, one {you and 1 person} other {you and # people}}',
  'collab.hint.dot-label': '{count, plural, one {1 person editing} other {# people editing}}',
  'collab.conflict.title': 'Conflicts',
  'collab.conflict.empty': 'No conflicts on this page.',
  'collab.conflict.row-field': '{row} · {field}',
  'collab.conflict.kept': 'Kept: {value}',
  'collab.conflict.replaced': 'Replaced: {value}',
  'collab.conflict.by': '{name}',
  'collab.conflict.keep': 'Keep this',
  'collab.conflict.restore': 'Restore this',
  'collab.undo.title': 'Undo by block',
  'collab.undo.empty': 'Nothing to undo yet.',
  'collab.undo.group': '{count, plural, one {1 edit} other {# edits}}',
  'collab.undo.latest': 'Latest: {text}',
  'collab.undo.undo': 'Undo',
  'collab.review.title': 'Co-editing review',
  'collab.review.hint': 'Conflicts kept from a merge, and the edits you can undo, by block.',
}
