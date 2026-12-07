// The zod definitions this change removed, copied verbatim apart from the
// `Oracle` suffix, so the validator can be compared against them at runtime.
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


/** A node id is 21 characters from [A-Za-z0-9_-] (VTB-100 rule 3). */
export const NODE_ID_PATTERN = /^[A-Za-z0-9_-]{21}$/
const nodeId = z.string().regex(NODE_ID_PATTERN, 'node id must be 21 characters of A-Za-z0-9_-')

/** A short id for non-node records (layers, breakpoints, variables, assets). */
const recordId = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,40}$/, 'id must be 1-40 characters of A-Za-z0-9_-')

/** Who owns a node on an installed copy (VTB-510 rule 1). */
export const NODE_LOCKS = ['locked', 'open', 'input'] as const

/** Style states a declaration may target (VTB-120 rule 4). */
export const STYLE_STATES = ['default', 'hover', 'focus', 'pressed', 'disabled'] as const

/** Typed style values: never a raw CSS string (VTB-120 rule 5). */
export const styleValueSchemaOracle = z.discriminatedUnion('type', [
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

export const declarationSchemaOracle = z
  .object({
    property: z.string().min(1).max(40),
    value: z.union([styleValueSchemaOracle, z.array(styleValueSchemaOracle).min(1).max(3)]),
    /** Breakpoint id; absent means the base layer. */
    breakpoint: recordId.optional(),
    state: z.enum(STYLE_STATES).default('default'),
  })
  .strict()

export const styleLayerSchemaOracle = z
  .object({
    id: recordId,
    type: z.enum(['local', 'token', 'kindDefault']),
    /** Token display name (type token only). Unique, NFC, 1-40 characters. */
    name: z.string().min(1).max(TEMPLATE_LIMITS.maxTokenNameLength).optional(),
    /** Owner node (type local) or widget kind (type kindDefault). */
    nodeId: nodeId.optional(),
    kind: z.string().max(60).optional(),
    declarations: z.array(declarationSchemaOracle).max(TEMPLATE_LIMITS.maxDeclarationsPerLayer),
  })
  .strict()

export const breakpointSchemaOracle = z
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

export const nodeSchemaOracle = z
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

export const pageSchemaOracle = z
  .object({
    id: recordId,
    title: z.string().min(1).max(TEMPLATE_LIMITS.maxTitleLength),
    root: nodeId,
  })
  .strict()

export const variableSchemaOracle = z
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

export const assetSchemaOracle = z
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

/** Bindings are validated further in ./bindings; here they are opaque records. */
export const bindingRecordSchemaOracle = z
  .object({
    id: recordId,
    nodeId,
    prop: z.string().min(1).max(60),
    expr: z.unknown(),
    fallback: z.union([z.string(), z.number(), z.boolean(), z.null()]).default(null),
  })
  .strict()

export const templateMetaSchemaOracle = z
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

/** A reusable subtree with named slots (VTB-150). Its nodes live in the flat node map. */
export const partSchemaOracle = z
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

/** The envelope. `.strict()` rejects unknown top-level keys (VTB-100 rule 7). */
export const templateDocumentSchemaOracle = z
  .object({
    schema: z.number().int().min(1),
    templateId: recordId,
    title: z.string().min(1).max(TEMPLATE_LIMITS.maxTitleLength),
    pages: z.array(pageSchemaOracle).min(1).max(TEMPLATE_LIMITS.maxPages),
    nodes: z.record(z.string(), nodeSchemaOracle),
    styleLayers: z.record(z.string(), styleLayerSchemaOracle).default({}),
    tokens: z.record(z.string(), z.string()).default({}),
    breakpoints: z.array(breakpointSchemaOracle).min(1).max(TEMPLATE_LIMITS.maxBreakpoints),
    variables: z.record(z.string(), variableSchemaOracle).default({}),
    bindings: z.record(z.string(), bindingRecordSchemaOracle).default({}),
    parts: z.record(z.string(), partSchemaOracle).default({}),
    assets: z.record(z.string(), assetSchemaOracle).default({}),
    strings: z.record(z.string(), z.record(z.string(), z.string())).default({}),
    meta: templateMetaSchemaOracle.default({ language: 'en', languages: [] }),
  })
  .strict()
