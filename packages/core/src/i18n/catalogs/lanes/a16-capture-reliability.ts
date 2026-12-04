/**
 * Message keys owned by lane A16 for capture reliability (spec 17.08). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.reliability.stage.sanitize': 'The page could not be prepared, so nothing was saved.',
  'capture.reliability.stage.store': 'The file could not be stored, so nothing was saved.',
  'capture.reliability.stage.enrich': 'The item was saved and will be completed shortly.',
  'capture.reliability.updateRequired':
    'Update the extension to keep capturing. Version {minimum} or newer is needed.',
  'capture.reliability.defaultedField':
    'A field this version does not send took its default, and the item records that.',
  'capture.reliability.heldUntilUpdate': 'Waiting until the extension updates.',
  'capture.reliability.mergeUndo': 'Merged with another clip. You can undo this for {hours} hours.',
  'capture.reliability.mergedFromOtherDevice': 'Merged with a clip from another device.',
  'capture.reliability.storageFreed': 'Cleared cached files to make room, then saved your capture.',
  'capture.reliability.storageRefused': 'Not enough space: {needed} needed, {available} available.',
  'capture.reliability.retryManual': 'Moved to the front of the queue.',
  'capture.reliability.lostAccess': 'You no longer have access to the destination.',
  'capture.reliability.destinationGone': 'The destination was deleted, so this went to your inbox.',
  'capture.reliability.staleQueue': 'This capture is more than {days} days old. Send it now?',
  'capture.reliability.reconnectSummary':
    'Back online: {sent} sent, {merged} merged, {parked} waiting, {skipped} moved.',
  'capture.reliability.failure.network': 'You are offline, so this capture is waiting.',
  'capture.reliability.action.network': 'It will retry when you are back online.',
  'capture.reliability.failure.auth': 'Your session ended. Sign in to save this.',
  'capture.reliability.action.auth': 'Sign in, then retry.',
  'capture.reliability.failure.size': 'This is too large to save.',
  'capture.reliability.action.size': 'Try a smaller file or a shorter selection.',
  'capture.reliability.failure.type': 'This kind of file cannot be saved yet.',
  'capture.reliability.action.type': 'Save the link instead.',
  'capture.reliability.failure.permission':
    'Learning HUB does not have permission to read this page.',
  'capture.reliability.action.permission': 'Allow access, then capture again.',
  'capture.reliability.failure.storage': 'Your storage is full.',
  'capture.reliability.action.storage': 'Free some space.',
  'capture.reliability.failure.parse': 'This file could not be read.',
  'capture.reliability.action.parse': 'Open the file and copy what you need.',
  'capture.reliability.failure.rate_limit': 'Too many captures at once. This one waits its turn.',
  'capture.reliability.action.rate_limit': 'Wait a minute.',
  'capture.reliability.failure.server': 'The server had a problem. Your capture is kept.',
  'capture.reliability.action.server': 'Try again in a moment.',
}

export const ar: Record<string, string> = {
  'capture.reliability.stage.sanitize': 'تعذّر تجهيز الصفحة، فلم يُحفظ شيء.',
  'capture.reliability.stage.store': 'تعذّر تخزين الملف، فلم يُحفظ شيء.',
  'capture.reliability.stage.enrich': 'حُفظ العنصر وسيكتمل بعد قليل.',
  'capture.reliability.updateRequired':
    'حدّث الإضافة لمتابعة الالتقاط. تحتاج إلى الإصدار {minimum} أو أحدث.',
  'capture.reliability.defaultedField':
    'حقل لا يرسله هذا الإصدار أخذ قيمته الافتراضية، والعنصر يسجّل ذلك.',
  'capture.reliability.heldUntilUpdate': 'بانتظار تحديث الإضافة.',
  'capture.reliability.mergeUndo': 'دُمج مع لقطة أخرى. يمكنك التراجع عن ذلك خلال {hours} ساعة.',
  'capture.reliability.mergedFromOtherDevice': 'دُمج مع لقطة من جهاز آخر.',
  'capture.reliability.storageFreed': 'أُفرغت ملفات مؤقتة لإفساح مساحة، ثم حُفظت لقطتك.',
  'capture.reliability.storageRefused': 'لا توجد مساحة كافية: تحتاج {needed} والمتاح {available}.',
  'capture.reliability.retryManual': 'نُقل إلى مقدمة الصف.',
  'capture.reliability.lostAccess': 'لم يعد لديك وصول إلى الوجهة.',
  'capture.reliability.destinationGone': 'حُذفت الوجهة، فذهب هذا إلى صندوقك.',
  'capture.reliability.staleQueue': 'هذه اللقطة أقدم من {days} يومًا. أترسلها الآن؟',
  'capture.reliability.reconnectSummary':
    'عدت للاتصال: أُرسل {sent}، ودُمج {merged}، وبانتظار {parked}، ونُقل {skipped}.',
  'capture.reliability.failure.network': 'أنت غير متصل، فهذه اللقطة تنتظر.',
  'capture.reliability.action.network': 'ستُعاد المحاولة عند عودة الاتصال.',
  'capture.reliability.failure.auth': 'انتهت جلستك. سجّل الدخول لحفظ هذا.',
  'capture.reliability.action.auth': 'سجّل الدخول ثم أعد المحاولة.',
  'capture.reliability.failure.size': 'هذا أكبر من أن يُحفظ.',
  'capture.reliability.action.size': 'جرّب ملفًا أصغر أو تحديدًا أقصر.',
  'capture.reliability.failure.type': 'هذا النوع من الملفات لا يمكن حفظه بعد.',
  'capture.reliability.action.type': 'احفظ الرابط بدلًا منه.',
  'capture.reliability.failure.permission': 'لا تملك Learning HUB إذنًا لقراءة هذه الصفحة.',
  'capture.reliability.action.permission': 'اسمح بالوصول ثم التقط مرة أخرى.',
  'capture.reliability.failure.storage': 'مساحتك ممتلئة.',
  'capture.reliability.action.storage': 'أفرغ بعض المساحة.',
  'capture.reliability.failure.parse': 'تعذّرت قراءة هذا الملف.',
  'capture.reliability.action.parse': 'افتح الملف وانسخ ما تحتاجه.',
  'capture.reliability.failure.rate_limit': 'لقطات كثيرة في وقت واحد. هذه تنتظر دورها.',
  'capture.reliability.action.rate_limit': 'انتظر دقيقة.',
  'capture.reliability.failure.server': 'حدثت مشكلة في الخادم. لقطتك محفوظة.',
  'capture.reliability.action.server': 'أعد المحاولة بعد قليل.',
}
