/**
 * Differential oracle for the ambient scene validators.
 *
 * The zod schemas below are the ones `packages/core/src/ambient/scene.ts` used to export, kept
 * here verbatim as the reference implementation. The hand-written validators have to answer the
 * same thing for every input: same success, same data, same issue paths, same messages - because
 * `validateScene` turns those messages into the sentences the import UI lists. When the last zod
 * import leaves `packages/core/src`, this file and its schemas retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { MIXER_LIMITS } from '../src/audio/mixer'
import { soundIds } from '../src/audio/generators'
import {
  backgroundSchema,
  createDefaultScene,
  overlaySchema,
  sceneSchema,
  timerPresetSchema,
  validateScene,
} from '../src/ambient/scene'

const volume01 = z.number().min(0).max(1)

const gradientStopSchema = z.object({
  color: z.string().max(32),
  at: volume01,
})

const oracleBackground = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('color'), value: z.string().max(32) }),
  z.object({
    kind: z.literal('gradient'),
    angleDeg: z.number().min(0).max(360).default(180),
    stops: z.array(gradientStopSchema).min(2).max(8),
  }),
  z.object({
    kind: z.literal('mesh'),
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
    assetHash: z.string().regex(/^[a-f0-9]{64}$/),
    dim: volume01.default(0),
    blur: z.number().min(0).max(40).default(0),
  }),
  z.object({
    kind: z.literal('generated'),
    preset: z.enum(['drifting-gradient', 'aurora', 'star-field', 'soft-grid', 'paper-grain']),
    seed: z.number().int().nonnegative(),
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
    videoId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
    fallbackHash: z.string().regex(/^[a-f0-9]{64}$/),
  }),
])

const oracleOverlay = z.object({
  kind: z.enum(['rain', 'snow', 'stars', 'fireflies', 'dust', 'leaves']),
  intensity: volume01,
  wind: z.number().min(-1).max(1).optional(),
})

const oracleChannel = z.object({
  sound: z.string().refine((s) => soundIds().includes(s), { message: 'unknown sound id' }),
  volume: volume01,
  on: z.boolean(),
  pan: z.number().min(-1).max(1).optional(),
  seed: z.number().int().nonnegative().optional(),
})

const oracleTimerPreset = z.object({
  kind: z.enum(['pomodoro-25-5', 'extended-50-10', 'deep-90-20', 'custom', 'flow']),
  focusMinutes: z.number().min(1).max(240).optional(),
  breakMinutes: z.number().min(1).max(60).optional(),
  display: z.enum(['digital', 'analog', 'ring', 'minimal', 'hidden-until-end']).default('digital'),
})

const oracleScene = z.object({
  v: z.literal(1),
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(120),
  background: oracleBackground,
  overlays: z.array(oracleOverlay).max(4).default([]),
  mixer: z.object({
    channels: z.array(oracleChannel).max(MIXER_LIMITS.maxChannels),
    masterVolume: volume01.max(MIXER_LIMITS.masterGainCap),
    duckingEnabled: z.boolean().default(true),
  }),
  timer: oracleTimerPreset,
  layoutRef: z.string().max(128).optional(),
  themeRef: z.string().max(128).optional(),
  tags: z.array(z.string().max(40)).max(12).default([]),
  license: z.string().max(200).default('original'),
})

const hex = (c: string) => c.repeat(64).slice(0, 64)

const SOUND = soundIds()[0]

const defaultScene = createDefaultScene('scene-1', 'Evening')

const BACKGROUND_CASES: { label: string; input: unknown }[] = [
  { label: 'color', input: { kind: 'color', value: '#0f172a' } },
  { label: 'color too long', input: { kind: 'color', value: 'x'.repeat(33) } },
  { label: 'color missing value', input: { kind: 'color' } },
  {
    label: 'gradient with defaults',
    input: {
      kind: 'gradient',
      stops: [
        { color: '#fff', at: 0 },
        { color: '#000', at: 1 },
      ],
    },
  },
  {
    label: 'gradient angle out of range',
    input: {
      kind: 'gradient',
      angleDeg: 361,
      stops: [
        { color: '#fff', at: 0 },
        { color: '#000', at: 1 },
      ],
    },
  },
  { label: 'gradient one stop', input: { kind: 'gradient', stops: [{ color: '#fff', at: 0 }] } },
  {
    label: 'gradient stop out of range',
    input: {
      kind: 'gradient',
      stops: [
        { color: '#fff', at: 0 },
        { color: '#000', at: 2 },
      ],
    },
  },
  {
    label: 'gradient unknown key dropped',
    input: {
      kind: 'gradient',
      extra: 1,
      stops: [
        { color: '#fff', at: 0, extra: 2 },
        { color: '#000', at: 1 },
      ],
    },
  },
  {
    label: 'mesh with defaults',
    input: {
      kind: 'mesh',
      blobs: [
        { color: '#fff', at: 0, x: 0.1, y: 0.2, radius: 0.3 },
        { color: '#000', at: 1, x: 0, y: 0, radius: 1 },
      ],
    },
  },
  {
    label: 'mesh blob missing radius',
    input: {
      kind: 'mesh',
      blobs: [
        { color: '#fff', at: 0, x: 0.1, y: 0.2 },
        { color: '#000', at: 1, x: 0, y: 0, radius: 1 },
      ],
    },
  },
  { label: 'image with defaults', input: { kind: 'image', assetHash: hex('a') } },
  { label: 'image bad hash', input: { kind: 'image', assetHash: 'abc' } },
  { label: 'image blur too large', input: { kind: 'image', assetHash: hex('a'), blur: 41 } },
  { label: 'generated minimal', input: { kind: 'generated', preset: 'aurora', seed: 3 } },
  {
    label: 'generated with params',
    input: {
      kind: 'generated',
      preset: 'star-field',
      seed: 0,
      params: { speed: 0.5, hueShift: -180 },
    },
  },
  { label: 'generated bad preset', input: { kind: 'generated', preset: 'plasma', seed: 1 } },
  { label: 'generated negative seed', input: { kind: 'generated', preset: 'aurora', seed: -1 } },
  { label: 'generated fractional seed', input: { kind: 'generated', preset: 'aurora', seed: 1.5 } },
  {
    label: 'generated hueShift out of range',
    input: { kind: 'generated', preset: 'aurora', seed: 1, params: { hueShift: 181 } },
  },
  {
    label: 'video valid',
    input: { kind: 'video', assetHash: hex('b'), loop: true, posterHash: hex('c') },
  },
  {
    label: 'video loop false',
    input: { kind: 'video', assetHash: hex('b'), loop: false, posterHash: hex('c') },
  },
  {
    label: 'embed valid',
    input: { kind: 'embed', provider: 'youtube', videoId: 'dQw4w9WgXcQ', fallbackHash: hex('d') },
  },
  {
    label: 'embed wrong provider',
    input: { kind: 'embed', provider: 'vimeo', videoId: 'dQw4w9WgXcQ', fallbackHash: hex('d') },
  },
  {
    label: 'embed short id',
    input: { kind: 'embed', provider: 'youtube', videoId: 'abc', fallbackHash: hex('d') },
  },
  { label: 'unknown kind', input: { kind: 'nope' } },
  { label: 'missing kind', input: { value: '#fff' } },
  { label: 'not an object', input: 42 },
  { label: 'null', input: null },
]

const OVERLAY_CASES: { label: string; input: unknown }[] = [
  { label: 'overlay minimal', input: { kind: 'rain', intensity: 0.5 } },
  { label: 'overlay with wind', input: { kind: 'snow', intensity: 1, wind: -1 } },
  { label: 'overlay bad kind', input: { kind: 'hail', intensity: 0.5 } },
  { label: 'overlay intensity too high', input: { kind: 'dust', intensity: 2 } },
  { label: 'overlay wind out of range', input: { kind: 'dust', intensity: 0.5, wind: 1.5 } },
  { label: 'overlay unknown key', input: { kind: 'stars', intensity: 0.5, extra: true } },
  { label: 'overlay not an object', input: [] },
]

const TIMER_CASES: { label: string; input: unknown }[] = [
  { label: 'timer default display', input: { kind: 'pomodoro-25-5' } },
  {
    label: 'timer custom with focus',
    input: { kind: 'custom', focusMinutes: 45, breakMinutes: 15, display: 'ring' },
  },
  { label: 'timer focus out of range', input: { kind: 'custom', focusMinutes: 241 } },
  { label: 'timer break out of range', input: { kind: 'custom', breakMinutes: 0 } },
  { label: 'timer bad display', input: { kind: 'flow', display: 'hologram' } },
  { label: 'timer bad kind', input: { kind: 'marathon' } },
]

const SCENE_CASES: { label: string; input: unknown }[] = [
  { label: 'the factory scene', input: defaultScene },
  {
    label: 'a full scene with every optional field',
    input: {
      ...defaultScene,
      overlays: [{ kind: 'rain', intensity: 0.4, wind: 0.2 }],
      mixer: {
        channels: [{ sound: SOUND, volume: 0.5, on: true, pan: -0.5, seed: 7 }],
        masterVolume: 0.8,
        duckingEnabled: false,
      },
      timer: { kind: 'custom', focusMinutes: 45, breakMinutes: 10, display: 'analog' },
      layoutRef: 'layout-1',
      themeRef: 'theme-1',
      tags: ['evening', 'focus'],
      license: 'CC0',
    },
  },
  { label: 'wrong version', input: { ...defaultScene, v: 2 } },
  { label: 'version as string', input: { ...defaultScene, v: '1' } },
  { label: 'empty id', input: { ...defaultScene, id: '' } },
  { label: 'id too long', input: { ...defaultScene, id: 'x'.repeat(65) } },
  { label: 'name too long', input: { ...defaultScene, name: 'x'.repeat(121) } },
  { label: 'missing background', input: { ...defaultScene, background: undefined } },
  {
    label: 'too many overlays',
    input: {
      ...defaultScene,
      overlays: Array.from({ length: 5 }, () => ({ kind: 'rain', intensity: 0.1 })),
    },
  },
  {
    label: 'master volume above the cap',
    input: { ...defaultScene, mixer: { channels: [], masterVolume: 0.81, duckingEnabled: true } },
  },
  {
    label: 'master volume above one',
    input: { ...defaultScene, mixer: { channels: [], masterVolume: 1.5, duckingEnabled: true } },
  },
  {
    label: 'too many channels',
    input: {
      ...defaultScene,
      mixer: {
        channels: Array.from({ length: 9 }, () => ({ sound: SOUND, volume: 0.1, on: true })),
        masterVolume: 0,
        duckingEnabled: true,
      },
    },
  },
  {
    label: 'unknown sound id',
    input: {
      ...defaultScene,
      mixer: {
        channels: [{ sound: 'not-a-sound', volume: 0.1, on: true }],
        masterVolume: 0,
        duckingEnabled: true,
      },
    },
  },
  {
    label: 'ducking defaults on',
    input: { ...defaultScene, mixer: { channels: [], masterVolume: 0 } },
  },
  {
    label: 'tags too many',
    input: { ...defaultScene, tags: Array.from({ length: 13 }, (_, i) => `t${i}`) },
  },
  { label: 'tag too long', input: { ...defaultScene, tags: ['x'.repeat(41)] } },
  { label: 'license too long', input: { ...defaultScene, license: 'x'.repeat(201) } },
  {
    label: 'unknown keys dropped',
    input: { ...defaultScene, extra: 1, mixer: { channels: [], masterVolume: 0, extra: 2 } },
  },
  {
    label: 'several bad fields at once',
    input: { ...defaultScene, id: '', name: '', tags: ['x'.repeat(41)] },
  },
  { label: 'not an object', input: 'scene' },
]

type IssueLike = { path: readonly PropertyKey[]; message: string }

type Answer = { success: true; data: unknown } | { success: false; issues: IssueLike[] }

/** The one method both the zod schema and the hand-written validator expose. */
interface SchemaLike {
  safeParse(
    raw: unknown,
  ): { success: true; data: unknown } | { success: false; error: { issues: readonly IssueLike[] } }
}

const answer = (schema: SchemaLike, input: unknown): Answer => {
  const parsed = schema.safeParse(input)
  return parsed.success
    ? { success: true, data: parsed.data }
    : {
        success: false,
        issues: parsed.error.issues.map((i) => ({ path: [...i.path], message: i.message })),
      }
}

const compare = (
  name: string,
  oracle: SchemaLike,
  ours: SchemaLike,
  cases: { label: string; input: unknown }[],
) => {
  describe(`${name}: the validator answers what zod answered`, () => {
    for (const { label, input } of cases) {
      it(label, () => {
        expect(answer(ours, input)).toEqual(answer(oracle, input))
      })
    }
  })
}

compare('backgroundSchema', oracleBackground, backgroundSchema, BACKGROUND_CASES)
compare('overlaySchema', oracleOverlay, overlaySchema, OVERLAY_CASES)
compare('timerPresetSchema', oracleTimerPreset, timerPresetSchema, TIMER_CASES)
compare('sceneSchema', oracleScene, sceneSchema, SCENE_CASES)

/** A validator that also answers `parse`, which is the other call shape the module keeps. */
interface ValidatorLike extends SchemaLike {
  parse(raw: unknown): unknown
}

const PAIRS: [string, SchemaLike, ValidatorLike, { label: string; input: unknown }[]][] = [
  ['background', oracleBackground, backgroundSchema, BACKGROUND_CASES],
  ['overlay', oracleOverlay, overlaySchema, OVERLAY_CASES],
  ['timer', oracleTimerPreset, timerPresetSchema, TIMER_CASES],
  ['scene', oracleScene, sceneSchema, SCENE_CASES],
]

describe('parse and validateScene keep the same answers', () => {
  it('parse returns the oracle data for every valid case', () => {
    for (const [name, oracle, ours, cases] of PAIRS) {
      for (const { label, input } of cases) {
        const expected = oracle.safeParse(input)
        if (!expected.success) continue
        expect({ name, label, data: ours.parse(input) }).toEqual({
          name,
          label,
          data: expected.data,
        })
      }
    }
  })

  it('validateScene lists the same errors as the oracle for invalid documents', () => {
    for (const { label, input } of SCENE_CASES) {
      const expected = oracleScene.safeParse(input)
      if (expected.success) continue
      const wanted = expected.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
      expect({ label, errors: validateScene(input).errors.slice(0, wanted.length) }).toEqual({
        label,
        errors: wanted,
      })
    }
  })

  it('validateScene keeps the timer coherence rules', () => {
    expect(
      validateScene({ ...defaultScene, timer: { kind: 'custom', display: 'digital' } }).errors,
    ).toEqual(['timer.focusMinutes: required for custom presets'])
    expect(
      validateScene({
        ...defaultScene,
        timer: { kind: 'flow', focusMinutes: 30, display: 'digital' },
      }).errors,
    ).toEqual(['timer.focusMinutes: only custom presets may set durations'])
    expect(validateScene(defaultScene).ok).toBe(true)
  })
})
