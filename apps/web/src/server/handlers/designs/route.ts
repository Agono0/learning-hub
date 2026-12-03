/**
 * /api/designs — runtime-neutral handler (Request → Response) for the user's
 * own design systems (bundle 4, token and theme half).
 *
 * Runs on Node (via the app/api shim) AND inside the native apps' webview worker
 * (via the hub registry). So: no static node:* imports, every body validated
 * with zod, and all logic in @learning-hub/core or @learning-hub/db.
 *
 * The route never renders CSS. It returns documents, derived token maps and
 * contrast reports; the app writes the tokens into `<style id="lh-design">`.
 */
import { redactValue } from '@learning-hub/core'
import { safeMessage } from '../errors'
import { z } from 'zod'
import { readJson, withRoute } from '@/lib/api'
import {
  BUILTIN_DESIGNS,
  DESIGN_DOC_MAX_BYTES,
  DESIGN_DOC_VERSION,
  decodeShareString,
  deriveDesign,
  encodeShareString,
  exportDesignFile,
  fixDesign,
  type DesignSystem,
} from '@learning-hub/core/design-systems'
import { classifyImportFailure } from '@learning-hub/core/design-systems/import-errors'
import { requirePrincipal } from '@/lib/auth'
import {
  DesignConflictError,
  DesignLimitError,
  DesignValidationError,
  archiveDesign,
  createDesign,
  getActiveDesign,
  getDesign,
  listDesigns,
  coerceDocument,
  restoreDesign,
  setActiveDesign,
  updateDesign,
} from '@learning-hub/db'

/** Summaries only: the built-ins are code, and the list screen never needs their full documents. */
const builtinSummaries = BUILTIN_DESIGNS.map((d) => ({
  id: d.id,
  name: d.name,
  author: d.author,
  license: d.license,
  description: d.description ?? null,
  tags: d.tags,
  builtin: true as const,
}))

/** GET /api/designs — built-ins, the user's designs, and which design is applied. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const active = getActiveDesign()
  return Response.json({
    builtins: builtinSummaries,
    designs: listDesigns(),
    active: active ? { source: 'user', id: active.id } : null,
  })
})

/**
 * A document arrives as an object (from the editor) or as text (from a file or a
 * pasted share string). Both are validated in the db layer, so this schema only
 * bounds the payload size before it reaches the validator.
 */
const docInput = z.union([z.record(z.string(), z.unknown()), z.string().max(DESIGN_DOC_MAX_BYTES)])

const postSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), doc: docInput, activate: z.boolean().optional() }),
  z.object({ action: z.literal('update'), id: z.string().min(1), doc: docInput }),
  z.object({ action: z.literal('archive'), id: z.string().min(1) }),
  z.object({ action: z.literal('restore'), id: z.string().min(1) }),
  z.object({ action: z.literal('activate'), id: z.string().min(1).nullable() }),
  /** Import from a `.lhdesign` file, a share string or a document object. */
  z.object({ action: z.literal('import'), doc: docInput, activate: z.boolean().optional() }),
  /** Derive both modes and measure them without saving: the editor's live panel. */
  z.object({ action: z.literal('preview'), doc: docInput }),
  /** Fold auto-fix moves into the document as explicit overrides (MKT-002.3). */
  z.object({ action: z.literal('fix'), doc: docInput }),
  /** The three export carriers for one saved design. */
  z.object({ action: z.literal('export'), id: z.string().min(1) }),
])

/**
 * What went wrong with an import, in the classes MKT-305 names, each with the key of its
 * next step so the dialog can say what to do rather than only that it failed. The facts the
 * classifier needs and this route cannot see - failing contrast pairs, missing fonts and
 * assets - are passed empty: an import that reaches here has already been refused for
 * something the validator or the decoder found.
 */
function importFailure(input: {
  text?: string
  issues?: { path: string }[]
  unreadable?: boolean
}) {
  return classifyImportFailure({
    readable: input.unreadable !== true,
    version: DESIGN_DOC_VERSION,
    supportedVersions: [DESIGN_DOC_VERSION],
    bytes: input.text ? new TextEncoder().encode(input.text).length : 0,
    maxBytes: DESIGN_DOC_MAX_BYTES,
    issues: input.issues ?? [],
    failingPairs: [],
    missingFonts: [],
    missingAssets: [],
  })
}

/** Map repository errors onto status codes once, so every branch answers the same way. */
function failure(error: unknown): Response {
  if (error instanceof DesignValidationError) {
    return Response.json(
      { error: safeMessage(error), issues: redactValue(error.issues) },
      { status: 400 },
    )
  }
  if (error instanceof DesignConflictError) {
    return Response.json({ error: safeMessage(error) }, { status: 409 })
  }
  if (error instanceof DesignLimitError) {
    return Response.json({ error: safeMessage(error) }, { status: 409 })
  }
  throw error
}

/** The shape the editor's preview panel and the contrast gate both read. */
function measure(doc: DesignSystem) {
  const derived = deriveDesign(doc)
  return {
    pass: derived.pass,
    light: { tokens: derived.light.tokens, report: derived.light.report },
    dark: { tokens: derived.dark.tokens, report: derived.dark.report },
  }
}

/** Preview and fix accept a document or its JSON text; both go through the validator. */
function importTextOrDoc(input: Record<string, unknown> | string): DesignSystem {
  return coerceDocument(input)
}

/**
 * A share string is not JSON, so it is decoded first; anything else is a
 * document. The union is explicit so a failed decode cannot be read as a
 * document and a document cannot be read as a share string.
 */
type ImportPayload =
  | { kind: 'share'; result: ReturnType<typeof decodeShareString> }
  | { kind: 'doc'; doc: Record<string, unknown> | string }

function importPayload(input: { doc: Record<string, unknown> | string }): ImportPayload {
  if (typeof input.doc === 'string' && input.doc.trim().startsWith('lhd1.')) {
    return { kind: 'share', result: decodeShareString(input.doc) }
  }
  return { kind: 'doc', doc: input.doc }
}

export const POST = withRoute(async (request: Request) => {
  requirePrincipal(request)
  const body = await readJson(request, postSchema)
  try {
    switch (body.action) {
      case 'create': {
        const result = createDesign({ doc: body.doc, activate: body.activate })
        return Response.json(
          { design: result.design, summary: result.summary, restored: result.restored },
          { status: result.restored ? 200 : 201 },
        )
      }
      case 'update': {
        const result = updateDesign(body.id, { doc: body.doc })
        return Response.json(result)
      }
      case 'archive':
        return Response.json({ archived: archiveDesign(body.id) })
      case 'restore':
        return Response.json({ restored: restoreDesign(body.id) })
      case 'activate': {
        const design = setActiveDesign(body.id)
        return Response.json({ active: design ? { source: 'user', id: design.id } : null })
      }
      case 'import': {
        const payload = importPayload(body)
        if (payload.kind === 'share' && !payload.result.ok) {
          return Response.json(
            {
              error: 'Share string is not valid.',
              issues: payload.result.issues,
              failure: importFailure({ text: body.doc, unreadable: true }),
            },
            { status: 400 },
          )
        }
        const doc = payload.kind === 'share' ? payload.result.value : payload.doc
        try {
          const result = createDesign({ doc, activate: body.activate })
          return Response.json(
            { design: result.design, summary: result.summary, restored: result.restored },
            { status: result.restored ? 200 : 201 },
          )
        } catch (error) {
          // A refused import says which class it was and what to do next, so the dialog can
          // point at the field instead of reporting only that something failed.
          if (error instanceof DesignValidationError) {
            return Response.json(
              {
                error: safeMessage(error),
                issues: redactValue(error.issues),
                failure: importFailure({
                  text: typeof body.doc === 'string' ? body.doc : undefined,
                  issues: error.issues,
                }),
              },
              { status: 400 },
            )
          }
          throw error
        }
      }
      case 'preview': {
        const doc = importTextOrDoc(body.doc)
        return Response.json(measure(doc))
      }
      case 'fix': {
        const doc = importTextOrDoc(body.doc)
        const fixed = fixDesign(doc)
        return Response.json({
          design: fixed.doc,
          adjustments: fixed.adjustments,
          unfixable: fixed.unfixable,
          ...measure(fixed.doc),
        })
      }
      case 'export': {
        const doc = getDesign(body.id)
        if (!doc)
          return Response.json({ error: `No design with id "${body.id}".` }, { status: 404 })
        const share = encodeShareString(doc)
        return Response.json({
          file: exportDesignFile(doc),
          shareString: share.ok ? share.value : null,
          shareStringError: share.ok ? null : share.message,
          document: doc,
        })
      }
    }
  } catch (error) {
    return failure(error)
  }
})
