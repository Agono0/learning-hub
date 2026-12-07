/**
 * Message keys owned by the planning lane for task templates (spec 19.6, PLN-151).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The title-pattern hint describes the placeholder syntax in words on purpose: a message that
 * carried literal double braces would be read as an ICU escape by the formatter, so the hint says
 * "double curly brackets" instead of showing them.
 */
export const en: Record<string, string> = {
  'pln.templates.button': 'Templates',
  'pln.templates.title': 'Task templates',
  'pln.templates.intro':
    'A template is a task skeleton: a title with the parts you fill in, an estimate, and a checklist that becomes subtasks. It makes a task only when you use it.',
  'pln.templates.loading': 'Loading templates',
  'pln.templates.loadFailed': 'Could not load your templates.',
  'pln.templates.empty': 'No templates yet',
  'pln.templates.emptyBody':
    'Save one from a title pattern and a checklist, or paste a template file someone shared.',
  'pln.templates.use': 'Use',
  'pln.templates.export': 'Copy JSON',
  'pln.templates.delete': 'Delete',
  'pln.templates.deleteTitle': 'Delete the template "{name}"?',
  'pln.templates.new': 'New template',
  'pln.templates.fillField': 'Fill {name}',
  'pln.templates.createTask': 'Create task',
  'pln.templates.cancel': 'Cancel',
  'pln.templates.created': 'Task created.',
  'pln.templates.useFailed': 'Could not create the task.',
  'pln.templates.saved': 'Template saved.',
  'pln.templates.saveFailed': 'Could not save the template.',
  'pln.templates.deleted': 'Template deleted.',
  'pln.templates.deleteFailed': 'Could not delete the template.',
  'pln.templates.copied': 'Template JSON copied.',
  'pln.templates.copyFailed': 'Could not copy the template.',
  'pln.templates.imported': 'Template imported.',
  'pln.templates.importFailed': 'Could not import the template.',
  'pln.templates.importNotJson': 'That is not a JSON template file.',
  'pln.templates.import': 'Import a template file',
  'pln.templates.importHint': 'Paste the JSON a template exported',
  'pln.templates.importAction': 'Import',
  'pln.templates.minutes': '{n, plural, one {# minute} other {# minutes}}',
  'pln.templates.subtasks': '{n, plural, one {# subtask} other {# subtasks}}',
  'pln.templates.field.titlePattern': 'Title pattern',
  'pln.templates.field.titleHint':
    'Write the parts you fill in later in double curly brackets, up to three of them',
  'pln.templates.field.estimate': 'Estimate in minutes (optional)',
  'pln.templates.field.checklist': 'Checklist, one line per subtask (optional)',
  'pln.templates.field.project': 'Project title (optional)',
  'pln.templates.field.tags': 'Tags, separated by commas (optional)',
  'pln.templates.save': 'Save template',
}
