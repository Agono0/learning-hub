/**
 * Learning HUB — Ambient focus scene document model (AMB-001.1).
 *
 * A Scene bundles everything about the ambient screen: background, particle
 * overlays, mixer state, timer preset, widgets layout reference and a theme
 * reference. This module holds the zod schemas and validators; storage and
 * sync land with the scenes table (AMB-001.2) in a later slice.
 *
 * Validation rules (AMB-001 acceptance):
 * - The serialized document must fit in 64 KB (`SCENE_MAX_BYTES`) so a scene
 *   can be shared as a string and synced cheaply.
 * - Assets are referenced by content hash, never by URL, so shared scenes
 *   cannot silently pull remote content.
 * - Unknown versions are rejected, never coerced.
 */
import { z } from 'zod'
import { MIXER_LIMITS } from '../audio/mixer'
import { soundIds } from '../audio/generators'

/** Current scene document version. */
export const SCENE_VERSION = 1 as const

/** Serialized size cap (AMB-001 acceptance). */
export const SCENE_MAX_BYTES = 64 * 1024

const volume01 = z.number().min(0).max(1)

/** Color/gradient stop for gradient and mesh backgrounds. */
const gradientStopSchema = z.object({
  /** CSS color in any sRGB notation. */
  color: z.string().max(32),
  /** Stop position 0..1. */
  at: volume01,
})

export const backgroundSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('color'), value: z.string().max(32) }),
  z.object({
    kind: z.literal('gradient'),
    angleDeg: z.number().min(0).max(360).default(180),
    stops: z.array(gradientStopSchema).min(2).max(8),
  }),
  z.object({
    kind: z.literal('mesh'),
    /** Blurred blobs; each is a gradient stop plus a position and radius. */
    blobs: z
      .array(
        gradientStopSchema.extend({
          x: volume01,
          y: volume01,
          radius: volume01,
        }),
      )
      .min(2)
      .max(8),
  }),
  z.object({
    kind: z.literal('image'),
    /** Content hash of the bundled or imported asset (never a URL). */
    assetHash: z.string().regex(/^[a-f0-9]{64}$/),
    /** Extra dim applied over the image, for text contrast. */
    dim: volume01.default(0),
    blur: z.number().min(0).max(40).default(0),
  }),
  z.object({
    kind: z.literal('generated'),
    /** One of the procedural background presets (AMB-951); the registry bounds their parameters. */
    preset: z.enum(['drifting-gradient', 'aurora', 'star-field', 'soft-grid', 'paper-grain']),
    /** Deterministic seed so the generated background restores identically. */
    seed: z.number().int().nonnegative(),
    /** Bounded parameters only; a preset never exposes code as a parameter (AMB-951 rule 1). */
    params: z
      .object({
        speed: volume01.optional(),
        intensity: volume01.optional(),
        hueShift: z.number().min(-180).max(180).optional(),
      })
      .optional(),
  }),
  z.object({
    kind: z.literal('video'),
    assetHash: z.string().regex(/^[a-f0-9]{64}$/),
    loop: z.literal(true),
    posterHash: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.object({
    kind: z.literal('embed'),
    provider: z.literal('youtube'),
    /** Only the video id is stored, never a URL (AMB-011 acceptance). */
    videoId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
    /** Still image used when the stream is unavailable. */
    fallbackHash: z.string().regex(/^[a-f0-9]{64}$/),
  }),
])
export type SceneBackground = z.infer<typeof backgroundSchema>

export const overlaySchema = z.object({
  kind: z.enum(['rain', 'snow', 'stars', 'fireflies', 'dust', 'leaves']),
  intensity: volume01,
  /** Lateral drift -1..1; omitted means still air. */
  wind: z.number().min(-1).max(1).optional(),
})
export type SceneOverlay = z.infer<typeof overlaySchema>

const channelSchema = z.object({
  sound: z.string().refine((s) => soundIds().includes(s), { message: 'unknown sound id' }),
  volume: volume01,
  on: z.boolean(),
  pan: z.number().min(-1).max(1).optional(),
  seed: z.number().int().nonnegative().optional(),
})

export const timerPresetSchema = z.object({
  /** Preset id or `custom`; `flow` has no end. */
  kind: z.enum(['pomodoro-25-5', 'extended-50-10', 'deep-90-20', 'custom', 'flow']),
  /** Minutes, 1..240 (AMB-030 acceptance). Required unless kind is flow. */
  focusMinutes: z.number().min(1).max(240).optional(),
  /** Break minutes, 1..60. */
  breakMinutes: z.number().min(1).max(60).optional(),
  /** Display style; assistive text is always available (AMB-030). */
  display: z.enum(['digital', 'analog', 'ring', 'minimal', 'hidden-until-end']).default('digital'),
})

export const sceneSchema = z.object({
  v: z.literal(SCENE_VERSION),
  /** Stable id (nanoid/ulid from the caller). */
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  background: backgroundSchema,
  overlays: z.array(overlaySchema).max(4).default([]),
  mixer: z.object({
    channels: z.array(channelSchema).max(MIXER_LIMITS.maxChannels),
    masterVolume: volume01.max(MIXER_LIMITS.masterGainCap),
    duckingEnabled: z.boolean().default(true),
  }),
  timer: timerPresetSchema,
  /** Reference to the widgets layout document (surface type `scene`). */
  layoutRef: z.string().max(128).optional(),
  /** Theme reference (bundle 4 owns theme documents). */
  themeRef: z.string().max(128).optional(),
  tags: z.array(z.string().max(40)).max(12).default([]),
  /** License note for bundled assets; original or CC0 only (AMB-010). */
  license: z.string().max(200).default('original'),
})
export type Scene = z.infer<typeof sceneSchema>

export interface SceneValidation {
  ok: boolean
  errors: string[]
  scene?: Scene
}

/**
 * Validates a parsed scene document: schema, timer coherence and size cap.
 * Returns errors as strings instead of throwing so import UI can list them.
 */
export function validateScene(input: unknown): SceneValidation {
  const errors: string[] = []
  // Size cap first, on the raw incoming payload: the cap protects sync and
  // sharing from oversized documents, so it applies before any parsing.
  const rawBytes = new TextEncoder().encode(JSON.stringify(input)).length
  if (rawBytes > SCENE_MAX_BYTES) {
    return { ok: false, errors: [`scene exceeds ${SCENE_MAX_BYTES} bytes (${rawBytes})`] }
  }
  const parsed = sceneSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    }
  }
  const scene = parsed.data
  if (scene.timer.kind === 'custom' && scene.timer.focusMinutes === undefined) {
    errors.push('timer.focusMinutes: required for custom presets')
  }
  if (scene.timer.kind !== 'custom' && scene.timer.focusMinutes !== undefined) {
    // Named presets carry fixed durations; reject overrides that would
    // silently drift from the preset the user picked.
    errors.push('timer.focusMinutes: only custom presets may set durations')
  }
  return errors.length ? { ok: false, errors } : { ok: true, errors: [], scene }
}

/** UTF-8 serialized size in bytes (what the 64 KB cap applies to). */
export function sceneSizeBytes(scene: Scene): number {
  return new TextEncoder().encode(JSON.stringify(scene)).length
}

/**
 * Minimal starting scene: dark gradient, no overlays, empty mixer, 25/5
 * pomodoro. Used as the factory default and in tests.
 */
export function createDefaultScene(id: string, name: string): Scene {
  return {
    v: SCENE_VERSION,
    id,
    name,
    background: {
      kind: 'gradient',
      angleDeg: 180,
      stops: [
        { color: '#0f172a', at: 0 },
        { color: '#1e293b', at: 1 },
      ],
    },
    overlays: [],
    mixer: { channels: [], masterVolume: 0, duckingEnabled: true },
    timer: { kind: 'pomodoro-25-5', display: 'digital' },
    tags: [],
    license: 'original',
  }
}
