/**
 * Schemas for `toulmin-engine` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */

export const TOULMIN_NODE_TYPES = [
  'claim', // The central assertion or conclusion
  'ground', // Empirical data, observational evidence, measurements
  'warrant', // Inferential rule / bridge legitimizing movement from ground to claim
  'backing', // Secondary theoretical or empirical support validating the warrant
  'qualifier', // Degree of force / modal certainty ('necessarily', 'probably', 'ceteris paribus')
  'rebuttal', // Boundary exceptions, defeaters, counter-conditions where warrant fails
] as const

export type ToulminNodeType = (typeof TOULMIN_NODE_TYPES)[number]

export const TOULMIN_RELATIONS = [
  'supports', // Ground supports Claim
  'warrants', // Warrant connects Ground to Claim
  'backs', // Backing strengthens Warrant
  'qualifies', // Qualifier limits Claim
  'rebuts', // Rebuttal challenges Claim or Warrant
] as const

export type ToulminRelation = (typeof TOULMIN_RELATIONS)[number]

export const TOULMIN_AUTHOR_ROLES = ['thesis', 'antithesis', 'learner', 'neutral'] as const

export type ToulminAuthorRole = (typeof TOULMIN_AUTHOR_ROLES)[number]

export interface ToulminNode {
  id: string
  type: ToulminNodeType
  text: string
  authorRole: ToulminAuthorRole
  confidence: number
  verified: boolean
  metadata?: Record<string, unknown>
}

export interface ToulminEdge {
  id: string
  /** Source node id. */
  source: string
  /** Target node id. */
  target: string
  relation: ToulminRelation
  strength: number
}

export interface ToulminArgumentGraph {
  id: string
  topic: string
  primaryClaimId: string
  nodes: ToulminNode[]
  edges: ToulminEdge[]
  createdAt?: string
}

// ─── 2. Expanded 12-Fallacy Cognitive Taxonomy ─────────────────────────────

export const EXPANDED_FALLACIES = [
  // Original 6
  'straw_man',
  'ad_hominem',
  'false_dichotomy',
  'circular_reasoning',
  'appeal_to_authority',
  'slippery_slope',
  // Advanced 6
  'post_hoc_ergo_propter_hoc', // Confusing temporal sequence with causation
  'equivocation', // Semantic shift of a crucial term
  'red_herring', // Distraction by tangential irrelevance
  'tu_quoque', // Deflecting via opponent hypocrisy ("you too")
  'no_true_scotsman', // Ad-hoc purity qualification to dodge counterexample
  'hasty_generalization', // Drawing universal conclusions from insufficient sample
] as const

export type ExpandedFallacy = (typeof EXPANDED_FALLACIES)[number]

export const LAKATOS_TACTICS = [
  'monster_barring', // Redefining definitions to exclude the counterexample as an illegitimate monster
  'exception_incorporation', // Narrowing the conjecture's boundary domain to explicitly exclude the exception
  'lemma_incorporation', // Unpacking the hidden lemma presupposed by the proof and embedding it into the theorem
  'heuristic_surrender', // Abandoning the conjecture entirely in light of a lethal global counterexample
] as const

export type LakatosTactic = (typeof LAKATOS_TACTICS)[number]

// ─── 3. Validation ─────────────────────────────────────────────────────────

export type ToulminPath = (string | number)[]

/** One validation problem, shaped like a zod issue so callers keep rendering paths. */
export interface ToulminIssue {
  path: ToulminPath
  message: string
}

const DEFAULT_AUTHOR_ROLE: ToulminAuthorRole = 'neutral'
const DEFAULT_CONFIDENCE = 0.8
const DEFAULT_STRENGTH = 1

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string => {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  if (typeof v === 'number' && !Number.isFinite(v)) return String(v)
  return typeof v
}

const expected = (kind: string, v: unknown): string =>
  `Invalid input: expected ${kind}, received ${describe(v)}`

const optionMessage = (options: readonly string[]): string =>
  `Invalid option: expected one of ${options.map((o) => `"${o}"`).join('|')}`

function readString(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
  minLength = 0,
): string | undefined {
  if (typeof raw !== 'string') {
    issues.push({ path, message: expected('string', raw) })
    return undefined
  }
  if (raw.length < minLength) {
    issues.push({ path, message: `Too small: expected string to have >=${minLength} characters` })
    return undefined
  }
  return raw
}

function readNumber(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
  min?: number,
  max?: number,
): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    issues.push({ path, message: expected('number', raw) })
    return undefined
  }
  if (min !== undefined && raw < min) {
    issues.push({ path, message: `Too small: expected number to be >=${min}` })
    return undefined
  }
  if (max !== undefined && raw > max) {
    issues.push({ path, message: `Too big: expected number to be <=${max}` })
    return undefined
  }
  return raw
}

function readBoolean(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
): boolean | undefined {
  if (typeof raw !== 'boolean') {
    issues.push({ path, message: expected('boolean', raw) })
    return undefined
  }
  return raw
}

function readEnum<T extends string>(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
  options: readonly T[],
): T | undefined {
  if (typeof raw !== 'string' || !(options as readonly string[]).includes(raw)) {
    issues.push({ path, message: optionMessage(options) })
    return undefined
  }
  return raw as T
}

function readRecord(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
): Record<string, unknown> | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('record', raw) })
    return undefined
  }
  return { ...raw }
}

function readArray(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
): unknown[] | undefined {
  if (!Array.isArray(raw)) {
    issues.push({ path, message: expected('array', raw) })
    return undefined
  }
  return raw
}

/** One node. `authorRole`, `confidence` and `verified` keep their schema defaults. */
function readNode(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
): ToulminNode | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readString(raw.id, [...path, 'id'], issues, 1)
  const type = readEnum(raw.type, [...path, 'type'], issues, TOULMIN_NODE_TYPES)
  const text = readString(raw.text, [...path, 'text'], issues, 1)
  const authorRole =
    raw.authorRole === undefined
      ? DEFAULT_AUTHOR_ROLE
      : readEnum(raw.authorRole, [...path, 'authorRole'], issues, TOULMIN_AUTHOR_ROLES)
  const confidence =
    raw.confidence === undefined
      ? DEFAULT_CONFIDENCE
      : readNumber(raw.confidence, [...path, 'confidence'], issues, 0, 1)
  const verified =
    raw.verified === undefined
      ? false
      : readBoolean(raw.verified, [...path, 'verified'], issues)
  const metadata =
    raw.metadata === undefined
      ? undefined
      : readRecord(raw.metadata, [...path, 'metadata'], issues)
  if (
    issues.length !== before ||
    id === undefined ||
    type === undefined ||
    text === undefined ||
    authorRole === undefined ||
    confidence === undefined ||
    verified === undefined
  ) {
    return undefined
  }
  const node: ToulminNode = { id, type, text, authorRole, confidence, verified }
  if (metadata !== undefined) node.metadata = metadata
  return node
}

/** One edge. `strength` keeps its schema default of 1. */
function readEdge(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
): ToulminEdge | undefined {
  if (!isPlainObject(raw)) {
    issues.push({ path, message: expected('object', raw) })
    return undefined
  }
  const before = issues.length
  const id = readString(raw.id, [...path, 'id'], issues, 1)
  const source = readString(raw.source, [...path, 'source'], issues, 1)
  const target = readString(raw.target, [...path, 'target'], issues, 1)
  const relation = readEnum(raw.relation, [...path, 'relation'], issues, TOULMIN_RELATIONS)
  const strength =
    raw.strength === undefined
      ? DEFAULT_STRENGTH
      : readNumber(raw.strength, [...path, 'strength'], issues, 0, 1)
  if (
    issues.length !== before ||
    id === undefined ||
    source === undefined ||
    target === undefined ||
    relation === undefined ||
    strength === undefined
  ) {
    return undefined
  }
  return { id, source, target, relation, strength }
}

function readList<T>(
  raw: unknown,
  path: ToulminPath,
  issues: ToulminIssue[],
  readItem: (item: unknown, itemPath: ToulminPath, issues: ToulminIssue[]) => T | undefined,
): T[] | undefined {
  const list = readArray(raw, path, issues)
  if (!list) return undefined
  const before = issues.length
  const out: T[] = []
  list.forEach((item, index) => {
    const value = readItem(item, [...path, index], issues)
    if (value !== undefined) out.push(value)
  })
  return issues.length === before ? out : undefined
}

/** Validate one argument-graph node. */
export function validateToulminNode(
  raw: unknown,
): { data: ToulminNode } | { issues: ToulminIssue[] } {
  const issues: ToulminIssue[] = []
  const node = readNode(raw, [], issues)
  return node ? { data: node } : { issues }
}

/** Validate one argument-graph edge. */
export function validateToulminEdge(
  raw: unknown,
): { data: ToulminEdge } | { issues: ToulminIssue[] } {
  const issues: ToulminIssue[] = []
  const edge = readEdge(raw, [], issues)
  return edge ? { data: edge } : { issues }
}

/**
 * Validate a whole graph. Was `toulminArgumentGraphSchema`; the objects were
 * never `.strict()`, so unknown keys are still dropped rather than rejected.
 */
export function validateToulminArgumentGraph(
  raw: unknown,
): { data: ToulminArgumentGraph } | { issues: ToulminIssue[] } {
  const issues: ToulminIssue[] = []
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: expected('object', raw) }] }
  }
  const before = issues.length
  const id = readString(raw.id, ['id'], issues, 1)
  const topic = readString(raw.topic, ['topic'], issues, 1)
  const primaryClaimId = readString(raw.primaryClaimId, ['primaryClaimId'], issues, 1)
  const nodes = readList(raw.nodes, ['nodes'], issues, readNode)
  const edges = readList(raw.edges, ['edges'], issues, readEdge)
  const createdAt =
    raw.createdAt === undefined ? undefined : readString(raw.createdAt, ['createdAt'], issues)
  if (
    issues.length !== before ||
    id === undefined ||
    topic === undefined ||
    primaryClaimId === undefined ||
    !nodes ||
    !edges
  ) {
    return { issues }
  }
  const graph: ToulminArgumentGraph = { id, topic, primaryClaimId, nodes, edges }
  if (createdAt !== undefined) graph.createdAt = createdAt
  return { data: graph }
}

/** Throwing form of `validateToulminArgumentGraph`. */
export function parseToulminArgumentGraph(raw: unknown): ToulminArgumentGraph {
  const result = validateToulminArgumentGraph(raw)
  if ('issues' in result) {
    const detail = result.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    throw new Error(`invalid Toulmin argument graph: ${detail}`)
  }
  return result.data
}
