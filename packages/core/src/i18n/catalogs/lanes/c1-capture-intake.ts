/**
 * Message keys owned by unit C1 (capture): the quick capture box on `/inbox` and the intake hub on
 * `/ingest`. Both locales live here and nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts), and the count test adds this file's keys to the legacy total.
 */
export const en: Record<string, string> = {
  'capture.detect.fileTooLarge':
    'That file is {limitMb} MB or larger, so it was not attached. Nothing was uploaded.',
  'capture.quick.heading': 'Quick capture',
  'capture.quick.hint':
    'Type, paste a link, or attach a file. It lands in the inbox above, ready to triage.',
  'capture.quick.placeholder': 'What do you want to keep?',
  'capture.quick.detected': 'Detected: {kind}',
  'capture.quick.kindLabel': 'Save as',
  'capture.quick.kind.text': 'Text',
  'capture.quick.kind.link': 'Link',
  'capture.quick.kind.image': 'Image',
  'capture.quick.kind.voice': 'Voice note',
  'capture.quick.kind.file': 'File',
  'capture.quick.directionLabel': 'Direction',
  'capture.quick.directionAuto': 'Follow the text',
  'capture.quick.directionLtr': 'Left to right',
  'capture.quick.directionRtl': 'Right to left',
  'capture.quick.mixed':
    'This paste mixes directions. Each part keeps its own, and the text is saved exactly as written.',
  'capture.quick.save': 'Capture',
  'capture.quick.saving': 'Saving\u2026',
  'capture.quick.saved': 'Captured. It is in the inbox.',
  'capture.quick.failed': 'That did not save. Your text is still here.',
  'capture.quick.attach': 'Attach a file',
  'capture.quick.attached': '{name} is attached.',
  'capture.quick.warn':
    '{percent}% of the day\u2019s capture allowance is used. Captures still save.',
  'capture.quick.textOnly': 'Storage is low, so only text saves until space frees up.',
  'capture.quick.lockHeading': 'Capture from the lock screen',
  'capture.quick.lockHint':
    'Text only, and nothing already captured is shown while the device is locked.',
  'capture.quick.draftRestore': 'Restore',
  'capture.quick.draftDiscard': 'Discard',
  'capture.quick.draftReplace': 'A saved draft already exists. Replace it with this text?',
  'capture.quick.draftReplaceYes': 'Replace it',
  'capture.quick.draftReplaceNo': 'Keep the old one',
  'capture.quick.enrichFailed': 'The page details could not be fetched. The link itself is kept.',
  'capture.quick.enrichRetry': 'Try again',
}

export const ar: Record<string, string> = {
  'capture.detect.fileTooLarge': 'هذا الملف {limitMb} ميجابايت أو أكبر، لذلك لم يُرفق. لم يُرسل شيء.',
  'capture.quick.heading': 'التقاط سريع',
  'capture.quick.hint': 'اكتب أو الصق رابطًا أو أرفق ملفًا. يصل إلى صندوق الوارد أعلاه جاهزًا للفرز.',
  'capture.quick.placeholder': 'ما الذي تريد الاحتفاظ به؟',
  'capture.quick.detected': 'النوع المكتشف: {kind}',
  'capture.quick.kindLabel': 'احفظ كـ',
  'capture.quick.kind.text': 'نص',
  'capture.quick.kind.link': 'رابط',
  'capture.quick.kind.image': 'صورة',
  'capture.quick.kind.voice': 'مذكرة صوتية',
  'capture.quick.kind.file': 'ملف',
  'capture.quick.directionLabel': 'الاتجاه',
  'capture.quick.directionAuto': 'حسب النص',
  'capture.quick.directionLtr': 'من اليسار إلى اليمين',
  'capture.quick.directionRtl': 'من اليمين إلى اليسار',
  'capture.quick.mixed':
    'هذا اللصق يخلط الاتجاهين. كل جزء يحتفظ باتجاهه، ويُحفظ النص كما كُتب تمامًا.',
  'capture.quick.save': 'التقاط',
  'capture.quick.saving': 'جارٍ الحفظ…',
  'capture.quick.saved': 'تم الالتقاط. إنه في صندوق الوارد.',
  'capture.quick.failed': 'لم يُحفظ. نصك ما زال هنا.',
  'capture.quick.attach': 'إرفاق ملف',
  'capture.quick.attached': 'أُرفق {name}.',
  'capture.quick.warn': 'استُهلك {percent}% من مسموح الالتقاط اليومي. الالتقاط ما زال يعمل.',
  'capture.quick.textOnly': 'المساحة منخفضة، لذلك يُحفظ النص وحده حتى تتوفر مساحة.',
  'capture.quick.lockHeading': 'الالتقاط من شاشة القفل',
  'capture.quick.lockHint': 'نص فقط، ولا يظهر شيء سبق التقاطه ما دام الجهاز مقفلًا.',
  'capture.quick.draftRestore': 'استعادة',
  'capture.quick.draftDiscard': 'تجاهل',
  'capture.quick.draftReplace': 'توجد مسودة محفوظة. أستبدلها بهذا النص؟',
  'capture.quick.draftReplaceYes': 'استبدلها',
  'capture.quick.draftReplaceNo': 'أبقِ القديمة',
  'capture.quick.enrichFailed': 'تعذّر إحضار تفاصيل الصفحة. الرابط نفسه محفوظ.',
  'capture.quick.enrichRetry': 'أعد المحاولة',
}
