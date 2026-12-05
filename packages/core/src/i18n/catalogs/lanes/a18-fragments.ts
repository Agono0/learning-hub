/**
 * Lane A18: the fragments library (spec area 65, FRG-001 to FRG-008). The keys
 * the core returns: the empty states, the delete dialog with its count, the
 * attribution line under an inserted excerpt, and the labels for the kinds.
 */
export const en: Record<string, string> = {
  'fragments.library.empty': 'No fragments yet.',
  'fragments.library.noMatches': 'No fragments match this search.',
  'fragments.library.count': '{count, plural, one {# fragment} other {# fragments}}',
  'fragments.insert.attribution': 'From {title} in {source}',
  'fragments.insert.attributionNoSource': 'From {title}',
  'fragments.delete.confirmUsed':
    '{count, plural, one {Used in # note. Delete it anyway?} other {Used in # notes. Delete it anyway?}}',
  'fragments.delete.done': 'Fragment deleted.',
  'fragments.delete.undo': 'Undo',
  'fragments.save.saved': 'Fragment saved.',
  'fragments.usage.title': 'Used in notes',
  'fragments.kind.text': 'Text',
  'fragments.kind.image': 'Image',
  'fragments.kind.ink': 'Ink',
  'fragments.formula.copy': 'Copy formula',
  'fragments.formula.spoken': 'Formula in words',
  'fragments.diagram.altRequired': 'Describe the diagram for screen readers',
}
