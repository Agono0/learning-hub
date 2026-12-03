/**
 * Message keys owned by lane A16: quick capture (spec 17.02, QCP-001..012). Both locales live here
 * and nowhere else; keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
// capture.detect.fileTooLarge is owned by a16-capture-clipper; not redefined here.
export const en: Record<string, string> = {
  'capture.dictation.consentAllow': 'Use the microphone',
  'capture.dictation.consentBody':
    'Dictation uses this browser\u2019s speech service. Your voice may be sent to it, and it may be kept there.',
  'capture.dictation.consentDeny': 'Not now',
  'capture.dictation.consentRequired': 'The microphone is off for dictation. Turn it on to speak.',
  'capture.dictation.consentRevoke': 'Stop using the microphone',
  'capture.dictation.consentTitle': 'Use the microphone for dictation?',
  'capture.dictation.settingAllow': 'Allow the microphone',
  'capture.dictation.settingDeny': 'Turn the microphone off',
  'capture.dictation.settingHeading': 'Dictation microphone',
  'capture.dictation.settingStateGranted': 'On. Dictation may open the microphone.',
  'capture.dictation.settingStateDeclined': 'Off. Dictation will not open the microphone.',
  'capture.dictation.settingStateUnasked': 'Not answered yet. Dictation asks before it starts.',
  'capture.dictation.deviceUnavailable': 'No microphone was found. Type instead.',
  'capture.dictation.leavesDevice':
    'Browser speech may send your voice to your browser\u2019s speech service.',
  'capture.dictation.listening': 'Listening\u2026',
  'capture.dictation.noService': 'Speech recognition stopped. Try again, or type instead.',
  'capture.dictation.nothingHeard': 'Nothing heard. Try again, or type instead.',
  'capture.dictation.permissionDenied':
    'Microphone access is off. Turn it on in your browser settings, or type instead.',
  'capture.dictation.start': 'Dictate',
  'capture.dictation.trimmed': 'Cut to {limitChars} characters. {removedChars} were not added.',
  'capture.dictation.unsupported': 'Dictation is not available in this browser. Type instead.',
  'capture.digest.sentence':
    '{total} items waiting in your inbox, the oldest {oldestDays} days old.',
  'capture.draft.restored': 'Your unsent draft is back.',
  'capture.enrich.pending': 'Still fetching the details for {rawValue}.',
  'capture.limit.wait': 'Too many captures right now. Try again in {seconds} seconds.',
  'capture.lock.textOnly': 'Only text capture works from the lock screen.',
  'capture.selection.trimmed':
    'The selection was cut to {limitChars} characters. The full text is still on the page.',
  'capture.undo.archived': 'Archived. Undo any time.',
  'capture.undo.deleted': 'Deleted. Undo within {seconds} seconds.',
  'capture.undo.mergeCopied': 'Copied into the page.',
  'capture.undo.merged': 'Copied into the page. Undo to split it back out.',
  'capture.voice.machineMade': 'Transcript made by machine. Check it before you rely on it.',
  'capture.speech.consentDownload':
    'Dictation on this device needs a one-time download: {model}, about {sizeMb} MB. Nothing is downloaded until you allow it.',
  'capture.speech.downloading': 'Downloading the model: {percent}%.',
  'capture.speech.engineBrowser': 'This browser\u2019s speech service',
  'capture.speech.engineNone': 'No speech engine in this browser',
  'capture.speech.engineNotReady': 'The on-device model did not load. Try again, or type instead.',
  'capture.speech.engineWhisper': 'On-device model (whisper-tiny.en)',
  'capture.speech.unsupportedLanguage':
    'whisper-tiny.en understands English only. Dictate in English, or type in Arabic.',
}

export const ar: Record<string, string> = {
  'capture.dictation.consentAllow': 'استخدام الميكروفون',
  'capture.dictation.consentBody':
    'الإملاء يستخدم خدمة التعرف على الكلام في هذا المتصفح. قد يُرسل صوتك إليها وقد يُحفظ عندها.',
  'capture.dictation.consentDeny': 'ليس الآن',
  'capture.dictation.consentRequired': 'الميكروفون مغلق للإملاء. افتحه لتتحدث.',
  'capture.dictation.consentRevoke': 'إيقاف استخدام الميكروفون',
  'capture.dictation.consentTitle': 'أستخدم الميكروفون للإملاء؟',
  'capture.dictation.settingAllow': 'السماح بالميكروفون',
  'capture.dictation.settingDeny': 'إيقاف الميكروفون',
  'capture.dictation.settingHeading': 'ميكروفون الإملاء',
  'capture.dictation.settingStateGranted': 'مفعّل. يمكن للإملاء أن يفتح الميكروفون.',
  'capture.dictation.settingStateDeclined': 'مغلق. لن يفتح الإملاء الميكروفون.',
  'capture.dictation.settingStateUnasked': 'لم يُجب بعد. يسأل الإملاء قبل أن يبدأ.',
  'capture.dictation.deviceUnavailable': 'لم يُعثر على ميكروفون. اكتب بدلًا منه.',
  'capture.dictation.leavesDevice':
    'قد يرسل التعرف الصوتي في المتصفح صوتك إلى خدمة التعرف الصوتي الخاصة بالمتصفح.',
  'capture.dictation.listening': 'يستمع…',
  'capture.dictation.noService': 'توقف التعرف على الكلام. أعد المحاولة، أو اكتب بدلًا منه.',
  'capture.dictation.nothingHeard': 'لم يُسمع شيء. أعد المحاولة، أو اكتب بدلًا منه.',
  'capture.dictation.permissionDenied':
    'إذن الميكروفون مغلق. افتحه من إعدادات المتصفح، أو اكتب بدلًا منه.',
  'capture.dictation.start': 'إملاء',
  'capture.dictation.trimmed': 'قُصّ إلى {limitChars} حرفًا. لم تُضف {removedChars} حرفًا.',
  'capture.dictation.unsupported': 'الإملاء غير متاح في هذا المتصفح. اكتب بدلًا منه.',
  'capture.digest.sentence': '{total} عنصرًا في صندوقك، أقدمها عمره {oldestDays} يومًا.',
  'capture.draft.restored': 'عادت مسودتك غير المرسلة.',
  'capture.enrich.pending': 'جارٍ إحضار تفاصيل {rawValue}.',
  'capture.limit.wait': 'عدد الالتقاطات كبير الآن. أعد المحاولة بعد {seconds} ثانية.',
  'capture.lock.textOnly': 'الالتقاط النصي وحده يعمل من شاشة القفل.',
  'capture.selection.trimmed': 'قُصّ التحديد إلى {limitChars} حرفًا. النص الكامل ما زال في الصفحة.',
  'capture.undo.archived': 'أُرشف. يمكنك التراجع في أي وقت.',
  'capture.undo.deleted': 'حُذف. يمكنك التراجع خلال {seconds} ثانية.',
  'capture.undo.mergeCopied': 'نُسخ إلى الصفحة.',
  'capture.undo.merged': 'نُسخ إلى الصفحة. تراجع لفصله من جديد.',
  'capture.voice.machineMade': 'النص منسوخ آليًا. راجعه قبل الاعتماد عليه.',
  'capture.speech.consentDownload':
    'يحتاج الإملاء على هذا الجهاز إلى تنزيل لمرة واحدة: {model}، بنحو {sizeMb} ميغابايت. لا يُنزَّل شيء قبل موافقتك.',
  'capture.speech.downloading': 'تنزيل النموذج: {percent}%.',
  'capture.speech.engineBrowser': 'خدمة التعرّف الصوتي في هذا المتصفح',
  'capture.speech.engineNone': 'لا يوجد محرّك تعرّف صوتي في هذا المتصفح',
  'capture.speech.engineNotReady':
    'تعذّر تحميل النموذج على هذا الجهاز. حاول مرة أخرى، أو اكتب بدلًا من الإملاء.',
  'capture.speech.engineWhisper': 'نموذج التعرّف المحلي (whisper-tiny.en)',
  'capture.speech.unsupportedLanguage':
    'لا يتعرّف whisper-tiny.en إلا على الإنجليزية. أملِ بالإنجليزية، أو اكتب بالعربية.',
}
