/**
 * The attachment text a page carries, for search.
 *
 * A page embeds an attachment as a Markdown image whose address is `lh-file:<id>`
 * (`@learning-hub/core/vault/embeds`), and the bytes live in `workspace_file_blobs`.
 * `pageMarkdown` exports that address and never the text inside the file, so a word in an
 * attached handout was invisible to every search the learner has. This module collects the
 * files a page embeds and asks `@learning-hub/core/search/attachment-text` for their text.
 *
 * Reading a file is not free: the bytes are base64 in the database and a .docx has to be
 * unzipped. Extracted text is therefore cached per stored file, so a second search over the
 * same workspace reads no blobs at all. The cache is keyed by file id and extension, because
 * a stored file's bytes never change (the vault is content addressed) while a rename can
 * change how the same bytes are read.
 */
import type { Block } from '@learning-hub/core/blocks/index'
import { toPlainText, type Runs } from '@learning-hub/core/blocks/text'
import {
  extractAttachmentText,
  supportsAttachmentText,
} from '@learning-hub/core/search/attachment-text'
import { findFileEmbeds } from '@learning-hub/core/vault/embeds'
import { FILE_SRC_SCHEME } from '@learning-hub/core/vault/types'
import { getDb, type LearningHubDB } from '../client'
import { readPageBlocks } from './blocks'
import { pageMarkdown } from './note-tag-index'
import { listWorkspaceFiles, readWorkspaceFile, type StoredFile } from './vault'

/** How many extracted files stay in memory. A workspace rarely has more in active use. */
const ATTACHMENT_TEXT_CACHE_LIMIT = 32

const cache = new Map<string, string | null>()

/** The file ids one block embeds: the image address, or an embed written inside its text. */
function fileIdsInBlock(block: Block): string[] {
  const ids: string[] = []
  const src = typeof block.props?.src === 'string' ? block.props.src : ''
  if (src.startsWith(FILE_SRC_SCHEME)) {
    const id = src.slice(FILE_SRC_SCHEME.length)
    if (id) ids.push(id)
  }
  const text = toPlainText(block.text as Runs)
  if (text.includes(FILE_SRC_SCHEME)) {
    for (const embed of findFileEmbeds(text)) ids.push(embed.fileId)
  }
  return [...new Set(ids)]
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

function remember(key: string, text: string | null): void {
  cache.delete(key)
  cache.set(key, text)
  while (cache.size > ATTACHMENT_TEXT_CACHE_LIMIT) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

/** The text inside one stored file, or null when it is gone or holds nothing this app can read. */
function attachmentText(file: StoredFile, workspaceId: string, db: LearningHubDB): string | null {
  if (!supportsAttachmentText(file.name)) return null
  const key = `${file.id}:${extensionOf(file.name)}`
  const hit = cache.get(key)
  if (hit !== undefined) {
    remember(key, hit)
    return hit
  }
  // Only a miss reads the bytes: the blob is base64 in the row, so a cache hit skips the decode.
  const stored = readWorkspaceFile(file.id, workspaceId, db)
  const result = stored ? extractAttachmentText({ name: stored.name, bytes: stored.data }) : null
  const text = result?.ok ? result.text : null
  remember(key, text)
  return text
}

/**
 * Each block that embeds a readable file, with the file name and the text inside it. Keyed by
 * block id, so a search result points at the place on the page where the file is shown.
 */
export function attachmentTextByBlock(input: {
  pageId: string
  workspaceId: string
  blocks?: readonly Block[]
  db?: LearningHubDB
}): Map<string, string> {
  const db = input.db ?? getDb()
  const blocks = input.blocks ?? readPageBlocks(input.pageId, db)
  const out = new Map<string, string>()
  if (!blocks.some((block) => block.deletedAt === null && fileIdsInBlock(block).length > 0)) {
    return out
  }
  const files = new Map(listWorkspaceFiles(input.workspaceId, db).map((f) => [f.id, f]))
  for (const block of blocks) {
    if (block.deletedAt !== null) continue
    const parts: string[] = []
    for (const id of fileIdsInBlock(block)) {
      const file = files.get(id)
      if (!file) continue
      const text = attachmentText(file, input.workspaceId, db)
      if (text !== null) parts.push(`${file.name}\n${text}`)
    }
    if (parts.length > 0) out.set(block.id, parts.join('\n\n'))
  }
  return out
}

/**
 * A page's searchable text: its own Markdown, then the text inside the files it embeds. The
 * attachment name comes first so a learner can also find a page by the file it carries.
 */
export function pageSearchText(input: {
  pageId: string
  workspaceId: string
  db?: LearningHubDB
}): string {
  const db = input.db ?? getDb()
  const body = pageMarkdown(db, input.pageId)
  if (!body.includes(FILE_SRC_SCHEME)) return body
  const texts = [...new Set(attachmentTextByBlock({ ...input, db }).values())]
  return texts.length > 0 ? `${body}\n\n${texts.join('\n\n')}` : body
}
