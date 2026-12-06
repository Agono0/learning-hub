/**
 * Block type registry and typed props (BLK-003, BLK-005, BLK-006).
 *
 * Every block type declares what it can do in one `BlockSpec`. The editor, the slash
 * menu, the Markdown exporter and the page designer read the registry, so adding a
 * block type means adding one spec and registering it. UI rendering is deliberately
 * not part of a spec: this package is pure logic and has no React. The editor keeps a
 * separate map from type name to renderer.
 *
 * Props are versioned. `props._v` is the version a block was written with. A spec
 * lists `migrations`, where `migrations[k]` upgrades props from version `k + 1` to
 * `k + 2`, so the current version is `migrations.length + 1`. Opening an old block
 * runs the chain. A block written by a newer app (higher `_v`) is read with defaults
 * for fields this app does not know, and its unknown keys are kept so that writing it
 * back does not strip data (BLK-005).
 */
import type { Coercer } from './props-coercers'

export const DEFAULT_MAX_DEPTH = 12
export const MIN_MAX_DEPTH = 6

/** Name of the placeholder type used for blocks whose type is not registered. */
export const UNSUPPORTED_TYPE = 'unsupported'

const PLUGIN_TYPE_RE = /^plugin:[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/

export type BlockProps = Record<string, unknown>

/** How a block type maps to Markdown. The walker in `markdown.ts` interprets this. */
export interface MarkdownSpec {
  /**
   * Props carried by the Markdown syntax itself (heading level, task state, code
   * language...). If a block has any other non default prop, the exporter writes a
   * lossless carrier comment so a re-import restores it (BLK-009).
   */
  syntaxProps?: readonly string[]
  /** Block types that Markdown cannot express at all always get a carrier. */
  carrierOnly?: boolean
}

export interface BlockSpec {
  type: string
  label: string
  icon: string
  keywords: readonly string[]
  /**
   * The known props, one coercer per field. Unknown keys are tolerated on read: `parseProps` copies
   * the stored props and then coerces only the fields named here.
   */
  coerce: Readonly<Record<string, Coercer>>
  defaultProps: BlockProps
  /** `migrations[k]` upgrades props from version k+1 to k+2. */
  migrations?: ReadonlyArray<(props: BlockProps) => BlockProps>
  /** The block has a rich text body. */
  holdsText: boolean
  /** The block may have children. */
  allowsChildren: boolean
  /** When set, only these child types are allowed (otherwise any type that allows nesting under it). */
  allowedChildren?: readonly string[]
  /** Typing this at the start of a line converts the block (for example `## `). The editor owns the behavior. */
  markdownShortcut?: string
  markdown?: MarkdownSpec
  /** Plain text of the block for search indexing, previews and aria labels (BLK-003.3). */
  toPlainText?: (block: { text: unknown; props: BlockProps }) => string
}

export function currentVersion(spec: Pick<BlockSpec, 'migrations'>): number {
  return (spec.migrations?.length ?? 0) + 1
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Read props of any shape into valid props for `spec`. Never throws (fuzz safe):
 * non objects become the defaults, each known field that fails validation falls back
 * to its default, unknown keys are preserved, and `_v` is upgraded through the
 * migration chain (or kept as is when it is newer than this app understands).
 */
export function parseProps(spec: BlockSpec, raw: unknown): BlockProps {
  const source: BlockProps = isRecord(raw) ? { ...raw } : {}
  const current = currentVersion(spec)
  let version =
    typeof source._v === 'number' && Number.isInteger(source._v) && source._v >= 1 ? source._v : 1
  let working = source
  if (version < current) {
    for (let v = version; v < current; v++) {
      const migrate = spec.migrations?.[v - 1]
      if (!migrate) continue
      try {
        const next = migrate({ ...working })
        if (isRecord(next)) working = next
      } catch {
        // A broken migration must not lose the block: keep the props as they were.
      }
    }
    version = current
  }
  const out: BlockProps = { ...working }
  for (const [key, coerce] of Object.entries(spec.coerce)) {
    const parsed = coerce(working[key])
    if (parsed.ok && parsed.value !== undefined) out[key] = parsed.value
    else if (key in spec.defaultProps) out[key] = structuredClone(spec.defaultProps[key])
    else delete out[key]
  }
  out._v = version
  return out
}

export interface NestCheck {
  ok: boolean
  reason?: 'parent-no-children' | 'child-not-allowed' | 'too-deep' | 'unknown-type'
}

export interface BlockRegistry {
  register(spec: BlockSpec): void
  get(type: string): BlockSpec | undefined
  list(): BlockSpec[]
  has(type: string): boolean
  /** After this, only namespaced plugin types can be added; built-ins cannot be replaced. */
  freeze(): void
  readonly frozen: boolean
  checkNest(
    parentType: string | null,
    childType: string,
    depth: number,
    maxDepth?: number,
  ): NestCheck
  canNest(parentType: string | null, childType: string, depth: number, maxDepth?: number): boolean
}

/**
 * Create an isolated registry. Production code uses the shared one from `index.ts`;
 * tests create their own so they cannot leak registrations into each other.
 */
export function createRegistry(): BlockRegistry {
  const specs = new Map<string, BlockSpec>()
  let frozen = false

  const registry: BlockRegistry = {
    register(spec) {
      if (spec.type === UNSUPPORTED_TYPE) throw new Error(`"${UNSUPPORTED_TYPE}" is reserved`)
      if (specs.has(spec.type)) throw new Error(`block type already registered: ${spec.type}`)
      // Plugins register under a namespaced name; plain names belong to built-ins (BLK-003.2).
      if (frozen && !PLUGIN_TYPE_RE.test(spec.type)) {
        throw new Error(
          `registry is frozen: only plugin:<namespace>/<name> types can be added (${spec.type})`,
        )
      }
      if (!frozen && spec.type.startsWith('plugin:') && !PLUGIN_TYPE_RE.test(spec.type)) {
        throw new Error(`invalid plugin block type name: ${spec.type}`)
      }
      specs.set(spec.type, spec)
    },
    get: (type) => specs.get(type),
    list: () => [...specs.values()],
    has: (type) => specs.has(type),
    freeze() {
      frozen = true
    },
    get frozen() {
      return frozen
    },
    checkNest(parentType, childType, depth, maxDepth = DEFAULT_MAX_DEPTH) {
      const cap = Math.max(MIN_MAX_DEPTH, Math.min(maxDepth, DEFAULT_MAX_DEPTH))
      // depth is the 0 based level the child would sit at: top level blocks are depth 0.
      if (depth >= cap) return { ok: false, reason: 'too-deep' }
      if (parentType === null) return { ok: true }
      const parent = specs.get(parentType)
      // Unregistered parents are `unsupported` blocks: they keep whatever children they had.
      if (!parent) return { ok: true }
      if (!parent.allowsChildren) return { ok: false, reason: 'parent-no-children' }
      if (parent.allowedChildren && !parent.allowedChildren.includes(childType)) {
        return { ok: false, reason: 'child-not-allowed' }
      }
      return { ok: true }
    },
    canNest(parentType, childType, depth, maxDepth) {
      return registry.checkNest(parentType, childType, depth, maxDepth).ok
    },
  }
  return registry
}
