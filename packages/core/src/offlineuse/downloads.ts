/**
 * The screen that shows what is downloaded (OFS-004).
 *
 * Downloads are storage, and storage runs out, so one screen lists them with their sizes, sorts by
 * size first, removes many at once, offers a download again, and respects a wifi-only preference. Every
 * action is reachable from the keyboard in the order the list is shown.
 *
 * What it does not do: it does not download or delete. It decides the order, the totals and the actions.
 */

/** One downloaded item. */
export interface DownloadedItem {
  id: string
  title: string
  bytes: number
  /** When it was downloaded, for the "download again" case. */
  downloadedAt: number
}

/** The order the screen shows by default. */
export type DownloadSort = 'size' | 'recent' | 'title'

/** Sort the list, largest first by default (rule 1). */
export function sortDownloads(
  items: readonly DownloadedItem[],
  sort: DownloadSort = 'size',
): DownloadedItem[] {
  const copy = [...items]
  switch (sort) {
    case 'size':
      return copy.sort((a, b) => b.bytes - a.bytes || a.title.localeCompare(b.title))
    case 'recent':
      return copy.sort((a, b) => b.downloadedAt - a.downloadedAt)
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title))
  }
}

/** Total bytes on the device, and a human size for the header. */
export function downloadTotals(items: readonly DownloadedItem[]): {
  bytes: number
  labelKey: string
} {
  const bytes = items.reduce((sum, item) => sum + Math.max(0, item.bytes), 0)
  return { bytes, labelKey: 'a16.offline.downloads.total' }
}

/** Remove many at once, by id (rule 2). */
export function removeDownloads(
  items: readonly DownloadedItem[],
  ids: readonly string[],
): DownloadedItem[] {
  const drop = new Set(ids)
  return items.filter((item) => !drop.has(item.id))
}

/** The ids a "select all" would remove, which is every item currently listed. */
export function allIds(items: readonly DownloadedItem[]): string[] {
  return items.map((item) => item.id)
}

/** Whether a download may start now, given the wifi-only preference (rule 4). */
export function canDownloadNow(opts: { onWifi: boolean; wifiOnly: boolean }): {
  allowed: boolean
  reasonKey: string | null
} {
  if (opts.wifiOnly && !opts.onWifi)
    return { allowed: false, reasonKey: 'a16.offline.downloads.wifiOnly' }
  return { allowed: true, reasonKey: null }
}

/** The actions a row offers, in the order the keyboard reaches them (rule 5). */
export function rowActions(): Array<{ id: 'open' | 'download-again' | 'remove'; key: string }> {
  return [
    { id: 'open', key: 'a16.offline.downloads.open' },
    { id: 'download-again', key: 'a16.offline.downloads.again' },
    { id: 'remove', key: 'a16.offline.downloads.remove' },
  ]
}
