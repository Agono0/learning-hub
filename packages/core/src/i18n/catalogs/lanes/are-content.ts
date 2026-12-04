/**
 * Message keys owned by lane are-content (S8: exam import, export, templates, drills and resume).
 * Add this lane's keys here, in both locales, and nowhere else; keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'exam.content.title': 'Move exam content',
  'exam.content.intro':
    "Bring questions in from a file, take a paper out with its questions, or keep a paper's structure as a template.",
  'exam.content.import.title': 'Import',
  'exam.content.import.format': 'File type',
  'exam.content.import.format.profile': 'Exam file (.lh-exam-profile.json)',
  'exam.content.import.format.anki-txt': 'Anki text export (.txt)',
  'exam.content.import.format.hub-deck': 'Deck file (.json)',
  'exam.content.import.target': 'Add the questions to',
  'exam.content.import.targetNone': 'Choose a paper',
  'exam.content.import.file': 'File',
  'exam.content.import.choose': 'Choose a file',
  'exam.content.import.replace': 'Replace',
  'exam.content.import.noFile': 'No file chosen yet',
  'exam.content.import.preview': 'Preview',
  'exam.content.import.previewNote': 'Nothing is saved until you confirm.',
  'exam.content.import.confirm': 'Import',
  'exam.content.import.confirmProfile': 'Import this paper',
  'exam.content.import.reading': 'Reading the file',
  'exam.content.import.summary':
    '{new} new, {duplicate} already there, {invalid} cannot be used, {unsupported} not supported',
  'exam.content.import.profileSummary':
    '{name}: {sections} sections, {questions} questions, {passages} passages',
  'exam.content.import.rowsTitle': 'Rows',
  'exam.content.import.row': 'Row {row}',
  'exam.content.import.status.new': 'New',
  'exam.content.import.status.duplicate': 'Already there',
  'exam.content.import.status.invalid': 'Cannot be used',
  'exam.content.import.status.unsupported': 'Not supported',
  'exam.content.import.done': 'Imported {count} questions.',
  'exam.content.import.doneProfile': 'Imported the paper with {count} questions.',
  'exam.content.import.stale': 'The file or the paper changed since the preview. Preview it again.',
  'exam.content.import.failed': 'The import did not work. Nothing was saved.',
  'exam.content.import.unreadable': 'That file could not be read.',
  'exam.content.import.newer': 'This file was written by a newer version of the app.',
  'exam.content.import.nothingNew': 'There is nothing new to import.',
  'exam.content.export.title': 'Export',
  'exam.content.export.paper': 'Paper',
  'exam.content.export.withQuestions': 'Paper with questions',
  'exam.content.export.structure': 'Structure only',
  'exam.content.export.data': 'My exam data',
  'exam.content.export.dataNote':
    'Closed sittings with results and answers. A sitting still open is left out.',
  'exam.content.export.failed': 'The export did not work.',
  'exam.content.templates.title': 'Templates',
  'exam.content.templates.intro':
    'A template keeps sections, timing and scoring. It never copies questions.',
  'exam.content.templates.empty': 'No templates yet.',
  'exam.content.templates.save': 'Save as template',
  'exam.content.templates.saved': 'Template saved.',
  'exam.content.templates.taken': 'A template with that name already exists.',
  'exam.content.templates.start': 'Start from this template',
  'exam.content.templates.nameEn': 'English name',
  'exam.content.templates.nameAr': 'Arabic name',
  'exam.content.templates.create': 'Create the paper',
  'exam.content.templates.started':
    'Paper created. Its source note says the numbers are not checked.',
  'exam.content.templates.failed': 'That did not work.',
  'exam.content.templates.meta': '{sections} sections, {minutes} minutes',
  'exam.content.drill.weakest': 'Drill my weakest section',
  'exam.content.drill.weakestNamed': 'Drill my weakest section: {name}',
  'exam.content.drill.hubTitle': 'Practise what you missed',
  'exam.content.drill.hubBody':
    'One tap starts a timed drill on the weakest section of your last sitting.',
  'exam.content.drill.none': 'No sitting to drill from yet.',
  'exam.content.resume.rule':
    'If this device and the server saved different answers, the one edited more times wins. A tie goes to the later save, then to the server.',
  'exam.content.resume.recovered': 'Recovered {count} answers saved only on this device.',
  'exam.profile.import.row.invalid_card': 'The card could not be read: {errors}',
  'exam.profile.import.row.unsupported_format':
    'Cards of type {format} cannot become exam questions.',
  'exam.profile.import.row.duplicate': 'This question is already in the paper.',
  'exam.profile.import.row.invalid_question': 'The question breaks a rule ({code}).',
  'exam.profile.import.error.duplicate_stable_id': 'Two entries in the file share an id.',
  'exam.profile.import.error.passage_reference_unknown':
    'A question reads from a passage that is not in the file ({id}).',
}
