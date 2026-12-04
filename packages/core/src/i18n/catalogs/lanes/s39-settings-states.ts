/**
 * Message keys owned by slice S39 for the settings screens that printed English in Arabic mode:
 * the security policy panel (strings that came from core as plain English) and the performance
 * card on the developer page. Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  's39.sec.state.grace': 'grace',
  's39.sec.state.enforcing': 'enforcing',
  's39.sec.graceLine':
    '{count, plural, one {# member still needs} other {# members still need}} a second factor. The grace period ends on {date}.',
  's39.sec.enforcingLine':
    '{count, plural, one {# member still has} other {# members still have}} no second factor and cannot reach this workspace.',
  's39.sec.lostFactor':
    'Recover your account through account recovery. Break-glass access is for a workspace locked out of itself, not for a lost phone.',
  's39.sec.limit.phish': 'A password policy cannot stop a phished password; two-factor can.',
  's39.sec.limit.composition':
    'Composition rules are not offered because they push people toward predictable patterns.',
  's39.dev.capCount': '{count, plural, one {# ability} other {# abilities}}',
  's39.field.required': 'required',
  's39.dev.perf.title': 'Performance',
  's39.dev.perf.body':
    'What this page downloaded, its budget, and what loads before you ask for it.',
  's39.dfp.title': 'This device',
  's39.dfp.copy': 'Copy summary',
  's39.dfp.intro':
    'What the platform layer decided about this device, and the rule behind each decision. Read on the device; nothing here is stored or sent.',
  's39.dfp.reading': 'Reading the device…',
  's39.dfp.textScale': 'Text scale',
  's39.dfp.narrow': 'Narrow window: secondary panels collapse before content.',
  's39.dfp.copied': 'Summary copied.',
  's39.dfp.clipboard': 'The clipboard is unavailable here; select the lines above instead.',
  's39.dfp.label.class': 'Device class',
  's39.dfp.label.large-files': 'Large files',
  's39.dfp.label.shed': 'Under memory pressure',
  's39.dfp.label.collapse': 'When the window narrows',
  's39.dfp.label.targets': 'Touch targets',
  's39.dfp.label.text-scale': 'Text scale',
  's39.dfp.label.fonts': 'Fonts',
  's39.dfp.label.preview': 'Image preview',
  's39.dfp.label.passkeys': 'Passkeys',
  's39.dfp.label.prompts': 'Permissions asked in context',
  's39.dfp.label.cache': 'Cache ceiling',
  's39.dfp.label.prefetch': 'Prefetching',
  's39.dfp.label.cores': 'Processor cores',
  's39.net.sep': ', ',
  's39.net.field.prompt text': 'prompt text',
  's39.net.field.model name': 'model name',
  's39.net.field.api key': 'API key',
  's39.net.field.repository name': 'repository name',
  's39.net.field.file path': 'file path',
  's39.net.field.video id': 'video ID',
  's39.pw.reason.min-length': 'Length is the only rule that reliably slows guessing down.',
  's39.pw.reason.breach-check':
    'A password already in a breach list is a password someone else already has.',
  's39.pw.reason.reuse-horizon': 'Reusing a recent password makes an old leak work again.',
  's39.pw.fail.min-length': 'Use at least {n} characters.',
  's39.pw.fail.breach-check': 'That password appears in a known breach. Choose another.',
  's39.pw.fail.reuse-horizon': 'Choose a password you have not used in your last {n}.',
}
