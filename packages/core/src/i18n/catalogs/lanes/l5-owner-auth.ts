/**
 * Message keys owned by L5 owner pairing (the /pair screen). Add this lane's keys here, in both
 * locales, and nowhere else. Needs one line in lanes/index.ts at integration (the lead edits it).
 */
export const en: Record<string, string> = {
  'l5auth.firstRun.title': 'Set up this device',
  'l5auth.firstRun.body':
    'Your data stays on this device. This step makes you its owner so nobody else can open it.',
  'l5auth.firstRun.keep': 'Keep my existing data',
  'l5auth.firstRun.keepHelp':
    'Everything you already have here stays yours and stays readable. Untick it to start with an empty owner.',
  'l5auth.firstRun.start': 'Continue',
  'l5auth.firstRun.starting': 'Setting up',
  'l5auth.firstRun.error': 'Could not finish set-up. Try again.',
  'l5auth.firstRun.error.owner': 'This device already has an owner. Reopen the app.',
  'l5auth.title': 'Pair this browser',
  'l5auth.subtitle': 'Paste the one-time code from your terminal or from a device you already use.',
  'l5auth.reassure':
    'Your data is safe. Nothing was deleted or changed. You only need to prove this browser is yours, once.',
  'l5auth.field.label': 'Pairing code',
  'l5auth.field.device': 'Name for this browser',
  'l5auth.field.devicePlaceholder': 'For example, Laptop',
  'l5auth.submit': 'Pair',
  'l5auth.submitting': 'Pairing',
  'l5auth.help.first':
    'No code yet? On the machine that runs the app, run "learning-hub auth init --adopt-actor local" to keep your existing data, or "learning-hub auth init" to start empty. Then paste the code here.',
  'l5auth.help.codeLength': 'A pairing code is at least {min} characters long.',
  'l5auth.help.more':
    'Already paired elsewhere? Run "learning-hub auth pair-device" or ask for a code in Settings.',
  'l5auth.error.bad': 'That pairing code did not work.',
  'l5auth.error.locked': 'Too many attempts. Try again later.',
  'l5auth.error.lockedWithWait':
    'Too many attempts. Try again in {seconds, plural, one {# second} other {# seconds}}.',
  'l5auth.error.owner': 'This install already has an owner. Use a device pairing code.',
  'l5auth.error.network': 'Could not reach the app. Try again.',
  'l5auth.done': 'Paired. Opening the app.',
  'l5auth.device.title': 'Add a device',
  'l5auth.device.body':
    'Get a one-time code that signs in one more browser as you. It works once and expires in ten minutes.',
  'l5auth.device.button': 'Get a code',
  'l5auth.device.expires': 'Valid until',
  'l5auth.device.expiresIn': 'Expires in',
  'l5auth.device.expired': 'Expired',
  'l5auth.device.error': 'Could not create a code. Try again.',
}
