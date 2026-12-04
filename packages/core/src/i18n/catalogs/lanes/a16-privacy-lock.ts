/**
 * Message keys owned by spec 16.28 LKS-001 (app lock) and 16.59 TMP-004 (its delay). Add this lane's
 * keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.lock.title': 'App lock',
  'privacy.lock.intro':
    "Ask for this device's own unlock prompt when the app has been in the background for a while.",
  'privacy.lock.deviceOnly':
    'This choice belongs to this device and is not synced to your other devices.',
  'privacy.lock.delayLabel': 'Lock the app',
  'privacy.lock.promptNote':
    "Unlock uses your device's own prompt, with the device passcode if that fails. The app never stores a PIN of its own.",
  'privacy.lock.hiddenNote': 'While locked, the app hides its content in the app switcher.',
  'privacy.lock.keepsRunning':
    'Audio, reminders and a study timer keep running while the app is locked, and a draft is never lost to the lock.',
  'privacy.lock.notEnforced':
    "This version cannot show the lock screen yet: it needs the device's own unlock prompt, which only the native app can ask for. Your choice is saved on this device and applies as soon as that prompt is available.",
  'privacy.lock.saveFailed':
    'This device could not store the choice, so it lasts for this visit only.',
  'settings.privacy.lockDelay.label': 'App lock delay',
  'settings.privacy.lockDelay.description':
    'How long the app can stay in the background before it asks you to unlock. Applies to this device only.',
  'privacy.lock.neverNote': 'The app stays unlocked until you close it.',
  'privacy.lock.delay.off': 'Off',
  'privacy.lock.delay.immediately': 'Immediately',
  'privacy.lock.delay.1m': 'After 1 minute',
  'privacy.lock.delay.5m': 'After {minutes} minutes',
  'privacy.lock.delay.15m': 'After {minutes} minutes',
  'privacy.lock.delay.never': 'Never',
}
