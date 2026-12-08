export const ar: Record<string, string> = {
  'capture.reliability.stage.sanitize': 'تعذّر تجهيز الصفحة، فلم يُحفظ شيء.',
  'capture.reliability.stage.store': 'تعذّر تخزين الملف، فلم يُحفظ شيء.',
  'capture.reliability.stage.enrich': 'حُفظ العنصر وسيكتمل بعد قليل.',
  'capture.reliability.updateRequired':
    'حدّث إضافة المتصفح لمتابعة الالتقاط. تحتاج إلى الإصدار {minimum} أو أحدث.',
  'capture.reliability.defaultedField':
    'حقل لا يرسله هذا الإصدار أخذ قيمته الافتراضية، والعنصر يسجّل ذلك.',
  'capture.reliability.heldUntilUpdate': 'بانتظار تحديث إضافة المتصفح.',
  'capture.reliability.mergeUndo':
    'دُمج مع لقطة أخرى. يمكنك التراجع عن ذلك خلال {hours, plural, zero {صفر ساعات} one {ساعة واحدة} two {ساعتين} few {# ساعات} many {# ساعة} other {# ساعة}}.',
  'capture.reliability.mergedFromOtherDevice': 'دُمج مع لقطة من جهاز آخر.',
  'capture.reliability.storageFreed': 'أُفرغت ملفات مؤقتة لإفساح مساحة، ثم حُفظت لقطتك.',
  'capture.reliability.storageRefused': 'لا توجد مساحة كافية: تحتاج {needed} والمتاح {available}.',
  'capture.reliability.retryManual': 'نُقل إلى مقدمة الصف.',
  'capture.reliability.lostAccess': 'لم يعد لديك وصول إلى الوجهة.',
  'capture.reliability.destinationGone': 'حُذفت الوجهة، فذهب هذا إلى صندوقك.',
  'capture.reliability.staleQueue':
    'هذه اللقطة أقدم من {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. أترسلها الآن؟',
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
  'capture.reliability.held.numbers':
    'لم يُحفظ. تحتاج هذه اللقطة إلى {needed} والمتاح على الجهاز {available}، حتى بعد مسح {freed} من الملفات المؤقتة.',
  'capture.reliability.held.numbersNoCache':
    'لم يُحفظ. تحتاج هذه اللقطة إلى {needed} والمتاح على الجهاز {available}.',
  'capture.reliability.held.copy': 'انسخ النص',
  'capture.reliability.held.copied': 'تم النسخ',
  'capture.reliability.held.retry': 'أعد المحاولة الآن',
  'capture.reliability.held.retryHint': 'ستُعاد المحاولة تلقائيًا عندما تتوفر مساحة على الجهاز.',
  'capture.reliability.queueFull':
    'قائمة الانتظار دون اتصال ممتلئة ({max} عنصر). لم يضِع شيء؛ أرسل عناصر أو احذفها أولًا.',
  'capture.reliability.cacheFreed': 'مُسح {freed} من الملفات المؤقتة لإفساح مساحة.',
}
