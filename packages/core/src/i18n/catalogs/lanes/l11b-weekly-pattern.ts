/**
 * Message keys owned by lane 11b for a deck's weekly pattern of lighter and rest days (spec 10.84
 * LWD-001 to LWD-003). Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'lwd.title': 'Lighter and rest days',
  'lwd.intro':
    'Pick a kind for each weekday. A lighter day aims at half your daily limit. A rest day aims at nothing and never blocks a review.',
  'lwd.groupLabel': 'Day kind for each weekday',
  'lwd.mark.normal': 'Normal',
  'lwd.mark.lighter': 'Lighter',
  'lwd.mark.rest': 'Rest',
  'lwd.dayAria': '{weekday}: {mark}',
  'lwd.target': '{target, plural, =0 {Nothing} one {# review} other {# reviews}}',
  'lwd.metEarly': 'Met from the start',
  'lwd.noNumber': 'No number',
  'lwd.noLimit':
    'This deck has no daily limit, so there is no number to lower. Your days are kept, and the targets show no number.',
  'lwd.weekTotal': 'Week total: {total}',
  'lwd.planTitle': 'Next two weeks',
  'lwd.change': '{from} becomes {to}',
  'lwd.previewCount':
    '{days, plural, =0 {Nothing changes in the next two weeks} one {# day changes in the next two weeks} other {# days change in the next two weeks}}',
  'lwd.cardsSafe': 'No card moves. Due dates stay where they are.',
  'lwd.preview': 'See the next two weeks',
  'lwd.hidePreview': 'Hide the preview',
  'lwd.save': 'Save pattern',
  'lwd.reset': 'Every day normal',
  'lwd.saved': 'Pattern saved.',
  'lwd.default': 'Every day is normal for now.',
  'lwd.loading': 'Loading your week…',
  'lwd.retry': 'Try again',
  'lwd.err':
    'The pattern was not saved. Deck options are saved separately and were not changed by this.',
  'lwd.refused': 'Keep at least one day normal or lighter, so there is a day to study on.',
  'l11b.consolidation.chronotype.aria': 'Chronotype',
  'l11b.consolidation.chronotype.label': 'Chronotype (owl {min} … lark {max})',
  'l11b.consolidation.sleepDebt.aria': 'Sleep debt hours',
  'l11b.consolidation.sleepDebt.label': 'Sleep debt (hours, {min}–{max})',
  'l11b.consolidation.maxDb.aria': 'Maximum acoustic dBa',
}
