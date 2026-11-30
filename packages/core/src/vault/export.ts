/**
 * Build the vault archive (a plain `.zip`) from pages, attachments and canvases.
 *
 * Archive shape:
 *
 *   Projects.md                 one `.md` per page, tree laid out as folders
 *   Projects/Alpha.md
 *   attachments/diagram.png     every attachment, by (made unique) name
 *   canvases/Map.canvas         JSON Canvas files
 *   .obsidian/app.json          tells Obsidian where attachments live
 *   lh-vault.json               manifest: ids, counts, paths (ignored by Obsidian)
 *
 * Every page file starts with YAML frontmatter that carries the page id, so
 * importing the archive back recognizes the pages it already has. Links are
 * `[[wikilinks]]` and attachments are `![[embeds]]`, so Obsidian opens the folder
 * as a working vault without any conversion.
 */
import { zipSync, strToU8, type Zippable } from 'fflate'
import { defaultRegistry } from '../blocks/index'
import type { Block } from '../blocks/tree'
import {
  FILE_SRC_SCHEME,
  VAULT_ATTACHMENT_DIR,
  VAULT_CANVAS_DIR,
  VAULT_FRONTMATTER_KEYS,
  VAULT_MANIFEST_PATH,
  type VaultExportCanvas,
  type VaultExportPage,
  type VaultFile,
  type VaultIssue,
  type VaultManifest,
} from './types'
import {
  NameAllocator,
  encodePathForLink,
  extensionOf,
  layoutPagePaths,
  safeSegment,
  splitPath,
  stemOf,
} from './paths'
import { buildFrontmatter, propertiesToFrontmatter, type FrontmatterValue } from './frontmatter-out'
import { wikilinksToMarkdownLinks, type LinkStyle } from './export-links'
import { blocksToVaultMarkdown, findAmbiguousTitles, type BodyContext } from './export-body'
import { rewriteLinks } from './wikilinks'
import { serializeJsonCanvas } from './jsoncanvas'
import { toJsonCanvas } from './canvas-model'
import { embedKindForName } from './mime'

export interface VaultExportInput {
  workspaceName: string
  pages: readonly VaultExportPage[]
  /** Page blocks by page id. When a page is missing here its `markdown` field is used as is. */
  blocks?: ReadonlyMap<string, readonly Block[]>
  files: readonly VaultFile[]
  canvases: readonly VaultExportCanvas[]
  /** `folders` (default) mirrors the page tree as folders; `flat` puts every page in the root. */
  layout?: 'folders' | 'flat'
  /** `wikilink` (default) writes `[[links]]`; `markdown` writes standard `[text](path.md)` links. */
  linkStyle?: LinkStyle
  /** Export time; only written to the manifest and used as the file time in the zip. */
  now: Date
}

export interface VaultExportResult {
  bytes: Uint8Array
  manifest: VaultManifest
  issues: VaultIssue[]
  /** File name suggestion, without the date. */
  fileName: string
}

const RESERVED = new Set<string>(VAULT_FRONTMATTER_KEYS)
const iso = (ms: number) => new Date(ms).toISOString()

/** Frontmatter block for one page. Key order is fixed so output is reproducible. */
export function pageFrontmatter(
  page: VaultExportPage,
  stem: string,
  issues: VaultIssue[],
  path: string,
  parentId: string | null = null,
): string {
  const entries: [string, FrontmatterValue | undefined][] = [
    ['lh-id', page.id],
    // The file name already carries the title unless sanitizing changed it.
    ['title', page.title !== stem ? page.title : undefined],
    ['icon', page.icon ?? undefined],
    ['aliases', page.aliases],
    ['created', iso(page.createdAt)],
    ['updated', iso(page.updatedAt)],
    ['lh-kind', page.kind === 'doc' ? undefined : page.kind],
    ['lh-locked', page.locked ? true : undefined],
    ['lh-parent', parentId ?? undefined],
  ]
  const { entries: props, dropped } = propertiesToFrontmatter(page.properties, RESERVED)
  if (dropped.length > 0)
    issues.push({
      severity: 'info',
      path,
      message: `Structured properties are not written to frontmatter: ${dropped.join(', ')}`,
    })
  return buildFrontmatter([...entries, ...props])
}

/** Zip level 0 for formats that are already compressed, 6 for the rest. */
function levelFor(name: string): 0 | 6 {
  const kind = embedKindForName(name)
  return kind === 'image' || kind === 'audio' || kind === 'video' || extensionOf(name) === 'zip'
    ? 0
    : 6
}

/** For a page given as ready Markdown: point `lh-file:<id>` images at the archive path. */
export function markdownAttachmentLinks(
  markdown: string,
  filePaths: ReadonlyMap<string, string>,
): string {
  return rewriteLinks(markdown, (link) => {
    if (link.kind !== 'image' || !link.target.startsWith(FILE_SRC_SCHEME)) return null
    const path = filePaths.get(link.target.slice(FILE_SRC_SCHEME.length))
    if (!path) return ''
    const name = path.slice(path.lastIndexOf('/') + 1)
    return link.alias === '' || link.alias === name
      ? `![[${path}]]`
      : `![${link.alias}](${encodePathForLink(path)})`
  })
}

export function buildVaultArchive(input: VaultExportInput): VaultExportResult {
  const issues: VaultIssue[] = []
  const flat = input.layout === 'flat'
  const pagePaths = layoutPagePaths(input.pages, { flat })
  const exportedIds = new Set(input.pages.map((p) => p.id))

  // Attachments: a unique, safe name inside attachments/.
  const names = new NameAllocator()
  const filePaths = new Map<string, string>()
  for (const file of input.files) {
    const ext = extensionOf(file.name)
    const base = safeSegment(stemOf(file.name), 'file')
    const claimed = names.claim(VAULT_ATTACHMENT_DIR, base, ext ? `.${ext}` : '')
    filePaths.set(file.id, `${VAULT_ATTACHMENT_DIR}/${claimed}`)
  }

  const targets = new Map(
    input.pages.flatMap((p) => {
      const path = pagePaths.get(p.id)
      return path ? [[p.id, { id: p.id, title: p.title, path }] as const] : []
    }),
  )
  const ctx: BodyContext = {
    pages: targets,
    ambiguousTitles: findAmbiguousTitles(input.pages),
    filePaths,
  }

  const zip: Zippable = {}
  const opts = { mtime: input.now }
  for (const page of input.pages) {
    const path = pagePaths.get(page.id)
    if (!path) continue
    const blocks = input.blocks?.get(page.id)
    const body = blocks
      ? blocksToVaultMarkdown(defaultRegistry, blocks, ctx)
      : markdownAttachmentLinks(page.markdown, filePaths)
    const linked =
      input.linkStyle === 'markdown'
        ? wikilinksToMarkdownLinks(body, {
            pagePaths: [...pagePaths.values()],
            filePaths: [...filePaths.values()],
          })
        : body
    const stem = stemOf(path)
    const text =
      pageFrontmatter(
        page,
        stem,
        issues,
        path,
        flat && page.parentId && exportedIds.has(page.parentId) ? page.parentId : null,
      ) + (linked === '' ? '' : `${linked}`)
    zip[path] = [
      strToU8(text.endsWith('\n') || text === '' ? text : `${text}\n`),
      { ...opts, level: 6 },
    ]
  }
  for (const file of input.files) {
    const path = filePaths.get(file.id) as string
    zip[path] = [file.bytes, { ...opts, level: levelFor(file.name) }]
  }

  // Canvases.
  const canvasNames = new NameAllocator()
  const canvasPaths = new Map<string, string>()
  for (const canvas of input.canvases) {
    const claimed = canvasNames.claim(
      VAULT_CANVAS_DIR,
      safeSegment(canvas.title, 'Canvas'),
      '.canvas',
    )
    const path = `${VAULT_CANVAS_DIR}/${claimed}`
    canvasPaths.set(canvas.id, path)
    const raw = toJsonCanvas(canvas.doc, {
      pagePath: (id) => pagePaths.get(id) ?? null,
      filePath: (id) => filePaths.get(id) ?? null,
    })
    const missing = canvas.doc.nodes.length - raw.nodes.filter((n) => n.type !== 'text').length
    if (raw.nodes.some((n) => n.type === 'text' && n.text.startsWith('[Page not included')))
      issues.push({
        severity: 'warning',
        path,
        message: 'Some page cards point at pages that are not in this export',
      })
    void missing
    zip[path] = [strToU8(serializeJsonCanvas(raw)), { ...opts, level: 6 }]
  }

  zip['.obsidian/app.json'] = [
    strToU8(
      JSON.stringify(
        { attachmentFolderPath: VAULT_ATTACHMENT_DIR, newLinkFormat: 'shortest' },
        null,
        2,
      ) + '\n',
    ),
    opts,
  ]

  const manifest: VaultManifest = {
    format: 'learning-hub-vault',
    version: 1,
    exportedAt: input.now.toISOString(),
    workspaceName: input.workspaceName,
    counts: { pages: pagePaths.size, files: input.files.length, canvases: input.canvases.length },
    pages: Object.fromEntries(pagePaths),
    files: Object.fromEntries(filePaths),
    canvases: Object.fromEntries(canvasPaths),
  }
  zip[VAULT_MANIFEST_PATH] = [strToU8(JSON.stringify(manifest, null, 2) + '\n'), opts]

  const folderless = splitPath(VAULT_MANIFEST_PATH)[0] === ''
  void folderless
  return {
    bytes: zipSync(zip),
    manifest,
    issues,
    fileName: `${safeSegment(input.workspaceName, 'Learning Hub')} vault.zip`,
  }
}
