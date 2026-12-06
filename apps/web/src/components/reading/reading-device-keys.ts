/**
 * The ten device keys the reading surface keeps (slice S15, READ-5).
 *
 * Everything the reading surface remembers between visits lives in one of these, and until this list
 * existed nothing named them together: no export, no reset, and no inventory. The reset control reads
 * this list rather than repeating the strings, and `scripts/settings-device-key-baseline.json` carries
 * the same ten with a reason each.
 */
export const READING_DEVICE_KEYS = [
  'reading.lists.v1',
  'reading.lists.pinned',
  'reading.lists.skipped',
  'reading.multidoc.window.v1',
  'reading.multidoc.tabs.v1',
  'reading.multidoc.pairs.v1',
  'reading.multidoc.percent',
  'reading.multidoc.device',
  'reading.studio.device',
  'reading.pen',
] as const

export type ReadingDeviceKey = (typeof READING_DEVICE_KEYS)[number]
