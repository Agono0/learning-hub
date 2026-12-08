import { normalizeForSearch } from '../i18n/normalize'

/**
 * Dual Coding Theory Engine (Allan Paivio 1971, 1986; Clark & Paivio 1991; Mayer 2001).
 *
 * Information processed through both the verbal subsystem (linguistic, propositional)
 * and the non-verbal subsystem (imagistic, spatial, sensory) forms two independent
 * memory traces.
 *
 * Retrieval probability model:
 *   P(retrieval) = 1 - (1 - R_v) * (1 - R_img)
 *   P(forgetting) = (1 - R_v) * (1 - R_img)
 *
 * Even with modest retention in each channel (e.g. 70% each), the dual-coded retention
 * probability reaches 1 - (0.30 * 0.30) = 91%, delivering a 2.3x reduction in forgetting.
 */

/** The four ways a card's non-verbal trace is anchored. */
export type DualCodingModality =
  | 'sketch_diagram'
  | 'spatial_map'
  | 'sensory_metaphor'
  | 'concrete_exemplar'

const MODALITIES: readonly DualCodingModality[] = [
  'sketch_diagram',
  'spatial_map',
  'sensory_metaphor',
  'concrete_exemplar',
]

/** One validation problem: the field, and what is wrong with it. */
export interface DualCodingIssue {
  path: (string | number)[]
  message: string
}

export type DualCodingParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: DualCodingIssue[] } }

/** A dual-coded memory unit: the verbal statement, and the image that anchors it. */
export interface DualCodeItem {
  id: string
  cardId?: number
  verbalText: string
  visualAnchor: string
  modality: DualCodingModality
  spatialCoordinates?: { x: number; y: number; z?: number }
  /** Probability of verbal retrieval, 0..1. Filled with 0.7 when the field is absent. */
  verbalRetention: number
  /** Probability of imagery retrieval, 0..1. Filled with 0.75 when the field is absent. */
  visualRetention: number
  createdAt?: string
}

/** The engine's verdict on one item. */
export interface DualCodingAnalysis {
  cardId?: number
  isDualCoded: boolean
  verbalRetention: number
  visualRetention: number
  compositeRetention: number
  forgettingReductionFactor: number
  recommendedModality: DualCodingModality
  visualPromptSuggestion: string
}

/** The pair every caller uses, kept from the schemas this module exports. */
export interface DualCodingSchema<T> {
  readonly options?: readonly string[]
  parse(raw: unknown): T
  safeParse(raw: unknown): DualCodingParseResult<T>
}

const VERBAL_RETENTION_DEFAULT = 0.7
const VISUAL_RETENTION_DEFAULT = 0.75

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function nonEmptyString(value: unknown, path: (string | number)[]): DualCodingIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < 1) return [{ path, message: 'String must contain at least 1 character(s)' }]
  return []
}

function unitNumber(value: unknown, path: (string | number)[]): DualCodingIssue[] {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return [{ path, message: 'Expected a finite number' }]
  }
  if (value < 0) return [{ path, message: 'Number must be greater than or equal to 0' }]
  if (value > 1) return [{ path, message: 'Number must be less than or equal to 1' }]
  return []
}

function positiveInt(value: unknown, path: (string | number)[]): DualCodingIssue[] {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return [{ path, message: 'Expected a finite number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (value <= 0) return [{ path, message: 'Number must be greater than 0' }]
  return []
}

function isModality(value: unknown): value is DualCodingModality {
  return typeof value === 'string' && (MODALITIES as readonly string[]).includes(value)
}

/** UTC ISO 8601, the shape `z.string().datetime()` accepts without an offset option. */
const UTC_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/

function coordinatesOf(
  raw: unknown,
): { data: { x: number; y: number; z?: number } } | { issues: DualCodingIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: ['spatialCoordinates'], message: 'Expected an object' }] }
  }
  const issues: DualCodingIssue[] = []
  for (const axis of ['x', 'y'] as const) {
    const value = raw[axis]
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      issues.push({ path: ['spatialCoordinates', axis], message: 'Expected a finite number' })
    }
  }
  const depth = raw.z
  if (depth !== undefined && (typeof depth !== 'number' || !Number.isFinite(depth))) {
    issues.push({ path: ['spatialCoordinates', 'z'], message: 'Expected a finite number' })
  }
  if (issues.length > 0) return { issues }
  const data: { x: number; y: number; z?: number } = {
    x: raw.x as number,
    y: raw.y as number,
  }
  if (typeof depth === 'number') data.z = depth
  return { data }
}

function validateDualCodeItem(raw: unknown): DualCodingParseResult<DualCodeItem> {
  if (!isPlainObject(raw)) {
    return { success: false, error: { issues: [{ path: [], message: 'Expected an object' }] } }
  }
  const issues: DualCodingIssue[] = []
  issues.push(...nonEmptyString(raw.id, ['id']))
  if (raw.cardId !== undefined) issues.push(...positiveInt(raw.cardId, ['cardId']))
  issues.push(...nonEmptyString(raw.verbalText, ['verbalText']))
  issues.push(...nonEmptyString(raw.visualAnchor, ['visualAnchor']))
  if (!isModality(raw.modality)) {
    issues.push({
      path: ['modality'],
      message: `Invalid enum value. Expected one of ${MODALITIES.join(' | ')}`,
    })
  }
  let coordinates: { x: number; y: number; z?: number } | undefined
  if (raw.spatialCoordinates !== undefined) {
    const parsed = coordinatesOf(raw.spatialCoordinates)
    if ('issues' in parsed) issues.push(...parsed.issues)
    else coordinates = parsed.data
  }
  const verbalRetention =
    raw.verbalRetention === undefined ? VERBAL_RETENTION_DEFAULT : raw.verbalRetention
  const visualRetention =
    raw.visualRetention === undefined ? VISUAL_RETENTION_DEFAULT : raw.visualRetention
  issues.push(...unitNumber(verbalRetention, ['verbalRetention']))
  issues.push(...unitNumber(visualRetention, ['visualRetention']))
  if (raw.createdAt !== undefined) {
    if (typeof raw.createdAt !== 'string' || !UTC_DATETIME.test(raw.createdAt)) {
      issues.push({ path: ['createdAt'], message: 'Invalid datetime' })
    }
  }
  if (issues.length > 0) return { success: false, error: { issues } }
  const data: DualCodeItem = {
    id: raw.id as string,
    verbalText: raw.verbalText as string,
    visualAnchor: raw.visualAnchor as string,
    modality: raw.modality as DualCodingModality,
    verbalRetention: verbalRetention as number,
    visualRetention: visualRetention as number,
  }
  if (raw.cardId !== undefined) data.cardId = raw.cardId as number
  if (coordinates !== undefined) data.spatialCoordinates = coordinates
  if (raw.createdAt !== undefined) data.createdAt = raw.createdAt as string
  return { success: true, data }
}

function validateDualCodingAnalysis(raw: unknown): DualCodingParseResult<DualCodingAnalysis> {
  if (!isPlainObject(raw)) {
    return { success: false, error: { issues: [{ path: [], message: 'Expected an object' }] } }
  }
  const issues: DualCodingIssue[] = []
  if (raw.cardId !== undefined) issues.push(...positiveInt(raw.cardId, ['cardId']))
  if (typeof raw.isDualCoded !== 'boolean') {
    issues.push({ path: ['isDualCoded'], message: 'Expected a boolean' })
  }
  issues.push(...unitNumber(raw.verbalRetention, ['verbalRetention']))
  issues.push(...unitNumber(raw.visualRetention, ['visualRetention']))
  issues.push(...unitNumber(raw.compositeRetention, ['compositeRetention']))
  if (typeof raw.forgettingReductionFactor !== 'number' || !Number.isFinite(raw.forgettingReductionFactor)) {
    issues.push({ path: ['forgettingReductionFactor'], message: 'Expected a finite number' })
  } else if (raw.forgettingReductionFactor <= 0) {
    issues.push({
      path: ['forgettingReductionFactor'],
      message: 'Number must be greater than 0',
    })
  }
  if (!isModality(raw.recommendedModality)) {
    issues.push({
      path: ['recommendedModality'],
      message: `Invalid enum value. Expected one of ${MODALITIES.join(' | ')}`,
    })
  }
  if (typeof raw.visualPromptSuggestion !== 'string') {
    issues.push({ path: ['visualPromptSuggestion'], message: 'Expected a string' })
  }
  if (issues.length > 0) return { success: false, error: { issues } }
  const data: DualCodingAnalysis = {
    isDualCoded: raw.isDualCoded as boolean,
    verbalRetention: raw.verbalRetention as number,
    visualRetention: raw.visualRetention as number,
    compositeRetention: raw.compositeRetention as number,
    forgettingReductionFactor: raw.forgettingReductionFactor as number,
    recommendedModality: raw.recommendedModality as DualCodingModality,
    visualPromptSuggestion: raw.visualPromptSuggestion as string,
  }
  if (raw.cardId !== undefined) data.cardId = raw.cardId as number
  return { success: true, data }
}

function schemaOf<T>(validate: (raw: unknown) => DualCodingParseResult<T>): DualCodingSchema<T> {
  return {
    parse(raw: unknown): T {
      const result = validate(raw)
      if (!result.success) {
        const detail = result.error.issues
          .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
          .join('; ')
        throw new Error(detail)
      }
      return result.data
    },
    safeParse: validate,
  }
}

export const dualCodingModalitySchema: DualCodingSchema<DualCodingModality> = {
  options: MODALITIES,
  parse(raw: unknown): DualCodingModality {
    if (!isModality(raw)) {
      throw new Error(`Invalid enum value. Expected one of ${MODALITIES.join(' | ')}`)
    }
    return raw
  },
  safeParse(raw: unknown): DualCodingParseResult<DualCodingModality> {
    return isModality(raw)
      ? { success: true, data: raw }
      : {
          success: false,
          error: {
            issues: [{ path: [], message: `Invalid enum value. Expected one of ${MODALITIES.join(' | ')}` }],
          },
        }
  },
}

export const dualCodeItemSchema = schemaOf(validateDualCodeItem)

export const dualCodingAnalysisSchema = schemaOf(validateDualCodingAnalysis)

/**
 * Calculates dual-coded composite retention and forgetting reduction.
 *
 * @param verbalRetention - probability of verbal retrieval (0 to 1)
 * @param visualRetention - probability of visual imagery retrieval (0 to 1)
 * @returns Composite probability of retrieving through either channel
 */
export function calculateDualCodingRetention(
  verbalRetention: number,
  visualRetention: number,
): {
  compositeRetention: number
  singleChannelForgetting: number
  dualChannelForgetting: number
  reductionFactor: number
} {
  const v = Math.min(1, Math.max(0, verbalRetention))
  const img = Math.min(1, Math.max(0, visualRetention))

  const singleForget = 1 - v
  const dualForget = Math.max(0.001, (1 - v) * (1 - img))
  const composite = 1 - dualForget
  const reductionFactor = singleForget > 0 ? singleForget / dualForget : 1

  return {
    compositeRetention: Math.round(composite * 1000) / 1000,
    singleChannelForgetting: Math.round(singleForget * 1000) / 1000,
    dualChannelForgetting: Math.round(dualForget * 1000) / 1000,
    reductionFactor: Math.round(reductionFactor * 100) / 100,
  }
}

/** A keyword matches a token at its start (plurals and endings pass) or, when `exact`, as a whole token. */
interface Keyword {
  words: string[]
  exact?: boolean
}
const kw = (phrase: string, exact = false): Keyword => ({ words: phrase.split(' '), exact })

const DIAGRAM_KEYWORDS: Keyword[] = [
  ...['process', 'step', 'cycle', 'phase', 'flow'].map((w) => kw(w)),
  kw('then', true),
  // Arabic: process, step, cycle, phase, flow (normalized form, see normalizeForSearch).
  ...['عمليه', 'خطو', 'دوره', 'مرحل', 'مراحل', 'تدفق'].map((w) => kw(w)),
  kw('ثم', true),
]
const MAP_KEYWORDS: Keyword[] = [
  kw('versus'),
  kw('vs', true),
  kw('category'),
  kw('categories'),
  kw('types of', true),
  kw('difference'),
  kw('consists of', true),
  // Arabic: versus, category, types, difference, consists.
  ...['مقابل', 'تصنيف', 'فئ', 'انواع', 'الفرق', 'فروق', 'يتكون', 'تتكون'].map((w) => kw(w)),
]
const METAPHOR_KEYWORDS: Keyword[] = [
  ...['theorem', 'proof', 'abstract', 'axiom', 'rule', 'principle'].map((w) => kw(w)),
  // Arabic: theory or theorem, proof, abstract, axiom, rule, principle.
  ...['نظريه', 'برهان', 'اثبات', 'مجرد', 'بديهي', 'قاعد', 'مبدا', 'مباد'].map((w) => kw(w)),
]

/** Arabic one-letter prefixes and the article, dropped before matching ("والعملية" to "عمليه"). */
function stripArabicPrefix(token: string): string {
  if (!/^\p{Script=Arabic}/u.test(token)) return token
  if (/^[وفبل]?ال./u.test(token)) return token.replace(/^[وفبل]?ال/u, '')
  return token.length > 3 ? token.replace(/^[وفب]/u, '') : token
}

function tokensOf(text: string): string[] {
  return normalizeForSearch(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

function hasKeyword(tokens: readonly string[], list: readonly Keyword[]): boolean {
  const stripped = tokens.map(stripArabicPrefix)
  return list.some((k) => {
    for (let i = 0; i + k.words.length <= tokens.length; i++) {
      const ok = k.words.every((w, j) => {
        const raw = tokens[i + j] as string
        const alt = stripped[i + j] as string
        return k.exact || k.words.length > 1
          ? raw === w || alt === w
          : raw.startsWith(w) || alt.startsWith(w)
      })
      if (ok) return true
    }
    return false
  })
}

/**
 * Heuristically inspects card text and determines the ideal non-verbal modality
 * and actionable prompt to turn text-only content into a dual-coded memory unit.
 *
 * Keywords match at the start of a word, not anywhere inside it, so "then" no longer fires
 * inside "authentic" and "vs" no longer fires inside "canvas". Plural and inflected forms
 * still match ("steps", "processes", "categories"). Arabic keywords are matched after the
 * search normalizer, with the article and one-letter prefixes dropped. First group wins.
 */
export function recommendDualCodingPrompt(text: string): {
  modality: DualCodingModality
  suggestion: string
} {
  const tokens = tokensOf(text)

  // Process / flow / step keywords -> sketch diagram
  if (hasKeyword(tokens, DIAGRAM_KEYWORDS)) {
    return {
      modality: 'sketch_diagram',
      suggestion:
        'Draw a 3-stage flow diagram with directional arrows connecting the sequential transformations.',
    }
  }

  // Hierarchy / relationship / categorization -> spatial map
  if (hasKeyword(tokens, MAP_KEYWORDS)) {
    return {
      modality: 'spatial_map',
      suggestion:
        'Sketch a 2x2 matrix or hierarchical branch diagram comparing the contrasting attributes spatially.',
    }
  }

  // Abstract / mathematical / logical rules -> sensory metaphor
  if (hasKeyword(tokens, METAPHOR_KEYWORDS)) {
    return {
      modality: 'sensory_metaphor',
      suggestion:
        'Ground this abstract rule in a tangible physical metaphor (e.g. a balance scale, water reservoir, or spring).',
    }
  }

  // Concrete facts / definitions -> concrete exemplar
  return {
    modality: 'concrete_exemplar',
    suggestion:
      'Pair this definition with a concrete real-world photograph, icon, or specific historical example.',
  }
}

/**
 * Analyzes whether an item is currently dual-coded and produces a quantitative evaluation.
 */
export function analyzeDualCoding(params: {
  cardId?: number
  text: string
  hasImage?: boolean
  hasDiagram?: boolean
  verbalRetention?: number
  visualRetention?: number
}): DualCodingAnalysis {
  const isDualCoded = Boolean(params.hasImage || params.hasDiagram)
  const v = params.verbalRetention ?? 0.7
  const img = isDualCoded ? (params.visualRetention ?? 0.8) : 0

  const { compositeRetention, reductionFactor } = calculateDualCodingRetention(v, img)
  const rec = recommendDualCodingPrompt(params.text)

  return {
    cardId: params.cardId,
    isDualCoded,
    verbalRetention: v,
    visualRetention: img,
    compositeRetention,
    forgettingReductionFactor: reductionFactor,
    recommendedModality: rec.modality,
    visualPromptSuggestion: rec.suggestion,
  }
}
