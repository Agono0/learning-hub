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
  'capture.camera.permissionLocal': 'The camera is used for scanning. Photos stay on your device.',
  'capture.camera.permissionUpload':
    'The camera is used for scanning, and text recognition may upload the image.',
  'capture.transcription.retentionUnverified':
    'This provider has not been checked yet. Read its retention statement before turning it on.',
  'capture.audio.retentionSummary':
    'Audio was removed from {count} items this month, {size} in total.',
}
