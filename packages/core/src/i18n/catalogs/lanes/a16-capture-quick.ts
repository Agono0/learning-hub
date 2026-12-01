/**
 * Message keys owned by lane A16: quick capture (spec 17.02, QCP-001..012). Both locales live here
 * and nowhere else; keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.detect.fileTooLarge': 'That file is too large to capture. Try a smaller one.',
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
}

export const ar: Record<string, string> = {
  'capture.detect.fileTooLarge': 'هذا الملف أكبر من أن يُلتقط. جرّب ملفًا أصغر.',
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
}
