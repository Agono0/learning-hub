/**
 * CAX-007: the mobile capture sheet with a screen reader. The share target names itself and its
 * count, the sheet has one heading and a reading order, and every control says what it will do
 * (spec 17.10).
 */
export function shareTargetAnnouncement(
  name: string,
  count: number,
): {
  template: string
  params: { name: string; count: number }
} {
  return { template: 'capture.a11y.sheet.shareTarget', params: { name, count } }
}

export function sheetStructure(): {
  headings: 1
  readingOrder: string[]
  grouped: true
} {
  return {
    headings: 1,
    readingOrder: ['destination', 'capture-mode', 'camera', 'voice-note', 'save', 'cancel'],
    grouped: true,
  }
}

/** Rule 3: the destination picker names the current folder and how many are inside it. */
export function destinationAnnouncement(
  folder: string,
  inside: number,
): {
  template: string
  params: { folder: string; inside: number }
} {
  return { template: 'capture.a11y.sheet.destination', params: { folder, inside } }
}

/** Rule 4: the camera button says what it does and why it asks for permission. */
export function cameraAnnouncement(): {
  template: string
  permissionTemplate: string
  plainReason: true
} {
  return {
    template: 'capture.a11y.sheet.camera',
    permissionTemplate: 'capture.a11y.sheet.cameraReason',
    plainReason: true,
  }
}

/** Rule 5: recording start and stop are announced with the duration. */
export function voiceNoteAnnouncement(
  event: 'started' | 'stopped',
  durationMs: number,
): { template: string; params: { seconds: number } } {
  return {
    template: `capture.a11y.sheet.voice.${event}`,
    params: { seconds: Math.round(durationMs / 1000) },
  }
}

/** Rule 6: saving announces the result and closes the sheet without moving focus behind it. */
export function saveAnnouncement(ok: boolean): {
  template: string
  closesSheet: true
  focusBehind: false
} {
  return {
    template: ok ? 'capture.a11y.result.saved' : 'capture.a11y.error.rejected',
    closesSheet: true,
    focusBehind: false,
  }
}

/** Rule 7: cancelling returns to the app the sheet came from. */
export function cancelReturns(): { to: 'source-app'; restoresFocus: true } {
  return { to: 'source-app', restoresFocus: true }
}

/** The share page controls that need a name, each as an action from the module's strings. */
export const SHEET_CONTROLS = [
  'saveScan',
  'copyScan',
  'openLink',
  'deleteItem',
  'retryAll',
  'clearOffline',
] as const
export type SheetControl = (typeof SHEET_CONTROLS)[number]

export function sheetControlLabel(control: SheetControl): { template: string } {
  return { template: `capture.a11y.sheet.control.${control}` }
}

/** Rule 1: the polite live region says how many items are arriving, and nothing about them. */
export function arrivingCountAnnouncement(count: number): {
  template: string
  params: { count: number }
  polite: true
} {
  return {
    template: count > 0 ? 'capture.a11y.sheet.arriving' : 'capture.a11y.sheet.arrivingNone',
    params: { count },
    polite: true,
  }
}
