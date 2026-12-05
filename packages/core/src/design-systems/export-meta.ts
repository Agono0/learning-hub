/**
 * What an export carries and what it must never carry (MKT-306).
 *
 * AS BUILT: the canonical, byte stable serialization stays in design-systems/schema.ts
 * (serializeDesignSystem) and the three carriers in design-systems/share.ts. This module adds the
 * metadata block and the rule that no device state or identifier leaves the device.
 *
 * MKT-306.6 asks for a warning when a design carries an asset reference. The document has no asset
 * field at all: fonts are registry keys and images are not part of a design, so there is nothing to
 * warn about and no such rule is built here.
 */

import { serializeDesignSystem, type DesignSystem } from './schema'

export const EXPORT_META_FIELDS = ['name', 'author', 'license', 'version', 'appVersion'] as const
export type ExportMetaField = (typeof EXPORT_META_FIELDS)[number]

export interface ExportMetadata {
  name: string
  author: string
  license: string
  version: number
  appVersion: string
}

/** Rule 3: name, author label, licence, version and the app version that produced the file. */
export function exportMetadata(
  doc: DesignSystem,
  appVersion: string,
  itemVersion: number,
): ExportMetadata {
  return {
    name: doc.name,
    author: doc.author,
    license: doc.license,
    version: itemVersion,
    appVersion,
  }
}

/** Rule 5: none of these may appear in an exported document. */
export const DEVICE_STATE_KEYS = [
  'active',
  'isActive',
  'installDate',
  'installedAt',
  'deviceId',
  'deviceKey',
  'lastOpenedAt',
] as const

export interface StripResult {
  doc: DesignSystem
  removed: string[]
}

/** Drops any device state a caller smuggled into the document before it is written out. */
export function stripDeviceState(doc: DesignSystem): StripResult {
  const clone = { ...(doc as unknown as Record<string, unknown>) }
  const removed: string[] = []
  for (const key of DEVICE_STATE_KEYS) {
    if (key in clone) {
      delete clone[key]
      removed.push(key)
    }
  }
  return { doc: clone as unknown as DesignSystem, removed }
}

export interface RoundTrip {
  ok: boolean
  first: string
  second: string
}

/** Rule 1 and rule 4: two exports of one design are byte identical. */
export function roundTrip(doc: DesignSystem): RoundTrip {
  const first = serializeDesignSystem(doc)
  const second = serializeDesignSystem(stripDeviceState(doc).doc)
  return { ok: first === second, first, second }
}
