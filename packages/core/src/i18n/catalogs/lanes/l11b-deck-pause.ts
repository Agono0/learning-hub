/**
 * Message keys owned by lane 11b for pausing a deck until a date (spec 10.35, CFD-001 to CFD-003).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.pause.button': 'Pause this deck',
  'l11b.pause.end': 'End the pause',
  'l11b.pause.badge': 'Paused until {date}',
  'l11b.pause.title': 'Pause {name}?',
  'l11b.pause.body':
    'The deck leaves the queue until the day you come back. No card changes and no review is lost: due dates keep passing while it waits, and the deck rejoins by itself.',
  'l11b.pause.until': 'Back on',
  'l11b.pause.days': '{count, plural, =0 {no days} one {# day} other {# days}} out of the queue',
  'l11b.pause.openEnded': 'For an open-ended break, suspend the cards instead of pausing the deck.',
  'l11b.pause.confirm': 'Pause the deck',
  'l11b.pause.cancel': 'Cancel',
  'l11b.pause.failed': 'That pause did not take. Check the date and try again.',
  'l11b.pause.endFailed': 'The pause was not ended. Try again.',
  'l11b.pause.needDate': 'Pick the day the deck comes back.',
  'l11b.vacation.title': 'Vacation mode',
  'l11b.vacation.hint':
    'One switch pauses {decks, plural, =0 {no decks} one {# deck} other {# decks}} and {cards, plural, =0 {no cards} one {# card} other {# cards}} due until the day you come back.',
  'l11b.vacation.until': 'Back on',
  'l11b.vacation.start': 'Start the break',
  'l11b.vacation.running':
    'Every deck is paused until {date}. Nothing is lost: the cards wait and due dates keep passing.',
  'l11b.vacation.end': 'End it early',
  'l11b.vacation.kept': 'A deck already paused for longer keeps its own day.',
  'l11b.vacation.needDate': 'Pick the day you come back.',
  'l11b.vacation.failed': 'The break was not started. Check the date and try again.',
  'l11b.vacation.endFailed': 'The break was not ended. Try again.',
}

export const ar: Record<string, string> = {
  'l11b.pause.button': 'إيقاف هذا الرزمة مؤقتًا',
  'l11b.pause.end': 'إنهاء الإيقاف',
  'l11b.pause.badge': 'موقوفة حتى {date}',
  'l11b.pause.title': 'إيقاف {name} مؤقتًا؟',
  'l11b.pause.body':
    'تخرج الرزمة من قائمة الانتظار حتى اليوم الذي تعود فيه. لا يتغيّر أي بطاقة ولا تضيع أي مراجعة: تواريخ الاستحقاق تمرّ أثناء الانتظار، وتعود الرزمة من تلقاء نفسها.',
  'l11b.pause.until': 'العودة في',
  'l11b.pause.days':
    '{count, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}} خارج قائمة الانتظار',
  'l11b.pause.openEnded': 'للانقطاع غير المحدد، أوقف البطاقات بدل إيقاف الرزمة.',
  'l11b.pause.confirm': 'إيقاف الرزمة',
  'l11b.pause.cancel': 'إلغاء',
  'l11b.pause.failed': 'لم يتم الإيقاف. تحقّق من التاريخ وحاول مرة أخرى.',
  'l11b.pause.endFailed': 'لم يُنهَ الإيقاف. حاول مرة أخرى.',
  'l11b.pause.needDate': 'اختر اليوم الذي تعود فيه الرزمة.',
  'l11b.vacation.title': 'وضع الإجازة',
  'l11b.vacation.hint':
    'مفتاح واحد يوقف {decks, plural, zero {لا رزم} one {رزمة واحدة} two {رزمتان} few {# رزم} many {# رزمة} other {# رزمة}} و{cards, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}} مستحقة حتى اليوم الذي تعود فيه.',
  'l11b.vacation.until': 'العودة في',
  'l11b.vacation.start': 'ابدأ الإجازة',
  'l11b.vacation.running':
    'كل الرزم موقوفة حتى {date}. لا شيء يضيع: البطاقات تنتظر وتواريخ الاستحقاق تمرّ.',
  'l11b.vacation.end': 'أنهِها مبكرًا',
  'l11b.vacation.kept': 'الرزمة الموقوفة لمدة أطول تحتفظ بتاريخها.',
  'l11b.vacation.needDate': 'اختر اليوم الذي تعود فيه.',
  'l11b.vacation.failed': 'لم تبدأ الإجازة. تحقّق من التاريخ وحاول مرة أخرى.',
  'l11b.vacation.endFailed': 'لم تُنهَ الإجازة. حاول مرة أخرى.',
}
