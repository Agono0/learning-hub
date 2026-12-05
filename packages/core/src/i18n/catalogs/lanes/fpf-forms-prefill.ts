/**
 * Message keys owned by FPF, prefilling a form from a link (spec 14.15). Only
 * this lane edits this file. Keys are unique across the whole catalog
 * (tests/i18n-lanes.test.ts), and both locales carry the same keys.
 */
export const en: Record<string, string> = {
  'fpf.toggle.label': 'Let a link fill this field',
  'fpf.toggle.hint':
    'Off by default. A link fills this field only when it names the field by its key.',
  'fpf.toggle.readOnly': 'A read-only field takes no input, so a link cannot fill it.',
  'fpf.badge.link': 'Link can fill',
  'fpf.builder.title': 'Link that fills answers',
  'fpf.builder.subtitle':
    'Build a link that opens the form with these answers already filled in. The person can still change every one of them.',
  'fpf.builder.loading': 'Loading the fields a link can fill.',
  'fpf.builder.empty':
    'No field lets a link fill it yet. Turn on "Let a link fill this field" for a field above.',
  'fpf.builder.unpublished':
    'Publish the form to get its link. Until then there is no link to build.',
  'fpf.builder.error': 'The link could not be built. Reload the page and try again.',
  'fpf.builder.value': 'Value for {label}',
  'fpf.builder.yes': 'Yes',
  'fpf.builder.no': 'No',
  'fpf.builder.choose': 'Leave empty',
  'fpf.builder.output': 'Link to share',
  'fpf.builder.copy': 'Copy link',
  'fpf.builder.copied': 'Link copied',
  'fpf.builder.copyFailed': 'The link could not be copied. Select it and copy it by hand.',
  'fpf.builder.visible':
    'Anyone who has this link can see every value in it. Do not put anything secret in a link.',
  'fpf.builder.personal.email':
    'This value looks like an email address. It is personal data, and anyone with the link can see it.',
  'fpf.builder.personal.phone':
    'This value looks like a phone number. It is personal data, and anyone with the link can see it.',
  'fpf.builder.hidden':
    'A field that a rule hides in the form is never filled from a link, even when its key is in the link.',
  'fpf.response.prefilled': 'Filled from the link',
  'fpf.response.changed': 'Changed after the link filled it',
}
