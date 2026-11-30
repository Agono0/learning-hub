/**
 * Template document (VTB-100, VTB-110): the single JSON shape of a study
 * template. A draft, a release and an installed copy all use it.
 *
 * Pure data and zod only. A template is untrusted input (it can arrive from a
 * share channel or a file), so the schema is strict: unknown top-level keys
 * are rejected, nothing here can hold code, and every limit has a name that
 * the validator reports. Graph rules that zod cannot express (cycles, dangling
 * children) live in `./validate`.
 */
import { z } from 'zod'

/** Current document schema version. A renderer refuses a newer one (VTB-620). */
export const TEMPLATE_SCHEMA_VERSION = 1 as const

/** Hard limits (VTB-100 rule 6). Names are reported by the validator. */
export const TEMPLATE_LIMITS = {
  maxPages: 40,
  maxNodesPerPage: 5000,
  maxNodesPerDocument: 20000,
  maxJsonBytes: 2 * 1024 * 1024,
  maxDepth: 32,
  maxBreakpoints: 6,
  maxStyleRefsPerNode: 16,
  maxDeclarationsPerLayer: 200,
  maxTokenNameLength: 40,
  maxTitleLength: 120,
} as const

export type TemplateLimitName = keyof typeof TEMPLATE_LIMITS

/** A node id is 21 characters from [A-Za-z0-9_-] (VTB-100 rule 3). */
export const NODE_ID_PATTERN = /^[A-Za-z0-9_-]{21}$/
const nodeId = z.string().regex(NODE_ID_PATTERN, 'node id must be 21 characters of A-Za-z0-9_-')

/** A short id for non-node records (layers, breakpoints, variables, assets). */
const recordId = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,40}$/, 'id must be 1-40 characters of A-Za-z0-9_-')

/** Who owns a node on an installed copy (VTB-510 rule 1). */
export const NODE_LOCKS = ['locked', 'open', 'input'] as const
export type NodeLock = (typeof NODE_LOCKS)[number]

/** Style states a declaration may target (VTB-120 rule 4). */
export const STYLE_STATES = ['default', 'hover', 'focus', 'pressed', 'disabled'] as const
export type StyleState = (typeof STYLE_STATES)[number]

/** Typed style values: never a raw CSS string (VTB-120 rule 5). */
export const styleValueSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('length'),
      unit: z.enum(['px', 'rem', 'em', 'percent', 'vw', 'vh', 'fr']),
      number: z.number().finite(),
    })
    .strict(),
  z.object({ type: z.literal('number'), number: z.number().finite() }).strict(),
  z
    .object({
      type: z.literal('color'),
      space: z.enum(['srgb', 'hsl']),
      channels: z.array(z.number().finite()).length(3),
      alpha: z.number().min(0).max(1).default(1),
    })
    .strict(),
  z.object({ type: z.literal('keyword'), name: z.string().regex(/^[a-z][a-z-]{0,30}$/) }).strict(),
  z.object({ type: z.literal('token'), ref: z.string().min(1).max(60) }).strict(),
  z.object({ type: z.literal('font'), id: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/) }).strict(),
  z.object({ type: z.literal('asset'), hash: z.string().regex(/^[a-f0-9]{64}$/) }).strict(),
  z
    .object({
      type: z.literal('gradient'),
      angle: z.number().finite(),
      stops: z
        .array(
          z
            .object({
              color: z
                .object({
                  space: z.enum(['srgb', 'hsl']),
                  channels: z.array(z.number().finite()).length(3),
                })
                .strict(),
              at: z.number().min(0).max(1),
            })
            .strict(),
        )
        .min(2)
        .max(4),
    })
    .strict(),
  z
    .object({
      type: z.literal('shadow'),
      x: z.number().finite(),
      y: z.number().finite(),
      blur: z.number().finite(),
      spread: z.number().finite(),
      color: z
        .object({
          space: z.enum(['srgb', 'hsl']),
          channels: z.array(z.number().finite()).length(3),
        })
        .strict(),
    })
    .strict(),
])
export type StyleValue = z.infer<typeof styleValueSchema>

export const declarationSchema = z
  .object({
    property: z.string().min(1).max(40),
    value: z.union([styleValueSchema, z.array(styleValueSchema).min(1).max(3)]),
    /** Breakpoint id; absent means the base layer. */
    breakpoint: recordId.optional(),
    state: z.enum(STYLE_STATES).default('default'),
  })
  .strict()
export type Declaration = z.infer<typeof declarationSchema>

export const styleLayerSchema = z
  .object({
    id: recordId,
    type: z.enum(['local', 'token', 'kindDefault']),
    /** Token display name (type token only). Unique, NFC, 1-40 characters. */
    name: z.string().min(1).max(TEMPLATE_LIMITS.maxTokenNameLength).optional(),
    /** Owner node (type local) or widget kind (type kindDefault). */
    nodeId: nodeId.optional(),
    kind: z.string().max(60).optional(),
    declarations: z.array(declarationSchema).max(TEMPLATE_LIMITS.maxDeclarationsPerLayer),
  })
  .strict()
export type StyleLayer = z.infer<typeof styleLayerSchema>

export const breakpointSchema = z
  .object({
    id: recordId,
    label: z.string().min(1).max(40),
    /** none = base layer. Min and max may not be mixed (VTB-130 rule 3). */
    condition: z.discriminatedUnion('type', [
      z.object({ type: z.literal('none') }).strict(),
      z.object({ type: z.literal('minWidth'), px: z.number().int().min(1).max(10000) }).strict(),
      z.object({ type: z.literal('maxWidth'), px: z.number().int().min(1).max(10000) }).strict(),
    ]),
  })
  .strict()
export type Breakpoint = z.infer<typeof breakpointSchema>

export const nodeSchema = z
  .object({
    id: nodeId,
    kind: z.string().regex(/^[a-z][A-Za-z0-9.-]{0,40}$/),
    props: z.record(z.string(), z.unknown()).default({}),
    children: z.array(nodeId).default([]),
    styleRefs: z.array(recordId).max(TEMPLATE_LIMITS.maxStyleRefsPerNode).default([]),
    label: z.string().max(80).optional(),
    lock: z.enum(NODE_LOCKS).default('locked'),
    hidden: z.record(z.string(), z.boolean()).default({}),
    /** Tap/submit actions (VTB-320); a closed registry, checked by validateActions. */
    actions: z
      .array(
        z
          .object({
            event: z.enum(['tap', 'submit', 'open']),
            action: z.string().min(1).max(40),
            args: z.record(z.string(), z.unknown()).default({}),
          })
          .strict(),
      )
      .max(6)
      .optional(),
    /** Motion preset and duration (VTB-330); absent means no motion. */
    motion: z
      .object({
        preset: z.enum(['fadeIn', 'slideInStart', 'countUp']),
        duration: z.number().int().min(100).max(800).default(240),
      })
      .strict()
      .optional(),
  })
  .strict()
export type TemplateNode = z.infer<typeof nodeSchema>

export const pageSchema = z
  .object({
    id: recordId,
    title: z.string().min(1).max(TEMPLATE_LIMITS.maxTitleLength),
    root: nodeId,
  })
  .strict()
export type TemplatePage = z.infer<typeof pageSchema>

export const variableSchema = z
  .object({
    id: recordId,
    name: z.string().min(1).max(40),
    type: z.enum(['text', 'number', 'boolean', 'date', 'list']),
    /** Node the variable is scoped to (and its descendants). */
    scope: nodeId,
    initial: z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown()), z.null()]),
    /** Earlier variable id whose learner value carries over (VTB-510 rule 7). */
    renamedFrom: recordId.optional(),
  })
  .strict()
export type TemplateVariable = z.infer<typeof variableSchema>

export const assetSchema = z
  .object({
    hash: z.string().regex(/^[a-f0-9]{64}$/),
    mime: z.enum([
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml',
      'audio/mpeg',
      'audio/ogg',
    ]),
    bytes: z
      .number()
      .int()
      .min(1)
      .max(8 * 1024 * 1024),
    alt: z.string().max(300).optional(),
    decorative: z.boolean().default(false),
  })
  .strict()
export type TemplateAsset = z.infer<typeof assetSchema>

/** Bindings are validated further in ./bindings; here they are opaque records. */
export const bindingRecordSchema = z
  .object({
    id: recordId,
    nodeId,
    prop: z.string().min(1).max(60),
    expr: z.unknown(),
    fallback: z.union([z.string(), z.number(), z.boolean(), z.null()]).default(null),
  })
  .strict()
export type BindingRecord = z.infer<typeof bindingRecordSchema>

export const templateMetaSchema = z
  .object({
    language: z.string().min(2).max(35).default('en'),
    languages: z.array(z.string().min(2).max(35)).max(20).default([]),
    minAppVersion: z
      .string()
      .regex(/^\d+\.\d+\.\d+$/)
      .optional(),
    description: z.string().max(2000).optional(),
  })
  .strict()
export type TemplateMeta = z.infer<typeof templateMetaSchema>

/** A reusable subtree with named slots (VTB-150). Its nodes live in the flat node map. */
export const partSchema = z
  .object({
    id: recordId,
    name: z.string().min(1).max(80),
    root: nodeId,
    /** Slot name to its placeholder node inside the part subtree. */
    slots: z.record(z.string(), nodeId).default({}),
    /** Node id to the prop keys an instance may override. */
    overridable: z.record(z.string(), z.array(z.string().min(1).max(60))).default({}),
  })
  .strict()
export type TemplatePart = z.infer<typeof partSchema>

/** The envelope. `.strict()` rejects unknown top-level keys (VTB-100 rule 7). */
export const templateDocumentSchema = z
  .object({
    schema: z.number().int().min(1),
    templateId: recordId,
    title: z.string().min(1).max(TEMPLATE_LIMITS.maxTitleLength),
    pages: z.array(pageSchema).min(1).max(TEMPLATE_LIMITS.maxPages),
    nodes: z.record(z.string(), nodeSchema),
    styleLayers: z.record(z.string(), styleLayerSchema).default({}),
    tokens: z.record(z.string(), z.string()).default({}),
    breakpoints: z.array(breakpointSchema).min(1).max(TEMPLATE_LIMITS.maxBreakpoints),
    variables: z.record(z.string(), variableSchema).default({}),
    bindings: z.record(z.string(), bindingRecordSchema).default({}),
    parts: z.record(z.string(), partSchema).default({}),
    assets: z.record(z.string(), assetSchema).default({}),
    strings: z.record(z.string(), z.record(z.string(), z.string())).default({}),
    meta: templateMetaSchema.default({ language: 'en', languages: [] }),
  })
  .strict()
export type TemplateDocument = z.infer<typeof templateDocumentSchema>

/** Parse untrusted JSON text or an object into a document, or return issues. */
export function parseTemplateDocument(
  input: unknown,
):
  { ok: true; doc: TemplateDocument } | { ok: false; issues: { path: string; message: string }[] } {
  let value = input
  if (typeof input === 'string') {
    if (new TextEncoder().encode(input).length > TEMPLATE_LIMITS.maxJsonBytes) {
      return { ok: false, issues: [{ path: '', message: 'maxJsonBytes: document is over 2 MB' }] }
    }
    try {
      value = JSON.parse(input)
    } catch {
      return { ok: false, issues: [{ path: '', message: 'not valid JSON' }] }
    }
  }
  const r = templateDocumentSchema.safeParse(value)
  if (r.success) return { ok: true, doc: r.data }
  return {
    ok: false,
    issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  }
}

/** Stable serialization: keys sorted so equal documents give equal text. */
export function serializeTemplateDocument(doc: TemplateDocument): string {
  return JSON.stringify(sortKeys(doc))
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return Object.fromEntries(
      Object.keys(o)
        .sort()
        .map((k) => [k, sortKeys(o[k])]),
    )
  }
  return v
}

/** Random node id from a random source (VTB-100 rule 3). */
export function newNodeId(random: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'
  let s = ''
  for (let i = 0; i < 21; i++) s += alphabet[Math.floor(random() * alphabet.length)]
  return s
}
