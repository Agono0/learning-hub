/**
 * Message keys owned by lane A16: the share extension (spec 17.03, SHR-001..SHR-010). Both locales
 * live here and nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.share.summary': 'Saving a {kind} from {source}.',
  'capture.share.empty': 'There was nothing to save. Nothing was kept.',
  'capture.share.destination.readOnly': 'You cannot add to this deck. Choose another destination.',
  'capture.share.slowOpen': 'The share sheet took longer than usual to open.',
  'capture.share.waiting': '{count} items waiting to save.',
  'capture.share.failed': 'That share did not save: {reason}.',
  'capture.share.retry.alreadySaved': 'This item already saved. There is nothing to retry.',
  'capture.share.refuse.tooManyFiles': 'Share up to {limit} files at a time.',
  'capture.share.refuse.unsupported': 'This app shared something Learning Hub cannot save.',
  'capture.share.handoff.dropped': '{count} shares could not be kept. Save them again.',
  'capture.share.kind.link': 'Link',
  'capture.share.kind.image': 'Image',
  'capture.share.kind.file': 'File',
  'capture.share.kind.text': 'Text',
}
