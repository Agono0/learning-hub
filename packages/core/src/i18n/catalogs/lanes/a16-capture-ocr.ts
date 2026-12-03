/**
 * Message keys owned by lane A16: OCR, the camera and voice notes (spec 17.05, OCR-001..005 and
 * VOX-001..004). Both locales live here and nowhere else; keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.ocr.uploadsImage':
    'Text recognition needs the image sent to a server. Photos stay on the device otherwise.',
  'capture.ocr.needsOptIn': 'Turn on text recognition for this device, or choose another language.',
  'capture.ocr.lineOrder': 'The page layout was unclear, so the text is in line order.',
  'capture.ocr.failed':
    'That image could not be read. It was kept, and you can try another language.',
  'capture.ocr.confidence': 'Recognition confidence: {level}.',
  'capture.camera.permissionLocal': 'The camera is used for scanning. Photos stay on your device.',
  'capture.camera.permissionUpload':
    'The camera is used for scanning, and text recognition may upload the image.',
  'capture.camera.retakeDark': 'That page is too dark. Try again with more light.',
  'capture.camera.retakeBlurred': 'That page is blurred. Hold still and try again.',
  'capture.handwriting.suggested':
    'This looks handwritten. The image is kept and a text suggestion is ready.',
  'capture.transcription.retentionUnverified':
    'This provider has not been checked yet. Read its retention statement before turning it on.',
  'capture.audio.retentionSummary':
    'Audio was removed from {count} items this month, {size} in total.',
}

export const ar: Record<string, string> = {
  'capture.ocr.uploadsImage':
    'يحتاج التعرف على النص إلى إرسال الصورة إلى خادم. تبقى الصور على جهازك في غير ذلك.',
  'capture.ocr.needsOptIn': 'شغّل التعرف على النص لهذا الجهاز، أو اختر لغة أخرى.',
  'capture.ocr.lineOrder': 'كان تخطيط الصفحة غير واضح، لذا النص بترتيب الأسطر.',
  'capture.ocr.failed': 'تعذّرت قراءة هذه الصورة. حُفظت، ويمكنك تجربة لغة أخرى.',
  'capture.ocr.confidence': 'ثقة التعرف: {level}.',
  'capture.camera.permissionLocal': 'تُستخدم الكاميرا للمسح. تبقى الصور على جهازك.',
  'capture.camera.permissionUpload': 'تُستخدم الكاميرا للمسح، وقد يرفع التعرف على النص الصورة.',
  'capture.camera.retakeDark': 'هذه الصفحة داكنة جدًا. أعد التصوير بإضاءة أفضل.',
  'capture.camera.retakeBlurred': 'هذه الصفحة غير واضحة. ثبّت يدك وأعد المحاولة.',
  'capture.handwriting.suggested': 'يبدو هذا مكتوبًا بخط اليد. حُفظت الصورة وهناك اقتراح نصي جاهز.',
  'capture.transcription.retentionUnverified':
    'لم يُراجع هذا المزوّد بعد. اقرأ بيان الاحتفاظ قبل تشغيله.',
  'capture.audio.retentionSummary': 'أُزيل الصوت من {count} عناصر هذا الشهر، {size} في المجموع.',
}
