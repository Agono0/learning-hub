/**
 * Template packs for the designer: install, update and removal (DSG-400).
 *
 * A pack is versioned and declares `v`, `id`, `name`, `items[]` and `requires[]`. Installing always
 * creates new ids and records where each item came from, so a pack can never overwrite what the user
 * already has. An update lists what changed and applies only on confirmation, skipping items the user
 * edited since install. Built-in packs are read-only, and removing a pack removes only the items it
 * created and still owns.
 *
 * AS-BUILT: `../templates/pack.ts` owns the older page pack format (PGS-125), a zip with a manifest
 * and its own 50 MiB archive limit. This module is the designer pack contract and its own caps; it
 * does not change that importer.
 */

export const DESIGNER_PACK_VERSION = 1
export const DESIGNER_PACK_VERSIONS = [1] as const
/** Compressed size ceiling for a designer pack (rule 6). */
export const MAX_PACK_BYTES = 2 * 1024 * 1024
/** Sample data ceiling per database (rule 6). */
export const MAX_SAMPLE_ROWS = 200

export type PackItemKind = 'page-template' | 'layout'

export interface PackItem {
  /** Id inside the pack; not a local id. */
  id: string
  kind: PackItemKind
  name: string
  /** Item direction, so an RTL pack installs RTL items (Arabic and RTL note). */
  direction?: 'ltr' | 'rtl'
}

export interface DesignerPack {
  v: number
  id: string
  name: string
  items: PackItem[]
  /** Design system and other references the pack needs. */
  requires: string[]
  /** True for packs that ship with the app; they can be duplicated but not edited in place (rule 5). */
  builtIn?: boolean
  /** Compressed size in bytes, when the caller knows it. */
  bytes?: number
}

export type PackProblem =
  | 'missing-version'
  | 'unsupported-version'
  | 'missing-id'
  | 'missing-name'
  | 'no-items'
  | 'too-large'
  | 'duplicate-item-id'
  | 'sample-data-too-large'

export interface PackValidation {
  ok: boolean
  problems: PackProblem[]
}

/** Validate the whole pack before anything is written (acceptance 3). */
export function validatePack(pack: DesignerPack, sampleRows = 0): PackValidation {
  const problems: PackProblem[] = []
  if (typeof pack.v !== 'number') problems.push('missing-version')
  else if (!(DESIGNER_PACK_VERSIONS as readonly number[]).includes(pack.v))
    problems.push('unsupported-version')
  if (!pack.id) problems.push('missing-id')
  if (!pack.name) problems.push('missing-name')
  if (pack.items.length === 0) problems.push('no-items')
  if (typeof pack.bytes === 'number' && pack.bytes > MAX_PACK_BYTES) problems.push('too-large')
  if (sampleRows > MAX_SAMPLE_ROWS) problems.push('sample-data-too-large')
  const seen = new Set<string>()
  for (const item of pack.items) {
    if (seen.has(item.id)) problems.push('duplicate-item-id')
    seen.add(item.id)
  }
  return { ok: problems.length === 0, problems }
}

export interface InstalledItem {
  /** Local id created at install. */
  localId: string
  /** Pack item id it came from. */
  itemId: string
  packId: string
  packVersion: number
  /** True when the user edited it after install, which makes an update skip it (rule 3). */
  editedSinceInstall: boolean
}

export interface InstallPlan {
  items: Array<InstalledItem & { kind: PackItemKind; direction: 'ltr' | 'rtl' }>
  /** References the user lacks; those items install with the default theme and are listed (rule 4). */
  missingRequires: string[]
}

/** Installing creates new local ids and never reuses an existing one (rule 2, acceptance 1). */
export function installPlan(
  pack: DesignerPack,
  options: {
    existingIds: readonly string[]
    availableRequires: readonly string[]
    nextId: (item: PackItem, index: number) => string
  },
): InstallPlan {
  const taken = new Set(options.existingIds)
  const items = pack.items.map((item, index) => {
    let localId = options.nextId(item, index)
    while (taken.has(localId)) localId = `${localId}-1`
    taken.add(localId)
    return {
      localId,
      itemId: item.id,
      packId: pack.id,
      packVersion: pack.v,
      editedSinceInstall: false,
      kind: item.kind,
      direction: item.direction ?? 'ltr',
    }
  })
  return {
    items,
    missingRequires: pack.requires.filter((r) => !options.availableRequires.includes(r)),
  }
}

export interface UpdatePlan {
  /** Items whose pack version changed and which the user did not edit. */
  changed: Array<{ itemId: string; localId: string; from: number; to: number }>
  /** Items skipped because the user edited them (rule 3, acceptance 2). */
  skipped: Array<{ itemId: string; localId: string; reason: 'edited-since-install' }>
}

/** An update only lists what changed, and only touches items the user left alone. */
export function updatePlan(pack: DesignerPack, installed: readonly InstalledItem[]): UpdatePlan {
  const changed: UpdatePlan['changed'] = []
  const skipped: UpdatePlan['skipped'] = []
  for (const item of pack.items) {
    const existing = installed.find((i) => i.packId === pack.id && i.itemId === item.id)
    if (!existing || existing.packVersion >= pack.v) continue
    if (existing.editedSinceInstall) {
      skipped.push({ itemId: item.id, localId: existing.localId, reason: 'edited-since-install' })
      continue
    }
    changed.push({
      itemId: item.id,
      localId: existing.localId,
      from: existing.packVersion,
      to: pack.v,
    })
  }
  return { changed, skipped }
}

/** A built-in pack can be duplicated but not edited in place (rule 5). */
export function packReadOnly(pack: DesignerPack): boolean {
  return pack.builtIn === true
}

export interface RemovalPlan {
  /** Local ids to remove: created by this pack and still owned by it. */
  remove: string[]
  /** Local ids kept because the user changed them after install. */
  keep: string[]
}

/** Removing a pack removes only what it created and still owns (rule 7, acceptance 4). */
export function removalPlan(installed: readonly InstalledItem[], packId: string): RemovalPlan {
  const mine = installed.filter((i) => i.packId === packId)
  return {
    remove: mine.filter((i) => !i.editedSinceInstall).map((i) => i.localId),
    keep: mine.filter((i) => i.editedSinceInstall).map((i) => i.localId),
  }
}
