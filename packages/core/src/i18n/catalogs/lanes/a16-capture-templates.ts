/**
 * Message keys owned by lane A16: capture templates and the capture address (spec 17.04,
 * TPL-001..008 and EML-001..005). Both locales live here and nowhere else; keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.template.missing': 'This item is missing {fields}.',
  'capture.template.orphanDefault': 'That default points at an option that no longer exists.',
  'capture.template.blockFailed': 'This block could not be built.',
  'capture.template.blockStale': 'Showing the last result. It may be out of date.',
  'capture.template.blockSnapshot': 'Saved as it read on this date.',
  'capture.template.paidDependency': 'This template needs a paid plan.',
  'capture.template.unknownVariable': 'This template uses a variable Learning Hub does not know.',
  'capture.template.previewCut': 'Showing the first {count} characters.',
  'capture.template.schemaBroken': 'This template refers to a property that no longer exists.',
  'capture.mail.rotated': 'The old address keeps working for {hours} hours.',
  'capture.mail.attachmentsDropped': 'Some attachments were too large to keep.',
  'capture.mail.notPreviewable': 'This file is kept but cannot be previewed.',
  'capture.mail.emptyBody': 'The message had no body.',
  'capture.mail.forwardFlattened': 'The forward chain was shortened to five levels.',
  'capture.mail.usage':
    '{used} of {limit} messages arrived today. Storage used: {mb} of {mbLimit} MB.',
  'capture.mail.allowListLimit': 'A sender you allowed hit the daily limit.',
  'capture.mail.held': '{count} messages are held.',
  'capture.mail.ruleNeedsPerson': 'Only you can make a rule that reads mail.',
  'capture.mail.ruleWarning': 'This rule runs on mail you receive. Check it before saving.',
}
