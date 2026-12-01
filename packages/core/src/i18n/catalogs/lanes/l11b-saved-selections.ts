/**
 * Message keys owned by lane 11b for saved custom selections (spec 10.111 FDK-001, FDK-002).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.selection.title': 'Saved selections',
  'l11b.selection.explain':
    'A saved selection keeps the filters, not the cards. Opening it picks again from whatever matches now, and no card moves.',
  'l11b.selection.name': 'Name this selection',
  'l11b.selection.namePlaceholder': 'due verbs, up to 30',
  'l11b.selection.save': 'Save selection',
  'l11b.selection.saved': 'Saved.',
  'l11b.selection.saveErr': 'That name is taken, or the selection was not saved.',
  'l11b.selection.previewFirst': 'Preview a selection first, then name and save it here.',
  'l11b.selection.none': 'Nothing saved yet.',
  'l11b.selection.run': 'Open',
  'l11b.selection.delete': 'Delete',
  'l11b.selection.empty':
    '"{name}" matches no cards now. Edit its filters or delete it; nothing was opened.',
  'l11b.selection.runErr': 'That selection could not be opened.',
  'l11b.selection.part.states': '{states} cards',
  'l11b.selection.part.tags': 'tagged {tags}',
  'l11b.selection.part.decks': 'in {count} decks',
  'l11b.selection.part.allDecks': 'all decks',
  'l11b.selection.part.minLapses': 'at least {count} lapses',
  'l11b.selection.part.recall': 'recall below {value}',
  'l11b.selection.part.dueBy': 'due within {days} days',
  'l11b.selection.part.limit': 'up to {count}',
  'l11b.selection.part.sort': 'ordered by {sort}',
}

export const ar: Record<string, string> = {
  'l11b.selection.title': 'اختيارات محفوظة',
  'l11b.selection.explain':
    'الاختيار المحفوظ يحفظ المرشّحات لا البطاقات. فتحه يختار من جديد مما يطابق الآن، ولا تتحرك أي بطاقة.',
  'l11b.selection.name': 'اسم هذا الاختيار',
  'l11b.selection.namePlaceholder': 'أفعال مستحقة، حتى ٣٠',
  'l11b.selection.save': 'احفظ الاختيار',
  'l11b.selection.saved': 'حُفظ.',
  'l11b.selection.saveErr': 'الاسم مستخدم، أو لم يُحفظ الاختيار.',
  'l11b.selection.previewFirst': 'عاين اختيارًا أولًا، ثم سمِّه واحفظه هنا.',
  'l11b.selection.none': 'لا شيء محفوظ بعد.',
  'l11b.selection.run': 'افتح',
  'l11b.selection.delete': 'احذف',
  'l11b.selection.empty': '«{name}» لا يطابق أي بطاقة الآن. عدّل مرشّحاته أو احذفه؛ لم يُفتح شيء.',
  'l11b.selection.runErr': 'تعذّر فتح هذا الاختيار.',
  'l11b.selection.part.states': 'بطاقات {states}',
  'l11b.selection.part.tags': 'بوسم {tags}',
  'l11b.selection.part.decks': 'في {count} مجموعة',
  'l11b.selection.part.allDecks': 'كل المجموعات',
  'l11b.selection.part.minLapses': 'بتعثّر {count} على الأقل',
  'l11b.selection.part.recall': 'استرجاع أقل من {value}',
  'l11b.selection.part.dueBy': 'مستحقة خلال {days} يومًا',
  'l11b.selection.part.limit': 'حتى {count}',
  'l11b.selection.part.sort': 'بترتيب {sort}',
}
