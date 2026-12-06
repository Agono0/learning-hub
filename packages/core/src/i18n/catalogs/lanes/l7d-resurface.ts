/**
 * Message keys owned by lane 7d for highlight resurfacing (spec 18.68 HLX-001 to HLX-004).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7d.resurface.explain': 'Shown because you have not seen it for {days} days',
  'l7d.resurface.explainOne': 'Shown because you have not seen it for a day',
  'l7d.resurface.explainToday': 'Shown because you saw it earlier today',
  'l7d.resurface.explainNew': 'Shown because you have not read it again yet',
  'l7d.resurface.empty': 'Nothing to revisit today',
  'l7d.resurface.openLibrary': 'Open the library',
  'l7d.resurface.kept': 'Kept',
  'l7d.resurface.discarded': 'Discarded, undo available',
  'l7d.resurface.suggestLabel': 'Suggested by simple rules, not by AI',
    'l7d.resurface.suggestCount':
    '{n, plural, zero {none suggested} one {# suggested} two {# suggested} few {# suggested} many {# suggested} other {# suggested}}',
  'l7d.resurface.itemLineUnmeasured':
    '{left} left today, counts as seen after {seconds}s on screen',
    'l7d.resurface.clozeCount':
    '{n, plural, zero {no cards made} one {# card made} two {# cards made} few {# cards made} many {# cards made} other {# cards made}}, {m, plural, zero {none dropped} one {# dropped} two {# dropped} few {# dropped} many {# dropped} other {# dropped}} because the answer was not in the text',
}
