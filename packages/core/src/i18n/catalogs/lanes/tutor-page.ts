/**
 * Message keys for the Socratic tutor page (apps/web/app/tutor/page.tsx). Add this file's keys here,
 * in both locales, and nowhere else.
 *
 * Left English on purpose: the four LADDER prompts (the sentences sent to the tutor as the learner's
 * next message; they are model prompts, not UI text, and the page recognises a ladder rung by comparing
 * the sent text to them), and everything the server sends (the manual's title, summary and steps, the
 * session summary, the tutor's replies and the error messages from the API).
 */
export const en: Record<string, string> = {
  'tutorChat.ladder.nudge': '{n} · Nudge me',
  'tutorChat.ladder.hint': '{n} · Hint',
  'tutorChat.ladder.workedExample': '{n} · Worked example',
  'tutorChat.ladder.solution': '{n} · Reveal solution',
  'tutorChat.title': 'Socratic Tutor',
  'tutorChat.subtitle.manual':
    'Self-explain mode: no AI configured — you play the tutor. The escalation ladder becomes self-questioning prompts.',
  'tutorChat.subtitle.ai':
    'The tutor never gives the answer before your first attempt — nudge → hint → worked example → solution.',
  'tutorChat.context.none': 'No context',
  'tutorChat.context.note': 'A note',
  'tutorChat.context.lesson': 'A lesson',
  'tutorChat.context.pickNote': 'Pick note…',
  'tutorChat.context.pickLesson': 'Pick lesson…',
  'tutorChat.manual.defaultTitle': 'Self-explain mode',
  'tutorChat.manual.heading': '{title} — the ladder, asked to yourself',
  'tutorChat.manual.loading': 'Loading self-questioning prompts…',
  'tutorChat.manual.placeholder':
    'Work through the steps here. Write {keywords}… — the writing IS the retrieval practice.',
  'tutorChat.manual.note':
    'Anything you wrote for step {logStep} ({logWord}) is a flashcard candidate — add it from the Decks page. Reveal from notes only after step {revealStep}.',
  'tutorChat.empty':
    "Ask about anything you're learning. Answer first — the tutor will coach, not solve.",
  'tutorChat.input.placeholder': 'Your attempt, question, or confusion…',
  'tutorChat.send': 'Send message',
  'tutorChat.error.retry': 'Try that message again',
  'tutorChat.error.dismiss': 'Dismiss this message',
  'tutorChat.summary.heading': 'Session summary & gap cards',
  'tutorChat.summary.running': 'Summarizing…',
  'tutorChat.summary.run': 'Summarize session',
  'tutorChat.summary.byHand': 'Do it by hand — {title}',
  'tutorChat.summary.gaps': 'Gaps',
  'tutorChat.summary.understood': 'Understood',
  'tutorChat.summary.cards': '{count, plural, one {# starter card} other {# starter cards}}',
  'tutorChat.summary.deckLabel': 'Deck to save cards into',
  'tutorChat.summary.deckPlaceholder': 'Save to deck…',
  'tutorChat.summary.save': '{count, plural, one {Save # card} other {Save # cards}}',
  'tutorChat.summary.noProvider': '(no provider — add one in Settings for AI gap detection)',
  'tutorChat.summary.needSession': 'Start a session first',
  'tutorChat.summary.needDeck': 'Pick a deck first',
  'tutorChat.sessions.heading': 'Past sessions',
  'tutorChat.sessions.current': '(session #{id})',
  'tutorChat.sessions.untitled': 'Session {id}',
  'tutorChat.sessions.none': 'No past sessions yet.',
  'tutorChat.hints.heading': 'Hint ladder — one rung at a time',
  'tutorChat.hints.locked': '(make an attempt to unlock reveal)',
  'tutorChat.hints.lockedTitle': 'Make at least one attempt first — retrieval before reveal.',
  'tutorChat.error.reply': 'The reply could not be loaded. Try sending again.',
  'tutorChat.error.session': 'Could not open that session. Try again.',
  'tutorChat.error.summary': 'Could not build the summary. Try again.',
  'tutorChat.error.cards': 'Could not save the cards. Try again.',
}
