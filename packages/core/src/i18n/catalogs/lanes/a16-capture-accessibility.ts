/**
 * Message keys owned by lane A16 for capture accessibility (spec 17.10). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.a11y.command.savePage': 'Save this page to Reader',
  'capture.a11y.command.createCard': 'Create a flashcard from the selection',
  'capture.a11y.hint.keyboard':
    'To capture with the keyboard: select text, press the Menu key, then choose Create flashcard.',
  'capture.a11y.result.saved': '{title} saved to {place}.',
  'capture.a11y.result.savedForLater': 'Saved for later. It will be sent when you are back online.',
  'capture.a11y.result.cut': 'Cut to {kept} characters.',
  'capture.a11y.lastCapture.saved': 'Last capture: {text}',
  'capture.a11y.lastCapture.failed': 'Last capture failed.',
  'capture.a11y.pairing.saved': 'Saved.',
  'capture.a11y.pairing.connected': 'Connected to port {port}.',
  'capture.a11y.pairing.noAnswer': 'Saved, but nothing answered on port {port}.',
  'capture.a11y.pairing.tokenEmpty': 'Paste the pairing token first.',
  'capture.a11y.pairing.portRange': 'Port must be a number from {min} to {max}, using {fallback}.',
  'capture.a11y.alt.decorative': 'Decorative image. Screen readers skip it.',
  'capture.a11y.alt.fromSource': 'Alt text from the page.',
  'capture.a11y.alt.acceptedSuggestion': 'Suggested alt text, accepted by you.',
  'capture.a11y.alt.missing': 'No alt text. Add one so the image is readable.',
  'capture.a11y.sheet.shareTarget': '{name}, {count} items shared.',
  'capture.a11y.sheet.destination': 'Saving to {folder}. {inside} folders inside.',
  'capture.a11y.sheet.camera': 'Take a photo with the camera.',
  'capture.a11y.sheet.cameraReason':
    'The camera is used only for the photo you take now. Nothing is recorded in the background.',
  'capture.a11y.sheet.voice.started': 'Recording started.',
  'capture.a11y.sheet.voice.stopped': 'Recording stopped, {seconds} seconds.',
  'capture.a11y.error.bad_url':
    'This page type cannot be saved. Nothing was saved. Open a normal web page and try again.',
  'capture.a11y.error.blank_selection':
    'Select some text first. Nothing was saved. Select the words you want, then try again.',
  'capture.a11y.error.no_deck':
    'Create a deck in Learning HUB first. Nothing was saved. Make a deck, then capture again.',
  'capture.a11y.error.no_backend':
    'Learning HUB is not running. Nothing was saved. Open the app, then try again.',
  'capture.a11y.error.too_large':
    'The page was too large. Nothing was saved. Try a smaller page or save the link instead.',
  'capture.a11y.error.unreadable':
    'The page could not be read. It was saved as a bookmark. Open it to keep the address.',
  'capture.a11y.error.rejected':
    'The server refused this capture. Nothing was saved. Check your connection and try again.',
  'capture.a11y.error.bad_url.sentence': 'This page type cannot be saved.',
  'capture.a11y.error.bad_url.next': 'Open a normal web page and try again.',
  'capture.a11y.error.blank_selection.sentence': 'No text was selected.',
  'capture.a11y.error.blank_selection.next': 'Select the words you want, then try again.',
  'capture.a11y.error.no_deck.sentence': 'There is no deck to save this card to.',
  'capture.a11y.error.no_deck.next': 'Create a deck in Learning HUB, then try again.',
  'capture.a11y.error.no_backend.sentence': 'Learning HUB is not running.',
  'capture.a11y.error.no_backend.next': 'Open the app, then try again.',
  'capture.a11y.error.too_large.sentence': 'The page was too large.',
  'capture.a11y.error.too_large.next': 'Try a smaller page or save the link instead.',
  'capture.a11y.error.unreadable.sentence': 'The page could not be read.',
  'capture.a11y.error.unreadable.next': 'Open the saved bookmark to keep the address.',
  'capture.a11y.error.rejected.sentence': 'The server refused this capture.',
  'capture.a11y.error.rejected.next': 'Check your connection and try again.',
}

export const ar: Record<string, string> = {
  'capture.a11y.command.savePage': 'احفظ هذه الصفحة في القارئ',
  'capture.a11y.command.createCard': 'أنشئ بطاقة من التحديد',
  'capture.a11y.hint.keyboard':
    'للالتقاط من لوحة المفاتيح: حدّد النص، اضغط مفتاح القائمة، ثم اختر إنشاء بطاقة.',
  'capture.a11y.result.saved': 'حُفظ {title} في {place}.',
  'capture.a11y.result.savedForLater': 'حُفظ لوقت لاحق. سيُرسل عند عودة الاتصال.',
  'capture.a11y.result.cut': 'قُصّ إلى {kept} حرفًا.',
  'capture.a11y.lastCapture.saved': 'آخر التقاط: {text}',
  'capture.a11y.lastCapture.failed': 'فشل آخر التقاط.',
  'capture.a11y.pairing.saved': 'حُفظ.',
  'capture.a11y.pairing.connected': 'متصل بالمنفذ {port}.',
  'capture.a11y.pairing.noAnswer': 'حُفظ، لكن لا شيء استجاب على المنفذ {port}.',
  'capture.a11y.pairing.tokenEmpty': 'الصق رمز الاقتران أولًا.',
  'capture.a11y.pairing.portRange':
    'يجب أن يكون المنفذ رقمًا من {min} إلى {max}، ويُستخدم {fallback}.',
  'capture.a11y.alt.decorative': 'صورة زخرفية. قارئات الشاشة تتجاوزها.',
  'capture.a11y.alt.fromSource': 'النص البديل من الصفحة.',
  'capture.a11y.alt.acceptedSuggestion': 'نص بديل مقترح، وافقت عليه.',
  'capture.a11y.alt.missing': 'لا يوجد نص بديل. أضف واحدًا لتكون الصورة مقروءة.',
  'capture.a11y.sheet.shareTarget': '{name}، {count} عناصر تمت مشاركتها.',
  'capture.a11y.sheet.destination': 'الحفظ في {folder}. بداخلها {inside} مجلدات.',
  'capture.a11y.sheet.camera': 'التقط صورة بالكاميرا.',
  'capture.a11y.sheet.cameraReason':
    'تُستخدم الكاميرا للصورة التي تلتقطها الآن فقط. لا يُسجَّل شيء في الخلفية.',
  'capture.a11y.sheet.voice.started': 'بدأ التسجيل.',
  'capture.a11y.sheet.voice.stopped': 'توقف التسجيل، {seconds} ثانية.',
  'capture.a11y.error.bad_url':
    'هذا النوع من الصفحات لا يمكن حفظه. لم يُحفظ شيء. افتح صفحة ويب عادية وأعد المحاولة.',
  'capture.a11y.error.blank_selection':
    'حدّد نصًا أولًا. لم يُحفظ شيء. حدّد الكلمات التي تريدها ثم أعد المحاولة.',
  'capture.a11y.error.no_deck':
    'أنشئ مجموعة في Learning HUB أولًا. لم يُحفظ شيء. أنشئ مجموعة ثم التقط مرة أخرى.',
  'capture.a11y.error.no_backend':
    'Learning HUB لا يعمل. لم يُحفظ شيء. افتح التطبيق ثم أعد المحاولة.',
  'capture.a11y.error.too_large':
    'الصفحة كبيرة جدًا. لم يُحفظ شيء. جرّب صفحة أصغر أو احفظ الرابط بدلًا منها.',
  'capture.a11y.error.unreadable':
    'تعذّرت قراءة الصفحة. حُفظت كعلامة مرجعية. افتحها للاحتفاظ بالعنوان.',
  'capture.a11y.error.rejected':
    'رفض الخادم هذا الالتقاط. لم يُحفظ شيء. تحقّق من اتصالك وأعد المحاولة.',
  'capture.a11y.error.bad_url.sentence': 'هذا النوع من الصفحات لا يمكن حفظه.',
  'capture.a11y.error.bad_url.next': 'افتح صفحة ويب عادية وأعد المحاولة.',
  'capture.a11y.error.blank_selection.sentence': 'لم يُحدَّد أي نص.',
  'capture.a11y.error.blank_selection.next': 'حدّد الكلمات التي تريدها ثم أعد المحاولة.',
  'capture.a11y.error.no_deck.sentence': 'لا توجد مجموعة لحفظ هذه البطاقة فيها.',
  'capture.a11y.error.no_deck.next': 'أنشئ مجموعة في Learning HUB ثم أعد المحاولة.',
  'capture.a11y.error.no_backend.sentence': 'Learning HUB لا يعمل.',
  'capture.a11y.error.no_backend.next': 'افتح التطبيق ثم أعد المحاولة.',
  'capture.a11y.error.too_large.sentence': 'الصفحة كبيرة جدًا.',
  'capture.a11y.error.too_large.next': 'جرّب صفحة أصغر أو احفظ الرابط بدلًا منها.',
  'capture.a11y.error.unreadable.sentence': 'تعذّرت قراءة الصفحة.',
  'capture.a11y.error.unreadable.next': 'افتح العلامة المرجعية المحفوظة للاحتفاظ بالعنوان.',
  'capture.a11y.error.rejected.sentence': 'رفض الخادم هذا الالتقاط.',
  'capture.a11y.error.rejected.next': 'تحقّق من اتصالك وأعد المحاولة.',
}
