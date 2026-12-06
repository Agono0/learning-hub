/**
 * Message keys for the inbox page literals (section 6 close-out, capture inbox translation).
 * Own file, own prefix `s6m.inbox.`. Keys must be unique across the whole catalog.
 */
export const ar: Record<string, string> = {
  's6m.inbox.acceptNote': 'اقبلها كملاحظة',
  's6m.inbox.acceptCard': 'اقبلها كبطاقة',
  's6m.inbox.defer': 'أجّلها',
  's6m.inbox.discard': 'تجاهلها',
  's6m.inbox.createCard': 'أنشئ البطاقة',
  's6m.inbox.cancel': 'إلغاء',
  's6m.inbox.restore': 'استعادة',
  's6m.inbox.deferTomorrow': 'أجّلها إلى الغد',
  's6m.inbox.clear': 'مسح التحديد',
  's6m.inbox.toastAccepted': 'تم قبول الالتقاط',
  's6m.inbox.toastDeferred': 'تم تأجيل الالتقاط',
  's6m.inbox.quickCapture': 'التقاط سريع',
  's6m.inbox.backOn': 'تعود في {date}',
  's6m.inbox.chooseDeckFirst': 'اختر مجموعة أولًا.',
  's6m.inbox.chooseDeck': 'اختر مجموعة',
  's6m.inbox.deck': 'المجموعة',
  's6m.inbox.front': 'الوجه الأمامي',
  's6m.inbox.back': 'الوجه الخلفي',
  's6m.inbox.bringBackOn': 'أعدها في',
  's6m.inbox.bringBackHint':
    'من الغد حتى {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} من اليوم.',
  's6m.inbox.title': 'صندوق الوارد',
  's6m.inbox.subtitle':
    'التقاطات تنتظر قرارًا: حوّلها إلى ملاحظة أو بطاقة، أو أعدها لاحقًا، أو تجاهلها.',
  's6m.inbox.stateLabel': 'حالة الالتقاط',
  's6m.inbox.tabNew': 'جديدة',
  's6m.inbox.tabDeferred': 'مؤجلة',
  's6m.inbox.tabAccepted': 'مقبولة',
  's6m.inbox.tabDiscarded': 'متجاهلة',
  's6m.inbox.selected':
    '{count, plural, zero {لا شيء محدد} one {تم تحديد عنصر واحد} two {تم تحديد عنصرين} few {تم تحديد # عناصر} many {تم تحديد # عنصرًا} other {تم تحديد # عنصر}}',
  's6m.inbox.selectCapture': 'حدّد الالتقاط: {text}',
}
