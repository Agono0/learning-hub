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
import { redactValue } from '@learning-hub/core/permissions/redact'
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
import {
  exportMetadata,
  roundTrip,
  stripDeviceState,
} from '@learning-hub/core/design-systems/export-meta'
import {
  grayscaleToggle,
  markOptions,
  statusAdvisories,
  type StatusToken,
} from '@learning-hub/core/design-systems/grayscale'
import { contrastRatio, requireColor } from '@learning-hub/core/design-systems/color'
import {
  CONTRAST_LEVELS,
  clampException,
  decide,
  fallbackOnPolicyChange,
  lockBadge,
  refusalMessage,
} from '@learning-hub/core/design-systems/policy'
import { getDesignPolicyStore, UNSTORED_DESIGN_POLICY } from '@/server/design-policy-store'
import { resolvePrintSet } from '@learning-hub/core/design-tokens/print'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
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
} from '@learning-hub/db/repos/designs'

export const access = { public: false, scope: 'actor' } as const

/**
 * The version an exported file declares. Designs carry no separate item version, so the metadata
 * block reports the document version the file itself states (MKT-306 rule 3).
 */
const APP_VERSION = '0.1.0'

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

/**
 * GET /api/designs — built-ins, the user's designs, which design is applied, and the print
 * set exports will judge (MKT-600 rule 5).
 *
 * The print set is read from the applied design's own document, never derived here: a set
 * derived at request time would be darkened until it cleared the print minimum, so the
 * export check could never fail. A design with no stored set resolves as the neutral set
 * and says so in `note`, so the screen never shows a checked set it does not have.
 */
export const GET = withRoute(async (req: Request) => {
  // A design is the install's own: `listDesigns()` takes no argument and the designs table has no
  // owner and no workspace column, so no scope can name what a key's answer would be scoped to. A
  // key answers 403 `session_required`, before the list is read.
  requireSessionOnly(req)
  const active = getActiveDesign()
  const resolved = resolvePrintSet(active ?? undefined)
  return Response.json({
    builtins: builtinSummaries,
    designs: listDesigns(),
    active: active ? { source: 'user', id: active.id } : null,
    print: {
      designId: active?.id ?? null,
      designName: active?.name ?? null,
      print: resolved.print,
      inherited: resolved.inherited,
      note: resolved.note,
      printVersion: resolved.printVersion,
    },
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
  z.object({
    action: z.literal('update'),
    id: z.string().min(1),
    doc: docInput,
    expectedUpdatedAt: z.string().min(1).optional(),
  }),
  z.object({ action: z.literal('archive'), id: z.string().min(1) }),
  z.object({ action: z.literal('restore'), id: z.string().min(1) }),
  z.object({ action: z.literal('activate'), id: z.string().min(1).nullable() }),
  /** Import from a `.lhdesign` file, a share string or a document object. */
  z.object({ action: z.literal('import'), doc: docInput, activate: z.boolean().optional() }),
  /** Derive both modes and measure them without saving: the editor's live panel. */
  z.object({ action: z.literal('preview'), doc: docInput }),
  /** The status colours that stay apart without hue, and the mark's non colour emphasis. */
  z.object({ action: z.literal('grayscale'), doc: docInput }),
  /** What the design policy is, and whether it is stored anywhere (MKT-501). */
  z.object({ action: z.literal('policy.read') }),
  /** An owner sets the policy; the store, not this route, is what keeps it. */
  z.object({
    action: z.literal('policy.write'),
    policy: z.object({
      defaultDesignId: z.string().min(1).nullable(),
      allowMemberTheme: z.boolean(),
      allowSurfaceOverride: z.boolean(),
      minContrast: z.enum(CONTRAST_LEVELS),
    }),
    exceptions: z
      .array(
        z.object({
          memberId: z.string().min(1),
          designId: z.string().min(1),
          expiresAt: z.number().int(),
        }),
      )
      .max(500)
      .optional(),
  }),
  /** May this member use this design: the answer a client applies (rule 1). */
  z.object({
    action: z.literal('policy.decide'),
    designId: z.string().min(1).nullable(),
    surfaceOverride: z.boolean(),
    contrast: z.enum(CONTRAST_LEVELS),
  }),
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

/**
 * The four status colours a reader has to tell apart, by the token name the theme writes. The
 * strong and soft steps of one family sit close on purpose, so only the text steps are compared.
 */
const STATUS_TOKEN_IDS = [
  '--status-success-text',
  '--status-warning-text',
  '--status-info-text',
  '--danger-text',
] as const

/** WCAG 1.4.11: a mark is a non text cue behind text, so 3:1 is the floor, not 4.5:1. */
const MARK_MIN_RATIO = 3

/**
 * MKT-401: what a person would lose if hue were removed. An advisory per status pair that is too
 * close once both are gray, whether the mark colour survives on its own, and the toggle's state.
 * Nothing here blocks an install: the advisory is advice and says so in its own shape.
 */
function grayscaleFacts(doc: DesignSystem) {
  const derived = deriveDesign(doc)
  const mode = (tokens: Record<string, string>) => {
    const statuses: StatusToken[] = STATUS_TOKEN_IDS.filter((id) => id in tokens).map((id) => ({
      id,
      value: tokens[id],
    }))
    return statusAdvisories(statuses)
  }
  const light = mode(derived.light.tokens)
  const dark = mode(derived.dark.tokens)
  const highlight = doc.marks?.highlight
  let markFails = false
  if (highlight) {
    try {
      const against = contrastRatio(
        requireColor(highlight),
        requireColor(derived.light.tokens['--text-body']),
      )
      markFails = against < MARK_MIN_RATIO
    } catch {
      markFails = true
    }
  }
  return {
    light: { advisories: light },
    dark: { advisories: dark },
    mark: { present: Boolean(highlight), fails: markFails, options: markOptions(markFails) },
    toggle: grayscaleToggle(),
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
  // The same decision as GET: a stored design is the install's own row, not the workspace's, so the
  // session that writes one is the owner's and a key is refused outright (#5427).
  const principal = requireSessionOnly(request)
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
        const result = updateDesign(body.id, {
          doc: body.doc,
          expectedUpdatedAt: body.expectedUpdatedAt,
        })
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
              failure: importFailure({
                text: typeof body.doc === 'string' ? body.doc : undefined,
                unreadable: true,
              }),
            },
            { status: 400 },
          )
        }
        // Read inside each branch: a share string that decoded carries its document as `value`,
        // and the guard above has already answered the one that did not.
        const doc =
          payload.kind === 'share'
            ? payload.result.ok
              ? payload.result.value
              : body.doc
            : payload.doc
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
      case 'grayscale': {
        const doc = importTextOrDoc(body.doc)
        return Response.json(grayscaleFacts(doc))
      }
      case 'policy.read': {
        const store = getDesignPolicyStore()
        const stored = store?.read() ?? UNSTORED_DESIGN_POLICY
        return Response.json({
          policy: stored.policy,
          exceptions: stored.exceptions,
          persisted: store !== null,
          locked: lockBadge(stored.policy),
        })
      }
      case 'policy.write': {
        const store = getDesignPolicyStore()
        if (!store) {
          // The truth rather than a fake save: the column and the admin page are both owed, so
          // there is nowhere for this to land and the answer says so instead of accepting it.
          return Response.json(
            {
              error:
                'There is nowhere to keep a design policy yet, so nothing was saved. The store is owed with the workspace admin page.',
              persisted: false,
            },
            { status: 501 },
          )
        }
        const now = Date.now()
        const next = {
          policy: body.policy,
          exceptions: (body.exceptions ?? []).map((exception) => ({
            ...exception,
            expiresAt: clampException(exception.expiresAt, now),
          })),
        }
        store.write(next)
        return Response.json({
          policy: next.policy,
          exceptions: next.exceptions,
          persisted: true,
          locked: lockBadge(next.policy),
        })
      }
      case 'policy.decide': {
        const store = getDesignPolicyStore()
        const stored = store?.read() ?? UNSTORED_DESIGN_POLICY
        // The decision is answered for the signed-in person. An exception names a member, and a
        // body field that named somebody else would answer about their exception, not the caller's.
        const decision = decide(stored.policy, stored.exceptions, {
          memberId: principal.actorId,
          designId: body.designId,
          surfaceOverride: body.surfaceOverride,
          contrast: body.contrast,
          now: Date.now(),
        })
        return Response.json({
          decision,
          refusal: decision.refusal ? refusalMessage(decision.refusal) : null,
          fallback: fallbackOnPolicyChange(stored.policy, body.designId, decision),
          locked: lockBadge(stored.policy),
          persisted: store !== null,
        })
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
        const stripped = stripDeviceState(doc)
        return Response.json({
          file: exportDesignFile(doc),
          shareString: share.ok ? share.value : null,
          shareStringError: share.ok ? null : share.message,
          document: doc,
          /** MKT-306 rule 3: what the file says about itself, so a receiver knows its origin. */
          metadata: exportMetadata(doc, APP_VERSION, doc.v),
          /** Rule 5: any device state a caller smuggled in, named so the panel can report it. */
          deviceState: stripped.removed,
          /** Rules 1 and 4: two exports of one design are byte identical. */
          identical: roundTrip(doc).ok,
        })
      }
    }
  } catch (error) {
    return failure(error)
  }
})
