/**
 * Capture from the lock screen and from a widget (spec 17.02, QCP-007).
 *
 * The lock screen action opens a limited capture sheet that can save text only, with no browsing of
 * existing content (rule 1), and the widget opens the same box with a text field and a voice button
 * (rule 2). A save from the lock screen goes to the inbox and the device returns to the lock screen
 * (rule 3), no inbox content is visible while locked (rule 4), and a device without lock screen
 * support hides the action rather than showing an error (rule 5).
 *
 * Pure: the platform capability and the entry point go in, the mode comes out.
 */

export type CaptureEntry = 'lock-screen' | 'widget' | 'app' | 'shortcut'

export interface CaptureMode {
  entry: CaptureEntry
  /** QCP-007 rule 1: the lock screen sheet is text only. */
  allowedKinds: readonly ('text' | 'link' | 'image' | 'voice' | 'file')[]
  /** QCP-007 rule 4: nothing already captured is shown while the device is locked. */
  showsExistingContent: boolean
  /** QCP-007 rule 3: the device goes back to the lock screen after a save. */
  returnsToLock: boolean
  /** QCP-007 rule 5: an unsupported device hides the entry point. */
  visible: boolean
}

export function captureMode(entry: CaptureEntry, lockScreenSupported: boolean): CaptureMode {
  if (entry === 'lock-screen')
    return {
      entry,
      allowedKinds: ['text'],
      showsExistingContent: false,
      returnsToLock: true,
      visible: lockScreenSupported,
    }
  if (entry === 'widget')
    return {
      entry,
      allowedKinds: ['text', 'voice'],
      showsExistingContent: false,
      returnsToLock: false,
      visible: lockScreenSupported,
    }
  return {
    entry,
    allowedKinds: ['text', 'link', 'image', 'voice', 'file'],
    showsExistingContent: true,
    returnsToLock: false,
    visible: true,
  }
}

/** QCP-007 rule 1: a kind the sheet cannot take is refused, with the reason. */
export function lockScreenRefusal(kind: CaptureMode['allowedKinds'][number]): {
  allowed: boolean
  template: string | null
} {
  return kind === 'text'
    ? { allowed: true, template: null }
    : { allowed: false, template: 'capture.lock.textOnly' }
}

/** QCP-007 rule 4: the sheet never renders an inbox row while the device is locked. */
export function rendersInboxWhileLocked(): false {
  return false
}
