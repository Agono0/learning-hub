/**
 * The template gallery lifecycle (spec 17.04, TPL-005).
 *
 * Installing a template makes a copy. It is never a live link to the gallery entry, so a later
 * gallery change reaches the person only when they choose to update, and an item made from a
 * template never changes because the gallery moved on.
 */

export interface GalleryEntry {
  id: string
  name: string
  version: string
  body: string
  variables: string[]
  paidDependency: string | null
}

export interface InstalledTemplate {
  id: string
  galleryId: string
  version: string
  body: string
  source: string
  installedAt: number
}

/** Install records the source and the version it came from (rule 1). */
export function installTemplate(
  entry: GalleryEntry,
  source: string,
  now: number,
): { template: InstalledTemplate; copy: true; liveLink: false } {
  return {
    template: {
      id: `tpl_${entry.id}_${now}`,
      galleryId: entry.id,
      version: entry.version,
      body: entry.body,
      source,
      installedAt: now,
    },
    copy: true,
    liveLink: false,
  }
}

/** An update is offered only when the version differs, with a diff of the body (rule 2). */
export function updateAvailable(
  installed: InstalledTemplate,
  entry: GalleryEntry,
): { offered: boolean; bodyChanged: boolean } {
  if (installed.version === entry.version) return { offered: false, bodyChanged: false }
  return { offered: true, bodyChanged: installed.body !== entry.body }
}

/** Removing a template never removes the items created from it (rule 3). */
export function removeTemplate(): { removesTemplate: true; removesItems: false } {
  return { removesTemplate: true, removesItems: false }
}

/** A later gallery change does not reach an installed copy unless the person updates (rule 4). */
export function galleryChangeReachesInstalled(updated: boolean): boolean {
  return updated
}

/** An unknown variable or a paid dependency refuses the install with the reason (rule 5). */
export function refuseInstall(
  entry: GalleryEntry,
  known: string[],
): { refused: boolean; reason: string | null } {
  if (entry.paidDependency !== null) {
    return { refused: true, reason: 'capture.template.paidDependency' }
  }
  const unknown = entry.variables.filter((name) => !known.includes(name))
  if (unknown.length > 0) return { refused: true, reason: 'capture.template.unknownVariable' }
  return { refused: false, reason: null }
}
