/**
 * Message keys owned by lane 18: the text layer of a scanned document (spec 18.15 TLR-002 to TLR-008).
 * Both locales live here and nowhere else. The recognized mark is one sentence (TLR-006 rule 6), so
 * copy, export and citation all read `read.ocr.note.recognized` and none of them writes its own.
 */
export const en: Record<string, string> = {
  'read.ocr.kind.native': 'Text in the file',
  'read.ocr.kind.recognized': 'Recognized text',
  'read.ocr.confidence.high': 'High confidence',
  'read.ocr.confidence.medium': 'Medium confidence',
  'read.ocr.confidence.low': 'Low confidence',
  'read.ocr.note.recognized':
    'This text was recognized from a scanned page, so it may differ from the printed page.',
  'read.ocr.export.text': 'Export with searchable text',
  'read.ocr.export.image': 'Export the page images only',
}
