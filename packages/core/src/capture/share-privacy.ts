/**
 * Share notifications and the lock screen (spec 17.03, SHR-009).
 *
 * A share notification is the one place a private title would show on a locked phone, so it says how
 * many items are waiting and nothing about them. A failure names the reason only. Thumbnails never
 * appear on the lock screen, and tapping the notification opens the inbox with the item selected so
 * the person lands where the work is.
 */

/** The waiting notification: a count, never a title or a piece of text (rule 1). */
export function waitingNotification(count: number): {
  template: 'capture.share.waiting'
  count: number
  includesTitle: false
  includesText: false
} {
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
  return {
    template: 'capture.share.waiting',
    count: safe,
    includesTitle: false,
    includesText: false,
  }
}

/** A failed share notification names the reason only (rule 2). */
export function failedNotification(reason: string): {
  template: 'capture.share.failed'
  reason: string
  includesTitle: false
} {
  return { template: 'capture.share.failed', reason, includesTitle: false }
}

/** No thumbnail on the lock screen, whatever the payload carried (rule 3). */
export function lockScreenThumbnail(): null {
  return null
}

/** Tapping the notification opens the inbox with the item selected (rule 4). */
export function notificationTap(itemId: string): { opens: 'inbox'; selectedItemId: string } {
  return { opens: 'inbox', selectedItemId: itemId }
}

/** The lock screen privacy setting covers share notifications too (rule 5). */
export function privacySettingApplies(source: 'share' | 'capture' | 'review'): boolean {
  return source === 'share' || source === 'capture' || source === 'review'
}
