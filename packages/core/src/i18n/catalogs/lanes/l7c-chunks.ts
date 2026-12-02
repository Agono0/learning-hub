/**
 * Message keys owned by lane 7c for chunked reading (spec 18.61 TKN-001 to TKN-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7c.chunks.gap': 'Pages {from} to {to} are not in any part',
  'l7c.chunks.gapOne': 'Page {page} is not in any part',
  'l7c.chunks.overlap': 'Part {a} overlaps part {b}',
  'l7c.chunks.outOfRange': 'Part {name} has pages outside 1 to {pages}',
  'l7c.chunks.badRange': 'Part {name} ends before it starts',
  'l7c.chunks.trimmedAway': 'Part {name} was inside the part before it and is gone',
  'l7c.chunks.overdue': '{days} days behind',
  'l7c.chunks.dueToday': 'Due today',
  'l7c.chunks.partTodo': 'Not started',
  'l7c.chunks.partReading': 'Reading',
  'l7c.chunks.partDone': 'Done',
  'l7c.chunks.summaryPrompt': 'In a sentence, what was this part about?',
}

export const ar: Record<string, string> = {
  'l7c.chunks.gap': 'الصفحات {from} إلى {to} ليست في أي جزء',
  'l7c.chunks.gapOne': 'الصفحة {page} ليست في أي جزء',
  'l7c.chunks.overlap': 'الجزء {a} يتقاطع مع الجزء {b}',
  'l7c.chunks.outOfRange': 'الجزء {name} فيه صفحات خارج 1 إلى {pages}',
  'l7c.chunks.badRange': 'الجزء {name} ينتهي قبل أن يبدأ',
  'l7c.chunks.trimmedAway': 'الجزء {name} كان داخل الجزء الذي قبله ولم يبق منه شيء',
  'l7c.chunks.overdue': 'متأخر {days} يومًا',
  'l7c.chunks.dueToday': 'مستحق اليوم',
  'l7c.chunks.partTodo': 'لم يبدأ',
  'l7c.chunks.partReading': 'قيد القراءة',
  'l7c.chunks.partDone': 'تم',
  'l7c.chunks.summaryPrompt': 'في جملة واحدة، عن ماذا كان هذا الجزء؟',
}
