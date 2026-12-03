/**
 * Message keys owned by lane 11b for a deck's daily review goal (spec 10.110 DGT-001, DGT-002).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.goal.label': 'Daily goal',
  'l11b.goal.rowTitle': 'Today’s reviews against your goal for this deck',
  'l11b.goal.aspirational':
    'A number to aim at. Missing it changes nothing: no streak break, no catch-up queue.',
  'l11b.goal.field': 'Reviews a day',
  'l11b.goal.none': 'no goal',
  'l11b.goal.save': 'Save goal',
  'l11b.goal.clear': 'Clear goal',
  'l11b.goal.progressLine':
    '{done, plural, =0 {Nothing reviewed yet today} one {# review today} other {# reviews today}} of {goal}',
  'l11b.goal.metLine':
    '{done, plural, =0 {Goal met} one {Goal met: # review} other {Goal met: # reviews}}',
  'l11b.goal.capLine':
    '{goal, plural, =0 {Today reads as met} one {Today reads as met: your daily limit of # review decided} other {Today reads as met: your daily limit of # reviews decided}}',
  'l11b.goal.suggestion':
    'Your median over the last {days} days is {goal} a day. The number is yours to pick.',
  'l11b.goal.noHistory': 'No history yet, so there is nothing to suggest. Pick your own number.',
  'l11b.goal.err': 'The goal was not saved. Nothing changed.',
}

export const ar: Record<string, string> = {
  'l11b.goal.label': 'هدف يومي',
  'l11b.goal.rowTitle': 'مراجعات اليوم مقابل هدفك في هذه المجموعة',
  'l11b.goal.aspirational':
    'رقم تسعى إليه. تفويته لا يغيّر شيئًا: لا انقطاع لسلسلة، ولا طابور تعويض.',
  'l11b.goal.field': 'مراجعات في اليوم',
  'l11b.goal.none': 'بلا هدف',
  'l11b.goal.save': 'احفظ الهدف',
  'l11b.goal.clear': 'امسح الهدف',
  'l11b.goal.progressLine':
    '{done, plural, zero {لم تراجع شيئًا اليوم} one {مراجعة واحدة اليوم} two {مراجعتان اليوم} few {# مراجعات اليوم} many {# مراجعة اليوم} other {# مراجعة اليوم}} من {goal}',
  'l11b.goal.metLine':
    '{done, plural, zero {تحقق الهدف} one {تحقق الهدف: مراجعة واحدة} two {تحقق الهدف: مراجعتان} few {تحقق الهدف: # مراجعات} many {تحقق الهدف: # مراجعة} other {تحقق الهدف: # مراجعة}}',
  'l11b.goal.capLine':
    '{goal, plural, zero {يُقرأ اليوم كهدف محقق} one {يُقرأ اليوم كهدف محقق: حدّك اليومي مراجعة واحدة} two {يُقرأ اليوم كهدف محقق: حدّك اليومي مراجعتان} few {يُقرأ اليوم كهدف محقق: حدّك اليومي # مراجعات} many {يُقرأ اليوم كهدف محقق: حدّك اليومي # مراجعة} other {يُقرأ اليوم كهدف محقق: حدّك اليومي # مراجعة}}',
  'l11b.goal.suggestion': 'وسيطك في آخر {days} يومًا هو {goal} في اليوم. والرقم رقمك تختاره.',
  'l11b.goal.noHistory': 'لا سجل بعد، فلا شيء نقترحه. اختر رقمك بنفسك.',
  'l11b.goal.err': 'لم يُحفظ الهدف. لم يتغيّر شيء.',
}
