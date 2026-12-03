/**
 * Message keys owned by the flashcards lane for forgetting a card and setting its due date by hand
 * (spec 10.68 FGT-001/003, spec 10.51 RSC-001). Add this lane's keys here, in both locales, and
 * nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6c.cs.title': 'Card schedule',
  'l6c.cs.subtitle':
    'Forget a card, or choose the day it is next due. Each action shows what changes before it runs, and each one can be undone.',
  'l6c.cs.deck': 'Deck',
  'l6c.cs.cards': 'Cards',
  'l6c.cs.empty': 'No cards in this deck yet.',
  'l6c.cs.noDecks': 'There are no decks yet. Make a deck and add cards to it first.',
  'l6c.cs.loading': 'Loading cards',
  'l6c.cs.loadError': 'The cards did not load. Nothing was changed.',
  'l6c.cs.state.0': 'New',
  'l6c.cs.state.1': 'Learning',
  'l6c.cs.state.2': 'Review',
  'l6c.cs.state.3': 'Relearning',
  'l6c.cs.due': 'Due {date}',
  'l6c.cs.reps': '{count, plural, one {# review} other {# reviews}}',
  'l6c.cs.setDue': 'Set due date',
  'l6c.cs.forget': 'Forget',
  'l6c.cs.setDue.title': 'Set the due date',
  'l6c.cs.setDue.day': 'Due on',
  'l6c.cs.setDue.note':
    'This replaces the scheduler\u2019s date for this card only. Its memory stays, and the next grade schedules it normally.',
  'l6c.cs.setDue.preview': 'Preview',
  'l6c.cs.setDue.later':
    'Due moves from {from} to {to}, {days, plural, one {# day} other {# days}} later.',
  'l6c.cs.setDue.earlier':
    'Due moves from {from} to {to}, {days, plural, one {# day} other {# days}} sooner.',
  'l6c.cs.setDue.early': 'This card is not due yet. It will come up before the scheduler planned.',
  'l6c.cs.setDue.confirm': 'Set to {date}',
  'l6c.cs.setDue.done': 'Due date set to {date}.',
  'l6c.cs.forget.title': 'Forget this card',
  'l6c.cs.forget.lost':
    'This discards {reps, plural, one {# review} other {# reviews}} and {lapses, plural, one {# lapse} other {# lapses}} of memory. The card goes back to the new queue.',
  'l6c.cs.forget.keeps':
    'The wording, tags and deck stay. Your review history stays on the record.',
  'l6c.cs.forget.confirm': 'Forget card',
  'l6c.cs.forget.done': 'Card forgotten. It is back in the new queue.',
  'l6c.cs.undo': 'Undo',
  'l6c.cs.undone': 'Undone. The card is back as it was.',
  'l6c.cs.cancel': 'Cancel',
  'l6c.cs.close': 'Close',
  'l6c.cs.err.nothing_to_forget': 'This card is new and has nothing to forget.',
  'l6c.cs.err.card_is_new': 'A new card has no due date to change. It comes up in the new queue.',
  'l6c.cs.err.bad_date': 'That is not a date.',
  'l6c.cs.err.date_in_past': 'Pick today or a later day.',
  'l6c.cs.err.date_too_far': 'That is more than ten years away.',
  'l6c.cs.err.same_day': 'The card is already due on that day.',
  'l6c.cs.err.card_changed_since': 'The card changed since, so nothing was changed or undone.',
  'l6c.cs.err.generic': 'That did not run. Nothing was changed.',
}

export const ar: Record<string, string> = {
  'l6c.cs.title': 'جدولة البطاقات',
  'l6c.cs.subtitle':
    'انسَ بطاقة، أو اختر اليوم الذي تستحق فيه المراجعة. كل إجراء يعرض ما سيتغيّر قبل أن يُنفَّذ، ويمكن التراجع عنه.',
  'l6c.cs.deck': 'المجموعة',
  'l6c.cs.cards': 'البطاقات',
  'l6c.cs.empty': 'لا توجد بطاقات في هذه المجموعة بعد.',
  'l6c.cs.noDecks': 'لا توجد مجموعات بعد. أنشئ مجموعة وأضف إليها بطاقات أولاً.',
  'l6c.cs.loading': 'جارٍ تحميل البطاقات',
  'l6c.cs.loadError': 'تعذّر تحميل البطاقات. لم يتغيّر شيء.',
  'l6c.cs.state.0': 'جديدة',
  'l6c.cs.state.1': 'قيد التعلّم',
  'l6c.cs.state.2': 'مراجعة',
  'l6c.cs.state.3': 'إعادة تعلّم',
  'l6c.cs.due': 'تستحق في {date}',
  'l6c.cs.reps':
    '{count, plural, zero {لا مراجعات} =0 {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}}',
  'l6c.cs.setDue': 'تحديد موعد الاستحقاق',
  'l6c.cs.forget': 'نسيان',
  'l6c.cs.setDue.title': 'تحديد موعد الاستحقاق',
  'l6c.cs.setDue.day': 'تستحق في',
  'l6c.cs.setDue.note':
    'هذا يستبدل موعد المجدول لهذه البطاقة وحدها. تبقى ذاكرتها كما هي، والتقييم التالي يجدولها بشكل عادي.',
  'l6c.cs.setDue.preview': 'معاينة',
  'l6c.cs.setDue.later':
    'ينتقل الموعد من {from} إلى {to}، أي بعد {days, plural, zero {# يومًا} one {يوم} two {يومين} few {# أيام} many {# يومًا} other {# يومًا}}.',
  'l6c.cs.setDue.earlier':
    'ينتقل الموعد من {from} إلى {to}، أي قبل {days, plural, zero {# يومًا} one {يوم} two {يومين} few {# أيام} many {# يومًا} other {# يومًا}}.',
  'l6c.cs.setDue.early': 'هذه البطاقة لم يحن موعدها بعد. ستظهر قبل الموعد الذي خطّط له المجدول.',
  'l6c.cs.setDue.confirm': 'التحديد إلى {date}',
  'l6c.cs.setDue.done': 'تم تحديد الموعد إلى {date}.',
  'l6c.cs.forget.title': 'نسيان هذه البطاقة',
  'l6c.cs.forget.lost':
    'سيُمحى من الذاكرة {reps, plural, zero {لا مراجعات} =0 {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعة} other {# مراجعة}} و{lapses, plural, zero {لا تعثّرات} =0 {لا تعثّرات} one {تعثّر واحد} two {تعثّران} few {# تعثّرات} many {# تعثّرًا} other {# تعثّرًا}}. وتعود البطاقة إلى قائمة البطاقات الجديدة.',
  'l6c.cs.forget.keeps': 'يبقى نص البطاقة ووسومها ومجموعتها. ويبقى سجل مراجعاتك محفوظًا.',
  'l6c.cs.forget.confirm': 'نسيان البطاقة',
  'l6c.cs.forget.done': 'تم نسيان البطاقة. عادت إلى قائمة البطاقات الجديدة.',
  'l6c.cs.undo': 'تراجع',
  'l6c.cs.undone': 'تم التراجع. عادت البطاقة كما كانت.',
  'l6c.cs.cancel': 'إلغاء',
  'l6c.cs.close': 'إغلاق',
  'l6c.cs.err.nothing_to_forget': 'هذه البطاقة جديدة ولا شيء فيها لتنساه.',
  'l6c.cs.err.card_is_new':
    'البطاقة الجديدة ليس لها موعد استحقاق لتغييره. ستظهر في قائمة البطاقات الجديدة.',
  'l6c.cs.err.bad_date': 'هذا ليس تاريخًا صحيحًا.',
  'l6c.cs.err.date_in_past': 'اختر اليوم أو يومًا لاحقًا.',
  'l6c.cs.err.date_too_far': 'هذا التاريخ بعيد أكثر من عشر سنوات.',
  'l6c.cs.err.same_day': 'البطاقة تستحق في هذا اليوم بالفعل.',
  'l6c.cs.err.card_changed_since': 'تغيّرت البطاقة منذ ذلك الحين، لذلك لم يتغيّر شيء ولم يحدث تراجع.',
  'l6c.cs.err.generic': 'لم يتم التنفيذ. لم يتغيّر شيء.',
}
