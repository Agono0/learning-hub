/**
 * Message keys owned by spec 51, the New course page (`/courses/new`, CCI-101..105).
 *
 * The page shipped with every word as an English literal, so an Arabic reader got an English course
 * builder. Counts are plural blocks, never `n + "(s)"`: "1 fixes" and "3 suggestion(s)" are the
 * sentences this lane replaces. Add this lane's keys here, in both locales, and nowhere else. Keys
 * must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l51.courseNew.header.title': 'New course',
  'l51.courseNew.header.subtitle':
    'Any AI can write it; Learning HUB turns it into a real course. JSON, YAML and Markdown all work.',
  'l51.courseNew.tabs.label': 'How do you want to add a course?',
  'l51.courseNew.tabs.create': 'Create with AI',
  'l51.courseNew.tabs.import': 'Import a file',

  'l51.courseNew.step1.title': 'What do you want to learn?',
  'l51.courseNew.field.topic': 'Topic',
  'l51.courseNew.field.topicPlaceholder': 'e.g. Linear algebra for machine learning',
  'l51.courseNew.field.level': 'Where are you now?',
  'l51.courseNew.field.levelPlaceholder': 'e.g. I know high-school algebra',
  'l51.courseNew.field.goal': 'Your goal',
  'l51.courseNew.field.goalPlaceholder': 'e.g. understand neural network papers',
  'l51.courseNew.field.hours': 'Hours per week',
  'l51.courseNew.field.weeks': 'Weeks',
  'l51.courseNew.field.language': 'Language',
  'l51.courseNew.field.languagePlaceholder': 'English',
  'l51.courseNew.field.format': 'Reply format',
  'l51.courseNew.field.formatHint': 'JSON is the most reliable',
  'l51.courseNew.field.style': 'Preferences (optional)',
  'l51.courseNew.field.stylePlaceholder': 'e.g. lots of worked examples, exam prep, Python code',
  'l51.courseNew.field.projects': 'Include hands-on projects',
  'l51.courseNew.build': 'Build my prompt',

  'l51.courseNew.problem.topicRequired': 'Tell us what you want to learn.',
  'l51.courseNew.problem.topicShort':
    'The topic needs at least {limit, plural, one {# character} other {# characters}}.',
  'l51.courseNew.problem.tooLong':
    '{field} can be at most {limit, plural, one {# character} other {# characters}}.',
  'l51.courseNew.problem.hours': 'Hours per week must be between {min} and {max}.',
  'l51.courseNew.problem.weeks': 'Weeks must be a whole number between {min} and {max}.',
  'l51.courseNew.problem.serverTitle': 'The prompt could not be built',

  'l51.courseNew.step2.title': 'Copy this into any AI chat',
  'l51.courseNew.copy.button': 'Copy prompt',
  'l51.courseNew.copy.done': 'Copied',
  'l51.courseNew.copy.manual':
    'Your browser did not allow copying. The prompt is selected: press Ctrl+C (Cmd+C on a Mac).',
  'l51.courseNew.prompt.label': 'Generated prompt',
  'l51.courseNew.prompt.hint':
    'Works with ChatGPT, Claude, Gemini, Copilot or a local model. Long courses may need “continue”: paste the whole reply below either way.',

  'l51.courseNew.import.title': 'Paste the reply or choose a file',
  'l51.courseNew.import.label': 'Course (JSON, YAML or Markdown)',
  'l51.courseNew.import.hint': 'Paste here, or drop a file onto this box.',
  'l51.courseNew.import.loaded': 'Loaded {name}',
  'l51.courseNew.import.check': 'Check course',
  'l51.courseNew.import.chooseFile': 'Choose file',
  'l51.courseNew.import.unsupported':
    '“{name}” is not a course file. Use a .json, .yaml, .yml, .md, .markdown or .txt file.',
  'l51.courseNew.import.tooLarge': 'This text is too large to import. Split the course into parts.',
  'l51.courseNew.import.noReport':
    'The course was imported, but the server did not say where it went. Open it from your courses list.',

  'l51.courseNew.errors.title':
    'This {kind} must be fixed in {count, plural, one {# place} other {# places}}',
  'l51.courseNew.errors.more': '{count, plural, one {and # more} other {and # more}}',
  'l51.courseNew.errors.tip':
    'Tip: paste these messages back to the AI and ask it to fix the course.',

  'l51.courseNew.preview.updatesExisting': 'Updates your existing course, progress is kept',
  'l51.courseNew.stat.lessons': 'Lessons',
  'l51.courseNew.stat.exercises': 'Exercises',
  'l51.courseNew.stat.types': '{count, plural, one {# type} other {# types}}',
  'l51.courseNew.stat.projects': 'Projects',
  'l51.courseNew.stat.time': 'Est. time',
  'l51.courseNew.stat.minutes': '{count, plural, one {# minute} other {# minutes}}',
  'l51.courseNew.stat.hours': '{count, plural, one {# hour} other {# hours}}',
  'l51.courseNew.outline.title': 'Outline',
  'l51.courseNew.outline.lessons': '{count, plural, one {# lesson} other {# lessons}}',
  'l51.courseNew.warnings.summary':
    '{count, plural, one {# suggestion to make it a better course} other {# suggestions to make it a better course}}',
  'l51.courseNew.fixes.summary':
    '{count, plural, one {# small thing was repaired automatically} other {# small things were repaired automatically}}',
  'l51.courseNew.action.import': 'Import course',
  'l51.courseNew.action.update': 'Update course',
}
