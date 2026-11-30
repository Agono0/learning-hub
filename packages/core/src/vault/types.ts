/**
 * Shared vocabulary for the plain-Markdown vault (Obsidian-grade notes, PR D).
 *
 * A "vault" is a folder of `.md` files plus an `attachments/` folder plus any
 * number of `.canvas` files, which is exactly what Obsidian opens. Learning Hub
 * can write one (export) and read one back (import), and the two directions are
 * designed as a round trip: exporting a workspace and importing the archive into
 * an empty workspace gives back the same page tree, the same titles, the same
 * `[[links]]`, the same attachments and the same canvases.
 *
 * Everything in this folder is pure logic. It has no `node:*` import, no database
 * and no DOM, so the same code runs in the server routes, in the browser and in
 * the unit tests.
 */

/** Folder that holds binary attachments inside the archive. */
export const VAULT_ATTACHMENT_DIR = 'attachments'

/** Folder that holds `.canvas` files inside the archive. */
export const VAULT_CANVAS_DIR = 'canvases'

/** The scheme an image block uses to point at a stored attachment (`lh-file:<id>`). */
export const FILE_SRC_SCHEME = 'lh-file:'

/** Machine-readable manifest at the archive root. Obsidian ignores unknown root files. */
export const VAULT_MANIFEST_PATH = 'lh-vault.json'

/** Frontmatter keys Learning Hub writes. They are reserved: import reads them, never keeps them as properties. */
export const VAULT_FRONTMATTER_KEYS = [
  'lh-id',
  'title',
  'icon',
  'aliases',
  'created',
  'updated',
  'lh-kind',
  'lh-locked',
  // Flat layout only: the id of the parent page, since folders do not carry the tree there.
  'lh-parent',
] as const

/** A page as the exporter needs it. The db layer builds these from stored pages. */
export interface VaultExportPage {
  id: string
  parentId: string | null
  title: string
  icon: string | null
  kind: string
  locked: boolean
  createdAt: number
  updatedAt: number
  /** Fractional position among siblings; used to keep sibling order stable. */
  position: string
  /** Page body already serialized as Markdown, with page mentions resolved to titles. */
  markdown: string
  /** Free-form page properties (written as frontmatter when they are plain values). */
  properties: Record<string, unknown>
  /** Alternative names that `[[links]]` may use to reach this page. */
  aliases: string[]
}

/** A stored attachment, with its bytes. */
export interface VaultFile {
  id: string
  name: string
  mime: string
  bytes: Uint8Array
}

/** One canvas in the app's own model; see `canvas-model.ts`. */
export interface VaultExportCanvas {
  id: string
  title: string
  doc: import('./canvas-model').CanvasDoc
}

/** Counts shown in the export report and written to the manifest. */
export interface VaultCounts {
  pages: number
  files: number
  canvases: number
}

export interface VaultManifest {
  format: 'learning-hub-vault'
  version: 1
  exportedAt: string
  workspaceName: string
  counts: VaultCounts
  /** page id -> archive path, so a round trip can match pages even when titles change. */
  pages: Record<string, string>
  files: Record<string, string>
  canvases: Record<string, string>
}

/** A problem found while reading or writing a vault. `path` is the place in the archive. */
export interface VaultIssue {
  severity: 'info' | 'warning' | 'error'
  path: string
  message: string
}
