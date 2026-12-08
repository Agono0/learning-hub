/**
 * Message keys for the Feynman teach-back route (apps/web/app/feynman/page.tsx). Add this file's
 * keys here, in both locales, and nowhere else.
 *
 * The three subtitle variants and the five confidence labels are here although the coverage
 * scanner does not count them: a ternary branch and an object property are not JSX text, and a
 * route that shows English subtitles over Arabic labels is the half-translated page this paydown
 * exists to remove.
 */
export const en: Record<string, string> = {
  'feynman.page.title': 'Feynman Teach-back',
  'feynman.page.subtitleStudio':
    'Self-explanation & Socratic reflection: simplify concepts for children or novices, detect jargon, and bridge gaps.',
  'feynman.page.subtitleManual':
    'Manual mode: no AI configured — explain to a real person (or a rubber duck), then grade yourself with the rubric below.',
  'feynman.page.subtitleDefault':
    'Explain a concept as if to a 12-year-old. A confused student will ask follow-ups, then you get graded on coverage, misconceptions, and gaps.',
  'feynman.page.tabStudio': 'Socratic Studio',
  'feynman.page.tabDialogue': 'AI Dialogue',
  'feynman.page.conceptLabel': "Concept you're teaching",
  'feynman.page.conceptPlaceholder': 'e.g. Bayesian updating',
  'feynman.page.explanationLabel': 'Your explanation (start here — the student will interrupt)',
  'feynman.page.explanationPlaceholder': 'Explain it plainly. Jargon will be questioned…',
  'feynman.page.confidenceLabel': 'Pre-Explanation Confidence (Rozenblit & Keil Calibration)',
  'feynman.page.confidence1': 'Clueless',
  'feynman.page.confidence2': 'Novice',
  'feynman.page.confidence3': 'Familiar',
  'feynman.page.confidence4': 'Confident',
  'feynman.page.confidence5': 'Expert',
  'feynman.page.startTeaching': 'Start teaching',
  'feynman.page.analyze': 'Analyze Readability & Jargon',
  'feynman.page.teachingTitle': 'Teaching: {concept}',
  'feynman.page.teachingSubtitleManual':
    'Answer your listener from memory. Every stumble is rubric data.',
  'feynman.page.teachingSubtitleDefault':
    "Answer the student's questions. One question at a time — just like they'd ask.",
  'feynman.page.gradeButton': 'Grade my teach-back',
  'feynman.page.grading': 'Grading…',
  'feynman.page.manualListenerFallback': 'Teach a real 12-year-old',
  'feynman.page.probesLabel': 'Socratic probes:',
  'feynman.page.answerPlaceholderManual': 'Log your answers + the questions you got asked…',
  'feynman.page.answerPlaceholder': 'Explain further…',
  'feynman.page.sendLabel': 'Send teach-back',
  'feynman.page.rubricHeading': 'Self-assessment rubric — grade substance, not style',
  'feynman.page.cardsPlaceholderExample': 'What is ____? :: A single-idea answer',
  'feynman.page.onePerLine': 'One per line…',
  'feynman.page.applySelfGrade': 'Apply my self-grade',
  'feynman.page.coverageSelfGraded': 'concept coverage (self-graded)',
  'feynman.page.coverage': 'concept coverage',
  'feynman.page.misconceptions': 'Misconceptions',
  'feynman.page.gaps': 'Gaps',
  'feynman.page.saveGapCardsCount':
    'Save gap-cards ({count, plural, one {# answer logged} other {# answers logged}})',
  'feynman.page.pickDeck': 'Pick a deck…',
  'feynman.page.cardLinePlaceholder': 'One card per line: front :: back',
  'feynman.page.saving': 'Saving…',
  'feynman.page.saveGapCards': 'Save gap-cards',
  'feynman.page.savedCards':
    '{count, plural, one {# card created — scheduled for review.} other {# cards created — scheduled for review.}}',
  'feynman.page.gapCardsCreated': 'Gap-cards created (scheduled for review)',
  'feynman.page.teachAnother': 'Teach another concept',
}
