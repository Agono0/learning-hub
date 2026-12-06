/**
 * @file package-recall.ts
 * @description OI-OC4 (spec 23, original ideas): recall and expiry that state
 * what they cannot reach (AC-10).
 *
 * A package on a device is out of reach until it reconnects, and an exported
 * file is out of reach forever. This module makes recall honest: on reconnect
 * the client checks the recall list and disables affected items, the notice
 * distinguishes "removed from this device" from "cannot be removed from copies
 * already exported", and a disabled item keeps its review history under a
 * placeholder so scheduling is not destroyed. Recall is a compliance tool, not
 * a guarantee.
 *
 * Pure, no I/O.
 */

export interface PackageRecall {
  id: string
  packageId: string
  itemIds: string[]
  reason: string
  issuedAt: string
  /** Devices that reconnected and applied the recall. */
  acknowledgedDevices: string[]
  /** Devices known to hold the package that have not acknowledged. */
  unacknowledgedDevices: string[]
}

export function issuePackageRecall(
  recall: Omit<PackageRecall, 'acknowledgedDevices' | 'unacknowledgedDevices'> & {
    holdingDevices: string[]
  },
): PackageRecall {
  const { holdingDevices, ...rest } = recall
  return { ...rest, acknowledgedDevices: [], unacknowledgedDevices: [...holdingDevices] }
}

/** Records one device's acknowledgement, so the gap stays visible, not assumed. */
export function acknowledgePackageRecall(recall: PackageRecall, deviceId: string): PackageRecall {
  if (recall.acknowledgedDevices.includes(deviceId)) return recall
  return {
    ...recall,
    acknowledgedDevices: [...recall.acknowledgedDevices, deviceId],
    unacknowledgedDevices: recall.unacknowledgedDevices.filter((id) => id !== deviceId),
  }
}

/** What a recalled item looks like on the device: disabled, history preserved. */
export interface RecalledItemPlaceholder {
  itemId: string
  disabled: true
  /** Visually distinct from a normal card, so learners are not confused. */
  placeholder: true
  recallId: string
  reason: string
  /** The review history survives under the placeholder. */
  preservedReviewHistory: unknown
  /** The attribution record survives even though the content is disabled. */
  preservedAttribution: unknown
}

export interface DevicePackageItem {
  itemId: string
  reviewHistory?: unknown
  attribution?: unknown
}

export interface RecallApplication {
  /** Items the recall disabled on this device. */
  disabled: RecalledItemPlaceholder[]
  /** Item ids the recall names that this device does not hold. */
  notHeld: string[]
}

/**
 * Applies the recalls waiting for a reconnecting device. Affected items are
 * disabled and their review history is preserved under a placeholder (AC-10);
 * items the device never held are reported, not invented.
 */
export function applyRecallsOnReconnect(
  items: readonly DevicePackageItem[],
  recalls: readonly PackageRecall[],
): RecallApplication {
  const held = new Map(items.map((item) => [item.itemId, item]))
  const disabled: RecalledItemPlaceholder[] = []
  const notHeld: string[] = []
  for (const recall of recalls) {
    for (const itemId of recall.itemIds) {
      const item = held.get(itemId)
      if (!item) {
        notHeld.push(itemId)
        continue
      }
      disabled.push({
        itemId,
        disabled: true,
        placeholder: true,
        recallId: recall.id,
        reason: recall.reason,
        preservedReviewHistory: item.reviewHistory ?? null,
        preservedAttribution: item.attribution ?? null,
      })
    }
  }
  return { disabled, notHeld }
}

/**
 * The learner-facing notice. It says what happened on this device and, when a
 * copy was exported, that the exported file is out of reach - the notice must
 * not claim otherwise, because saying so would be false.
 */
export interface RecallNotice {
  itemId: string
  reason: string
  removedFromDevice: true
  /** True when an exported copy exists that the recall cannot reach. */
  exportedCopyOutOfReach: boolean
  /** What the notice tells the guardian or learner to do about that copy. */
  exportGuidance: string | null
}

export function recallNotice(
  placeholder: RecalledItemPlaceholder,
  exportedCopyExists: boolean,
): RecallNotice {
  return {
    itemId: placeholder.itemId,
    reason: placeholder.reason,
    removedFromDevice: true,
    exportedCopyOutOfReach: exportedCopyExists,
    exportGuidance: exportedCopyExists
      ? 'a copy was exported before this recall; the app cannot reach it - delete that file yourself'
      : null,
  }
}

/** An owner extension of an expiring package, recorded. */
export interface PackageExtension {
  packageId: string
  extendedTo: string
  extendedBy: string
  ts: string
}

export interface OfflinePackage {
  packageId: string
  expiresAt: string
  extensions: PackageExtension[]
}

/**
 * Extends a package's expiry. The extension is recorded with who granted it,
 * so a time-limited package does not quietly become a permanent one.
 */
export function extendOfflinePackage(
  pkg: OfflinePackage,
  extendedTo: string,
  extendedBy: string,
  ts: string,
): OfflinePackage {
  return {
    ...pkg,
    expiresAt: extendedTo,
    extensions: [...pkg.extensions, { packageId: pkg.packageId, extendedTo, extendedBy, ts }],
  }
}

/** True at `now` when the package's expiry has passed. */
export function packageExpired(pkg: OfflinePackage, now: Date): boolean {
  return new Date(pkg.expiresAt).getTime() <= now.getTime()
}
