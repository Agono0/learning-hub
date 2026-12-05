/**
 * Resolve the teaching config for one session — and record which layer set each field.
 *
 * Precedence, lowest first: default ← system ← course ← profile ← override.
 *
 * Why that order: the system a course names is a starting point the course may refine, so the
 * course's own overrides sit above it. The learner's profile sits above the course because the
 * learner's needs are the point of it — a course may not put an ADHD learner through a 55-minute
 * block, and that is not a preference a course gets to hold — and the learner's explicit choice for
 * that course sits above everything, because it is the only layer that is unambiguously theirs.
 *
 * (Per-deck switches such as `delayed_feedback` are not layers here: they are older, they are
 * per-deck rather than per-course, and the review route keeps honouring them directly. Making them
 * a layer would let a course silently override a deck's own feedback choice.)
 *
 * Provenance is not decoration. It is what lets a screen say "20 cards, because your profile"
 * instead of "20 cards", and what makes two courses provably different: two resolved configs differ
 * field by field, with the layer named, before a single card is served.
 *
 * Pure: no database, no clock. The caller reads the rows and passes them in.
 */
import type { TeachingSystem } from './registry'
import {
  DEFAULT_TEACHING_CONFIG,
  TEACHING_CONFIG_FIELDS,
  type ResolvedTeachingConfig,
  type TeachingConfig,
  type TeachingConfigPatch,
  type TeachingLayer,
} from './types'

export interface TeachingResolutionInput {
  /** The system the course named. An unknown id is reported, never guessed or silently ignored. */
  systemId?: string | null
  /** The system record for `systemId`, looked up by the caller so this stays pure. */
  system?: TeachingSystem | null
  /** The course's own field overrides, above its system. */
  course?: { title?: string | null; patch?: TeachingConfigPatch | null } | null
  /** The learner profile's adaptations for this course. */
  profile?: { label?: string | null; patch?: TeachingConfigPatch | null } | null
  /** The learner's explicit choice for this course — the highest layer. */
  override?: { patch?: TeachingConfigPatch | null } | null
}

export interface TeachingResolution {
  /** The system the course named, or null for the app default. */
  systemId: string | null
  systemLabel: string | null
  /** Every field with its value and the layer that set it. */
  config: ResolvedTeachingConfig
}

interface Layer {
  layer: TeachingLayer
  detail: string
  patch: TeachingConfigPatch
}

/** True when this patch sets the field at all — a patch that omits it leaves the lower layer alone. */
function sets(patch: TeachingConfigPatch, key: keyof TeachingConfig): boolean {
  return Object.prototype.hasOwnProperty.call(patch, key)
}

function isEmpty(patch: TeachingConfigPatch | null | undefined): boolean {
  return !patch || Object.keys(patch).length === 0
}

/** Build the layer stack, lowest precedence first. Empty patches are dropped, not applied. */
function layerStack(input: TeachingResolutionInput): Layer[] {
  const layers: Layer[] = []
  if (input.system) {
    layers.push({
      layer: 'system',
      detail: `the course's teaching system ("${input.system.label}")`,
      patch: input.system.config,
    })
  }
  if (!isEmpty(input.course?.patch)) {
    layers.push({
      layer: 'course',
      detail: input.course?.title ? `the course "${input.course.title}"` : 'this course',
      patch: input.course!.patch!,
    })
  }
  if (!isEmpty(input.profile?.patch)) {
    layers.push({
      layer: 'profile',
      detail: input.profile?.label
        ? `the learner profile (${input.profile.label})`
        : 'the learner profile',
      patch: input.profile!.patch!,
    })
  }
  if (!isEmpty(input.override?.patch)) {
    layers.push({
      layer: 'override',
      detail: 'the learner\u2019s own choice for this course',
      patch: input.override!.patch!,
    })
  }
  return layers
}

/**
 * Resolve the effective config. The app default is the floor; each layer that sets a field
 * replaces it and takes the credit. Nothing here clamps: the schema already bounded every patch,
 * and a layer that could not be validated never reached this function.
 */
export function resolveTeachingConfig(input: TeachingResolutionInput = {}): TeachingResolution {
  const layers = layerStack(input)
  const config = {} as ResolvedTeachingConfig
  for (const key of TEACHING_CONFIG_FIELDS) {
    let value = DEFAULT_TEACHING_CONFIG[key] as TeachingConfig[typeof key]
    let layer: TeachingLayer = 'default'
    let detail = 'the app default'
    for (const candidate of layers) {
      if (!sets(candidate.patch, key)) continue
      const next = candidate.patch[key] as TeachingConfig[typeof key]
      // A layer that sets a field to the value it already had changed nothing, so it does not take
      // the credit: provenance names the layer that actually moved this session, not every layer
      // that mentioned the field. That is what keeps "why is this 20 cards" answerable.
      if (next === value) continue
      value = next
      layer = candidate.layer
      detail = candidate.detail
    }
    // The cast keeps the mapped type honest: every field is filled exactly once, above.
    ;(config as Record<string, unknown>)[key] = { value, layer, detail }
  }
  return {
    systemId: input.system?.id ?? input.systemId ?? null,
    systemLabel: input.system?.label ?? null,
    config,
  }
}

/** The value of every field, without provenance — what the pipeline actually acts on. */
export function teachingConfigValues(resolution: TeachingResolution): TeachingConfig {
  const { config } = resolution
  // Written field by field so the compiler checks that every TeachingConfig field is read.
  return {
    order: config.order.value,
    sessionLimit: config.sessionLimit.value,
    recognitionAllowed: config.recognitionAllowed.value,
    newItemPolicy: config.newItemPolicy.value,
    newItemsPerSession: config.newItemsPerSession.value,
    targetAccuracy: config.targetAccuracy.value,
  }
}

const FIELD_WORDS: Record<keyof TeachingConfig, string> = {
  order: 'session order',
  sessionLimit: 'session limit',
  recognitionAllowed: 'multiple-choice cards',
  newItemPolicy: 'new-card policy',
  newItemsPerSession: 'new cards per session',
  targetAccuracy: 'target accuracy',
}

/**
 * One line per field that a layer set: "session limit 20 — set by the learner profile (ADHD-Friendly)".
 * Fields left at the app default are omitted, so the lines say what is unusual about this session.
 */
export function describeResolution(resolution: TeachingResolution): string[] {
  const lines: string[] = []
  for (const key of TEACHING_CONFIG_FIELDS) {
    const entry = resolution.config[key]
    if (entry.layer === 'default') continue
    lines.push(`${FIELD_WORDS[key]} ${String(entry.value)} — set by ${entry.detail}`)
  }
  return lines
}

/** True when any layer above the app default set anything — the session is not the plain queue. */
export function isAdapted(resolution: TeachingResolution): boolean {
  return TEACHING_CONFIG_FIELDS.some((key) => resolution.config[key].layer !== 'default')
}
