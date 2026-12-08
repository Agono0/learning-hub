/**
 * /api/reading — source library + file/text ingest.
 * POST accepts multipart/form-data (PDF → unpdf, EPUB → extractEpubBytes,
 * Markdown/TXT → UTF-8 text) or JSON { title, kind, content, url }.
 */
import { queryId } from '@/lib/query-params'
import { z } from 'zod'
import { extractEpubBytes } from '@learning-hub/core/ingest'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import {
  createSource,
  deleteSource,
  listSourceLibrary,
  listSourceShelf,
  listSources,
} from '@learning-hub/db/repos/reading'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import { codedHtmlLimit } from './_codes-html'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from './guard'
import { sourcesWorkspace } from './_workspace'
import { outlineFromPdf, type PdfOutlineSource } from '@/server/pdf-outline'
import { persistImportedBook } from '@/server/reading-book'
import { configuredRecognizer, runRecognition, seedNativeLayers } from '@/server/page-text-layers'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.delete', 'content.read'],
} as const

/** Upload cap per file, matching the 50 MB apkg import contract. */
const MAX_UPLOAD_MB = 50
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
/** The number the refusal names, carried beside its code so the screen never hardcodes it (#3946). */
const UPLOAD_LIMIT_PARAMS = { mb: MAX_UPLOAD_MB }

const pasteSourceSchema = z.object({
  title: z.string().trim().min(1, 'title and content required'),
  kind: z.enum(['pdf', 'epub', 'article', 'paste', 'youtube', 'markdown']).optional(),
  content: z.string().trim().min(1, 'title and content required'),
  url: z.string().optional(),
  priority: z.number().int().min(0).max(100).optional(),
})

const libraryQuerySchema = z.object({
  q: z.string().trim().max(200).default(''),
  kind: z.enum(['all', 'pdf', 'epub', 'article', 'paste', 'youtube', 'markdown']).default('all'),
  status: z.enum(['all', 'queued', 'reading', 'done']).default('all'),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
  /**
   * `lean` answers with what the reading shelf renders plus a word count, and no document bodies
   * (#2378). The reader asks for the default `full` because it needs the text itself.
   */
  fields: z.enum(['full', 'lean']).default('full'),
})

/**
 * One shelf row: everything the studio draws, and the length the database already stores. The body is
 * not in this projection at all (`listSourceShelf`), so nothing here can count it (#5806).
 */
function leanSource(row: ReturnType<typeof listSourceShelf>['sources'][number]) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    url: row.url,
    priority: row.priority,
    position: row.position,
    positionWord: row.positionWord,
    status: row.status,
    addedAt: row.addedAt,
    lastReadAt: row.lastReadAt,
    wordCount: row.wordCount ?? 0,
  }
}
export const GET = withRoute(async (req: Request) => {
  // The request's scope: the pin, or the install's own workspace for the unpinned owner, and
  // nothing else. The repo takes it as a required argument, so every read below carries it.
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.read' }))
  const params = new URL(req.url).searchParams
  const scoped = ['q', 'kind', 'status', 'limit', 'offset', 'fields'].some((key) => params.has(key))
  if (!scoped) return Response.json({ sources: listSources({ workspaceId, limit: 200 }) })
  const parsed = libraryQuerySchema.safeParse(Object.fromEntries(params))
  if (!parsed.success)
    throw new ApiError(
      400,
      'Invalid Reading library query, filter or page bounds',
      undefined,
      'invalid_query',
    )
  const { q, fields, ...scope } = parsed.data
  if (fields === 'lean') {
    // The shelf path never reads a body: the projection carries the stored count instead (#5806).
    const shelf = listSourceShelf({ workspaceId, ...scope, query: q })
    return Response.json({
      ...shelf,
      sources: shelf.sources.map(leanSource),
      scope: { query: q, kind: scope.kind, status: scope.status },
    })
  }
  const library = listSourceLibrary({ workspaceId, ...scope, query: q })
  return Response.json({
    ...library,
    scope: { query: q, kind: scope.kind, status: scope.status },
  })
})

export const POST = withRoute(async (req: Request) => {
  // A source is written into the caller's workspace. Without this the row took the schema
  // default and a key pinned to a workspace created rows outside it.
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  const contentType = req.headers.get('content-type') ?? ''

  if (contentType.includes('multipart/form-data')) {
    // Refuse before buffering the multipart body when the client declares an oversized one.
    const declared = Number(req.headers.get('content-length'))
    if (Number.isFinite(declared) && declared > MAX_UPLOAD_BYTES + 1024 * 1024) {
      throw new ApiError(
        413,
        `file exceeds the ${MAX_UPLOAD_MB}MB upload limit`,
        UPLOAD_LIMIT_PARAMS,
        'file_too_large',
      )
    }
    let form: FormData
    try {
      form = await req.formData()
    } catch {
      throw new ApiError(400, 'malformed multipart form data', undefined, 'malformed_form')
    }
    const file = form.get('file')
    if (!(file instanceof File))
      return Response.json({ error: 'file required', code: 'file_required' }, { status: 400 })
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new ApiError(
        413,
        `file exceeds the ${MAX_UPLOAD_MB}MB upload limit`,
        UPLOAD_LIMIT_PARAMS,
        'file_too_large',
      )
    }
    const rawName = file.name.toLowerCase()
    const customTitle = String(form.get('title') ?? '').trim()
    const priority = Math.min(100, Math.max(0, Number(form.get('priority') ?? 50) || 50))

    if (rawName.endsWith('.pdf')) {
      const title = customTitle || file.name.replace(/\.pdf$/i, '')
      const { extractText, getDocumentProxy } = await import('unpdf')
      const buffer = new Uint8Array(await file.arrayBuffer())
      const pdf = await getDocumentProxy(buffer)
      const merged = await extractText(pdf, { mergePages: true })
      const text = merged.text
      const source = createSource({ workspaceId, kind: 'pdf', title, content: text, priority })
      // Page by page as well, so the reader can navigate, search and remember a position in this file. A
      // page whose layer is empty is stored as image only, which is what the reader offers OCR for.
      const perPage = await extractText(pdf, { mergePages: false })
      const pages = Array.isArray(perPage.text) ? perPage.text : []
      const saved =
        pages.length > 0
          ? readingStateRepo.savePages(
              source.id,
              pages.map((pageText, i) => ({ page: i + 1, text: pageText, words: null })),
            )
          : 0
      // The text layer the file already carries, stored per page so the reader searches it. A scan has none
      // to store; recognition for those pages runs only when a recognizer is configured (none is today).
      const layers = seedNativeLayers(
        source.id,
        pages.map((pageText, i) => ({ page: i + 1, text: pageText })),
      )
      const recognition = await runRecognition({
        documentId: source.id,
        language: 'en',
        recognizer: configuredRecognizer(),
      })
      // The file's own outline, copied in once so the panel can show it above the reader's own bookmarks.
      const outlineNodes = await outlineFromPdf(pdf as unknown as PdfOutlineSource)
      if (outlineNodes.length > 0) {
        readingStateRepo.saveOutline({
          documentId: source.id,
          nodes: outlineNodes,
          pageCount: merged.totalPages,
        })
      }
      return Response.json({
        ok: true,
        source,
        characters: text.length,
        pages: saved,
        pageCount: merged.totalPages,
        outlineNodes: outlineNodes.length,
        textLayers: layers,
        recognition: recognition.status,
      })
    }

    if (rawName.endsWith('.epub')) {
      const buffer = new Uint8Array(await file.arrayBuffer())
      let extracted: ReturnType<typeof extractEpubBytes>
      try {
        extracted = extractEpubBytes(buffer)
      } catch (err) {
        throw (
          codedHtmlLimit(err) ??
          new ApiError(
            400,
            err instanceof Error ? err.message : 'invalid EPUB file',
            undefined,
            'invalid_epub',
          )
        )
      }
      const title = customTitle || extracted.title || file.name.replace(/\.epub$/i, '')
      const source = createSource({
        workspaceId,
        kind: 'epub',
        title,
        content: extracted.content,
        priority,
      })
      // The book is stored chapter by chapter so the reader can be opened again without re-parsing the file.
      const persisted = persistImportedBook(source, extracted)
      return Response.json({
        ok: true,
        source,
        chapters: persisted.chapters,
        direction: persisted.direction,
        characters: extracted.content.length,
      })
    }

    if (rawName.endsWith('.md') || rawName.endsWith('.markdown') || rawName.endsWith('.txt')) {
      const text = (await file.text()).trim()
      if (!text)
        throw new ApiError(400, 'uploaded text file is empty', undefined, 'empty_text_file')
      const title = customTitle || file.name.replace(/\.(md|markdown|txt)$/i, '')
      const kind = rawName.endsWith('.txt') ? 'paste' : 'markdown'
      const source = createSource({ workspaceId, kind, title, content: text, priority })
      return Response.json({ ok: true, source, characters: text.length })
    }

    return Response.json(
      {
        error: 'supported file types: .pdf, .epub, .md, .markdown, .txt',
        code: 'unsupported_file_type',
      },
      { status: 400 },
    )
  }

  const body = await readJson(req, pasteSourceSchema)
  const source = createSource({
    workspaceId,
    kind: body.kind ?? 'paste',
    title: body.title,
    content: body.content,
    url: body.url ?? null,
    priority: body.priority ?? 50,
  })
  return Response.json({ ok: true, source })
})

export const DELETE = withRoute(async (req: Request) => {
  // The delete names its capability like its siblings do, and the row decides which source: the
  // query string used to be the only thing between a caller and any id on the install. A member
  // session is admitted here and decided by its seat and role in the row's workspace, which
  // `sourceFor` reads; a capability asked for before the row is read would refuse every member.
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.delete' })
  const url = new URL(req.url)
  const id = queryId(url.searchParams, 'id')
  if (id === null)
    return Response.json({ error: 'id required', code: 'id_required' }, { status: 400 })

  sourceFor(principal, id, 'content.delete')
  deleteSource(id, { workspaceId: sourcesWorkspace(principal) })
  return Response.json({ ok: true })
})
