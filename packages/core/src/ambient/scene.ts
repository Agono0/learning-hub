/**
 * Learning HUB — Ambient focus scene document model (AMB-001.1).
 *
 * A Scene bundles everything about the ambient screen: background, particle
 * overlays, mixer state, timer preset, widgets layout reference and a theme
 * reference. This module holds the validators; storage and sync land with the
 * scenes table (AMB-001.2) in a later slice.
 *
 * Validation rules (AMB-001 acceptance):
 * - The serialized document must fit in 64 KB (`SCENE_MAX_BYTES`) so a scene
 *   can be shared as a string and synced cheaply.
 * - Assets are referenced by content hash, never by URL, so shared scenes
 *   cannot silently pull remote content.
 * - Unknown versions are rejected, never coerced.
 *
 * The validators are hand-written and expose `safeParse` and `parse`, the two
 * shapes the call sites use. They answer what the zod schemas this module used
 * to hold answered: the same defaults, the same dropped unknown keys, the same
 * issues and the same message text, which `validateScene` turns into the
 * sentences the import UI lists. `tests/ambient-scene-oracle.test.ts` keeps
 * those schemas as the reference and compares the two case by case.
 */
import { MIXER_LIMITS } from '../audio/mixer'
import { soundIds } from '../audio/generators'

/** Current scene document version. */
export const SCENE_VERSION = 1 as const

/** Serialized size cap (AMB-001 acceptance). */
export const SCENE_MAX_BYTES = 64 * 1024

/** One validation problem: where it is, and what is wrong. */
export interface SceneIssue {
  path: (string | number)[]
  message: string
}

export type SceneParse<T> =
  { success: true; data: T } | { success: false; error: { issues: SceneIssue[] } }

/** A validator that answers the way a zod schema for the same shape answered. */
export interface SceneValidator<T> {
  safeParse(raw: unknown): SceneParse<T>
  parse(raw: unknown): T
}

type Path = (string | number)[]

type Answer<T> = { ok: true; value: T } | { ok: false; issues: SceneIssue[] }

const ok = <T>(value: T): Answer<T> => ({ ok: true, value })
const no = <T>(issues: SceneIssue[]): Answer<T> => ({ ok: false, issues })

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function received(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  if (typeof raw === 'number' && Number.isNaN(raw)) return 'NaN'
  return typeof raw
}

const at = (path: Path, key: string | number): Path => [...path, key]

const wrongType = (path: Path, expected: string, raw: unknown): SceneIssue => ({
  path,
  message: `Invalid input: expected ${expected}, received ${received(raw)}`,
})

const wrongLiteral = (path: Path, expected: string): SceneIssue => ({
  path,
  message: `Invalid input: expected ${expected}`,
})

const wrongOption = (path: Path, allowed: readonly string[]): SceneIssue => ({
  path,
  message: `Invalid option: expected one of ${allowed.map((v) => `"${v}"`).join('|')}`,
})

/** Build a validator around a shape parser: `parse` throws what `safeParse` reports. */
function validator<T>(parseShape: (raw: unknown, path: Path) => Answer<T>): SceneValidator<T> {
  return {
    safeParse(raw: unknown): SceneParse<T> {
      const answer = parseShape(raw, [])
      return answer.ok
        ? { success: true, data: answer.value }
        : { success: false, error: { issues: answer.issues } }
    },
    parse(raw: unknown): T {
      const answer = parseShape(raw, [])
      if (answer.ok) return answer.value
      throw Object.assign(new Error(`Invalid scene document: ${JSON.stringify(answer.issues)}`), {
        issues: answer.issues,
      })
    },
  }
}

function numberField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number; int?: boolean } = {},
): Answer<number> {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return no([wrongType(path, 'number', raw)])
  if (opts.int && !Number.isInteger(raw)) {
    return no([{ path, message: 'Invalid input: expected int, received number' }])
  }
  if (opts.min !== undefined && raw < opts.min) {
    return no([{ path, message: `Too small: expected number to be >=${opts.min}` }])
  }
  if (opts.max !== undefined && raw > opts.max) {
    return no([{ path, message: `Too big: expected number to be <=${opts.max}` }])
  }
  return ok(raw)
}

function stringField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number; pattern?: { test: RegExp; source: string } } = {},
): Answer<string> {
  if (typeof raw !== 'string') return no([wrongType(path, 'string', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected string to have >=${opts.min} characters` }])
  }
  if (opts.max !== undefined && raw.length > opts.max) {
    return no([{ path, message: `Too big: expected string to have <=${opts.max} characters` }])
  }
  if (opts.pattern && !opts.pattern.test.test(raw)) {
    return no([{ path, message: `Invalid string: must match pattern ${opts.pattern.source}` }])
  }
  return ok(raw)
}

function booleanField(raw: unknown, path: Path): Answer<boolean> {
  if (typeof raw !== 'boolean') return no([wrongType(path, 'boolean', raw)])
  return ok(raw)
}

function enumField<T extends string>(raw: unknown, path: Path, allowed: readonly T[]): Answer<T> {
  if (typeof raw === 'string' && (allowed as readonly string[]).includes(raw)) return ok(raw as T)
  return no([wrongOption(path, allowed)])
}

function literalField<T extends string | number | boolean>(
  raw: unknown,
  path: Path,
  expected: T,
): Answer<T> {
  if (raw === expected) return ok(expected)
  return no([wrongLiteral(path, typeof expected === 'string' ? `"${expected}"` : String(expected))])
}

/** Parse one object shape, collecting every field's issues in schema order. */
function objectField<T>(
  raw: unknown,
  path: Path,
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  return shape(raw, path)
}

function arrayField<T>(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number },
  item: (value: unknown, path: Path) => Answer<T>,
): Answer<T[]> {
  if (!Array.isArray(raw)) return no([wrongType(path, 'array', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected array to have >=${opts.min} items` }])
  }
  if (opts.max !== undefined && raw.length > opts.max) {
    return no([{ path, message: `Too big: expected array to have <=${opts.max} items` }])
  }
  const values: T[] = []
  const issues: SceneIssue[] = []
  raw.forEach((value, index) => {
    const answer = item(value, at(path, index))
    if (answer.ok) values.push(answer.value)
    else issues.push(...answer.issues)
  })
  return issues.length > 0 ? no(issues) : ok(values)
}

const VOLUME = { min: 0, max: 1 } as const
const HEX64 = { test: /^[a-f0-9]{64}$/, source: '/^[a-f0-9]{64}$/' }
const VIDEO_ID = { test: /^[A-Za-z0-9_-]{6,20}$/, source: '/^[A-Za-z0-9_-]{6,20}$/' }

/** Color/gradient stop for gradient and mesh backgrounds. */
export interface GradientStop {
  /** CSS color in any sRGB notation. */
  color: string
  /** Stop position 0..1. */
  at: number
}

function parseGradientStop(raw: unknown, path: Path): Answer<GradientStop> {
  return objectField(raw, path, (f, p) => {
    const color = stringField(f.color, at(p, 'color'), { max: 32 })
    const stopAt = numberField(f.at, at(p, 'at'), VOLUME)
    const issues = [...(color.ok ? [] : color.issues), ...(stopAt.ok ? [] : stopAt.issues)]
    if (issues.length > 0) return no<GradientStop>(issues)
    return ok<GradientStop>({
      color: (color as { value: string }).value,
      at: (stopAt as { value: number }).value,
    })
  })
}

/** A mesh blob: a gradient stop plus where it sits and how wide it is. */
export interface MeshBlob extends GradientStop {
  x: number
  y: number
  radius: number
}

function parseMeshBlob(raw: unknown, path: Path): Answer<MeshBlob> {
  return objectField(raw, path, (f, p) => {
    const stop = parseGradientStop(f, p)
    const x = numberField(f.x, at(p, 'x'), VOLUME)
    const y = numberField(f.y, at(p, 'y'), VOLUME)
    const radius = numberField(f.radius, at(p, 'radius'), VOLUME)
    const issues = [
      ...(stop.ok ? [] : stop.issues),
      ...(x.ok ? [] : x.issues),
      ...(y.ok ? [] : y.issues),
      ...(radius.ok ? [] : radius.issues),
    ]
    if (issues.length > 0) return no<MeshBlob>(issues)
    return ok<MeshBlob>({
      ...(stop as { value: GradientStop }).value,
      x: (x as { value: number }).value,
      y: (y as { value: number }).value,
      radius: (radius as { value: number }).value,
    })
  })
}

export type GeneratedPreset =
  'drifting-gradient' | 'aurora' | 'star-field' | 'soft-grid' | 'paper-grain'

const GENERATED_PRESETS = [
  'drifting-gradient',
  'aurora',
  'star-field',
  'soft-grid',
  'paper-grain',
] as const

export type SceneBackground =
  | { kind: 'color'; value: string }
  | { kind: 'gradient'; angleDeg: number; stops: GradientStop[] }
  | { kind: 'mesh'; blobs: MeshBlob[] }
  | { kind: 'image'; assetHash: string; dim: number; blur: number }
  | {
      kind: 'generated'
      preset: GeneratedPreset
      seed: number
      params?: { speed?: number; intensity?: number; hueShift?: number }
    }
  | { kind: 'video'; assetHash: string; loop: true; posterHash: string }
  | { kind: 'embed'; provider: 'youtube'; videoId: string; fallbackHash: string }

const BACKGROUND_KINDS = [
  'color',
  'gradient',
  'mesh',
  'image',
  'generated',
  'video',
  'embed',
] as const

function parseBackgroundParams(
  raw: unknown,
  path: Path,
): Answer<{
  speed?: number
  intensity?: number
  hueShift?: number
}> {
  return objectField(raw, path, (f, p) => {
    const params: { speed?: number; intensity?: number; hueShift?: number } = {}
    const issues: SceneIssue[] = []
    if (f.speed !== undefined) {
      const speed = numberField(f.speed, at(p, 'speed'), VOLUME)
      if (speed.ok) params.speed = speed.value
      else issues.push(...speed.issues)
    }
    if (f.intensity !== undefined) {
      const intensity = numberField(f.intensity, at(p, 'intensity'), VOLUME)
      if (intensity.ok) params.intensity = intensity.value
      else issues.push(...intensity.issues)
    }
    if (f.hueShift !== undefined) {
      const hueShift = numberField(f.hueShift, at(p, 'hueShift'), { min: -180, max: 180 })
      if (hueShift.ok) params.hueShift = hueShift.value
      else issues.push(...hueShift.issues)
    }
    return issues.length > 0 ? no(issues) : ok(params)
  })
}

function parseBackground(raw: unknown, path: Path): Answer<SceneBackground> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  const kind = raw.kind
  if (typeof kind !== 'string' || !(BACKGROUND_KINDS as readonly string[]).includes(kind)) {
    return no([
      {
        path: at(path, 'kind'),
        message: `Invalid discriminator value. Expected ${BACKGROUND_KINDS.map((k) => `'${k}'`).join(' | ')}`,
      },
    ])
  }
  switch (kind as (typeof BACKGROUND_KINDS)[number]) {
    case 'color': {
      const value = stringField(raw.value, at(path, 'value'), { max: 32 })
      if (!value.ok) return no(value.issues)
      return ok<SceneBackground>({ kind: 'color', value: value.value })
    }
    case 'gradient': {
      const angleDeg =
        raw.angleDeg === undefined
          ? ok(180)
          : numberField(raw.angleDeg, at(path, 'angleDeg'), { min: 0, max: 360 })
      const stops = arrayField(raw.stops, at(path, 'stops'), { min: 2, max: 8 }, parseGradientStop)
      const issues = [...(angleDeg.ok ? [] : angleDeg.issues), ...(stops.ok ? [] : stops.issues)]
      if (issues.length > 0) return no(issues)
      return ok<SceneBackground>({
        kind: 'gradient',
        angleDeg: (angleDeg as { value: number }).value,
        stops: (stops as { value: GradientStop[] }).value,
      })
    }
    case 'mesh': {
      const blobs = arrayField(raw.blobs, at(path, 'blobs'), { min: 2, max: 8 }, parseMeshBlob)
      if (!blobs.ok) return no(blobs.issues)
      return ok<SceneBackground>({ kind: 'mesh', blobs: blobs.value })
    }
    case 'image': {
      const assetHash = stringField(raw.assetHash, at(path, 'assetHash'), { pattern: HEX64 })
      const dim = raw.dim === undefined ? ok(0) : numberField(raw.dim, at(path, 'dim'), VOLUME)
      const blur =
        raw.blur === undefined
          ? ok(0)
          : numberField(raw.blur, at(path, 'blur'), { min: 0, max: 40 })
      const issues = [
        ...(assetHash.ok ? [] : assetHash.issues),
        ...(dim.ok ? [] : dim.issues),
        ...(blur.ok ? [] : blur.issues),
      ]
      if (issues.length > 0) return no(issues)
      return ok<SceneBackground>({
        kind: 'image',
        assetHash: (assetHash as { value: string }).value,
        dim: (dim as { value: number }).value,
        blur: (blur as { value: number }).value,
      })
    }
    case 'generated': {
      const preset = enumField(raw.preset, at(path, 'preset'), GENERATED_PRESETS)
      const seed = numberField(raw.seed, at(path, 'seed'), { int: true, min: 0 })
      const params =
        raw.params === undefined
          ? ok(undefined)
          : parseBackgroundParams(raw.params, at(path, 'params'))
      const issues = [
        ...(preset.ok ? [] : preset.issues),
        ...(seed.ok ? [] : seed.issues),
        ...(params.ok ? [] : params.issues),
      ]
      if (issues.length > 0) return no(issues)
      const value: SceneBackground = {
        kind: 'generated',
        preset: (preset as { value: GeneratedPreset }).value,
        seed: (seed as { value: number }).value,
      }
      const parsedParams = (
        params as { value: { speed?: number; intensity?: number; hueShift?: number } | undefined }
      ).value
      if (parsedParams !== undefined) value.params = parsedParams
      return ok(value)
    }
    case 'video': {
      const assetHash = stringField(raw.assetHash, at(path, 'assetHash'), { pattern: HEX64 })
      const loop = literalField(raw.loop, at(path, 'loop'), true)
      const posterHash = stringField(raw.posterHash, at(path, 'posterHash'), { pattern: HEX64 })
      const issues = [
        ...(assetHash.ok ? [] : assetHash.issues),
        ...(loop.ok ? [] : loop.issues),
        ...(posterHash.ok ? [] : posterHash.issues),
      ]
      if (issues.length > 0) return no(issues)
      return ok<SceneBackground>({
        kind: 'video',
        assetHash: (assetHash as { value: string }).value,
        loop: true,
        posterHash: (posterHash as { value: string }).value,
      })
    }
    case 'embed': {
      const provider = literalField(raw.provider, at(path, 'provider'), 'youtube')
      const videoId = stringField(raw.videoId, at(path, 'videoId'), { pattern: VIDEO_ID })
      const fallbackHash = stringField(raw.fallbackHash, at(path, 'fallbackHash'), {
        pattern: HEX64,
      })
      const issues = [
        ...(provider.ok ? [] : provider.issues),
        ...(videoId.ok ? [] : videoId.issues),
        ...(fallbackHash.ok ? [] : fallbackHash.issues),
      ]
      if (issues.length > 0) return no(issues)
      return ok<SceneBackground>({
        kind: 'embed',
        provider: 'youtube',
        videoId: (videoId as { value: string }).value,
        fallbackHash: (fallbackHash as { value: string }).value,
      })
    }
  }
}

export const backgroundSchema: SceneValidator<SceneBackground> = validator(parseBackground)

export type OverlayKind = 'rain' | 'snow' | 'stars' | 'fireflies' | 'dust' | 'leaves'

const OVERLAY_KINDS = ['rain', 'snow', 'stars', 'fireflies', 'dust', 'leaves'] as const

export interface SceneOverlay {
  kind: OverlayKind
  intensity: number
  /** Lateral drift -1..1; omitted means still air. */
  wind?: number
}

function parseOverlay(raw: unknown, path: Path): Answer<SceneOverlay> {
  return objectField(raw, path, (f, p) => {
    const kind = enumField(f.kind, at(p, 'kind'), OVERLAY_KINDS)
    const intensity = numberField(f.intensity, at(p, 'intensity'), VOLUME)
    const wind =
      f.wind === undefined ? ok(undefined) : numberField(f.wind, at(p, 'wind'), { min: -1, max: 1 })
    const issues = [
      ...(kind.ok ? [] : kind.issues),
      ...(intensity.ok ? [] : intensity.issues),
      ...(wind.ok ? [] : wind.issues),
    ]
    if (issues.length > 0) return no(issues)
    const overlay: SceneOverlay = {
      kind: (kind as { value: OverlayKind }).value,
      intensity: (intensity as { value: number }).value,
    }
    const parsedWind = (wind as { value: number | undefined }).value
    if (parsedWind !== undefined) overlay.wind = parsedWind
    return ok(overlay)
  })
}

export const overlaySchema: SceneValidator<SceneOverlay> = validator(parseOverlay)

export interface SceneMixerChannel {
  sound: string
  volume: number
  on: boolean
  pan?: number
  seed?: number
}

function parseChannel(raw: unknown, path: Path): Answer<SceneMixerChannel> {
  return objectField(raw, path, (f, p) => {
    const sound = stringField(f.sound, at(p, 'sound'))
    const volume = numberField(f.volume, at(p, 'volume'), VOLUME)
    const on = booleanField(f.on, at(p, 'on'))
    const pan =
      f.pan === undefined ? ok(undefined) : numberField(f.pan, at(p, 'pan'), { min: -1, max: 1 })
    const seed =
      f.seed === undefined
        ? ok(undefined)
        : numberField(f.seed, at(p, 'seed'), { int: true, min: 0 })
    const issues = [
      ...(sound.ok ? [] : sound.issues),
      ...(volume.ok ? [] : volume.issues),
      ...(on.ok ? [] : on.issues),
      ...(pan.ok ? [] : pan.issues),
      ...(seed.ok ? [] : seed.issues),
    ]
    if (issues.length > 0) return no(issues)
    const known = soundIds()
    const soundValue = (sound as { value: string }).value
    if (!known.includes(soundValue)) {
      return no([{ path: at(p, 'sound'), message: 'unknown sound id' }])
    }
    const channel: SceneMixerChannel = {
      sound: soundValue,
      volume: (volume as { value: number }).value,
      on: (on as { value: boolean }).value,
    }
    const parsedPan = (pan as { value: number | undefined }).value
    if (parsedPan !== undefined) channel.pan = parsedPan
    const parsedSeed = (seed as { value: number | undefined }).value
    if (parsedSeed !== undefined) channel.seed = parsedSeed
    return ok(channel)
  })
}

export type TimerPresetKind = 'pomodoro-25-5' | 'extended-50-10' | 'deep-90-20' | 'custom' | 'flow'
export type TimerDisplay = 'digital' | 'analog' | 'ring' | 'minimal' | 'hidden-until-end'

const TIMER_KINDS = ['pomodoro-25-5', 'extended-50-10', 'deep-90-20', 'custom', 'flow'] as const
const TIMER_DISPLAYS = ['digital', 'analog', 'ring', 'minimal', 'hidden-until-end'] as const

export interface TimerPreset {
  /** Preset id or `custom`; `flow` has no end. */
  kind: TimerPresetKind
  /** Minutes, 1..240 (AMB-030 acceptance). Required unless kind is flow. */
  focusMinutes?: number
  /** Break minutes, 1..60. */
  breakMinutes?: number
  /** Display style; assistive text is always available (AMB-030). */
  display: TimerDisplay
}

function parseTimerPreset(raw: unknown, path: Path): Answer<TimerPreset> {
  return objectField(raw, path, (f, p) => {
    const kind = enumField(f.kind, at(p, 'kind'), TIMER_KINDS)
    const focusMinutes =
      f.focusMinutes === undefined
        ? ok(undefined)
        : numberField(f.focusMinutes, at(p, 'focusMinutes'), { min: 1, max: 240 })
    const breakMinutes =
      f.breakMinutes === undefined
        ? ok(undefined)
        : numberField(f.breakMinutes, at(p, 'breakMinutes'), { min: 1, max: 60 })
    const display =
      f.display === undefined
        ? ok('digital' as TimerDisplay)
        : enumField(f.display, at(p, 'display'), TIMER_DISPLAYS)
    const issues = [
      ...(kind.ok ? [] : kind.issues),
      ...(focusMinutes.ok ? [] : focusMinutes.issues),
      ...(breakMinutes.ok ? [] : breakMinutes.issues),
      ...(display.ok ? [] : display.issues),
    ]
    if (issues.length > 0) return no(issues)
    const preset: TimerPreset = {
      kind: (kind as { value: TimerPresetKind }).value,
      display: (display as { value: TimerDisplay }).value,
    }
    const parsedFocus = (focusMinutes as { value: number | undefined }).value
    if (parsedFocus !== undefined) preset.focusMinutes = parsedFocus
    const parsedBreak = (breakMinutes as { value: number | undefined }).value
    if (parsedBreak !== undefined) preset.breakMinutes = parsedBreak
    return ok(preset)
  })
}

export const timerPresetSchema: SceneValidator<TimerPreset> = validator(parseTimerPreset)

export interface SceneMixer {
  channels: SceneMixerChannel[]
  masterVolume: number
  duckingEnabled: boolean
}

export interface Scene {
  v: typeof SCENE_VERSION
  /** Stable id (nanoid/ulid from the caller). */
  id: string
  name: string
  background: SceneBackground
  overlays: SceneOverlay[]
  mixer: SceneMixer
  timer: TimerPreset
  /** Reference to the widgets layout document (surface type `scene`). */
  layoutRef?: string
  /** Theme reference (bundle 4 owns theme documents). */
  themeRef?: string
  tags: string[]
  /** License note for bundled assets; original or CC0 only (AMB-010). */
  license: string
}

function parseMixer(raw: unknown, path: Path): Answer<SceneMixer> {
  return objectField(raw, path, (f, p) => {
    const channels = arrayField(
      f.channels,
      at(p, 'channels'),
      { max: MIXER_LIMITS.maxChannels },
      parseChannel,
    )
    // Two ceilings, checked in the order the schema applied them: full scale first,
    // then the mixer's own gain cap. The message names whichever one was broken.
    const masterVolume = ((): Answer<number> => {
      const base = numberField(f.masterVolume, at(p, 'masterVolume'), { min: 0 })
      if (!base.ok) return base
      // Both ceilings report: a value above full scale breaks the first and the cap, and the
      // schema listed both issues rather than stopping at the first.
      const ceilings: SceneIssue[] = []
      if (base.value > 1) {
        ceilings.push({
          path: at(p, 'masterVolume'),
          message: 'Too big: expected number to be <=1',
        })
      }
      if (base.value > MIXER_LIMITS.masterGainCap) {
        ceilings.push({
          path: at(p, 'masterVolume'),
          message: `Too big: expected number to be <=${MIXER_LIMITS.masterGainCap}`,
        })
      }
      return ceilings.length > 0 ? no(ceilings) : ok(base.value)
    })()
    const duckingEnabled =
      f.duckingEnabled === undefined
        ? ok(true)
        : booleanField(f.duckingEnabled, at(p, 'duckingEnabled'))
    const issues = [
      ...(channels.ok ? [] : channels.issues),
      ...(masterVolume.ok ? [] : masterVolume.issues),
      ...(duckingEnabled.ok ? [] : duckingEnabled.issues),
    ]
    if (issues.length > 0) return no(issues)
    return ok<SceneMixer>({
      channels: (channels as { value: SceneMixerChannel[] }).value,
      masterVolume: (masterVolume as { value: number }).value,
      duckingEnabled: (duckingEnabled as { value: boolean }).value,
    })
  })
}

function parseScene(raw: unknown, path: Path): Answer<Scene> {
  return objectField(raw, path, (f, p) => {
    const v = literalField(f.v, at(p, 'v'), SCENE_VERSION)
    const id = stringField(f.id, at(p, 'id'), { min: 1, max: 64 })
    const name = stringField(f.name, at(p, 'name'), { min: 1, max: 120 })
    const background = parseBackground(f.background, at(p, 'background'))
    const overlays =
      f.overlays === undefined
        ? ok([] as SceneOverlay[])
        : arrayField(f.overlays, at(p, 'overlays'), { max: 4 }, parseOverlay)
    const mixer = parseMixer(f.mixer, at(p, 'mixer'))
    const timer = parseTimerPreset(f.timer, at(p, 'timer'))
    const layoutRef =
      f.layoutRef === undefined
        ? ok(undefined)
        : stringField(f.layoutRef, at(p, 'layoutRef'), { max: 128 })
    const themeRef =
      f.themeRef === undefined
        ? ok(undefined)
        : stringField(f.themeRef, at(p, 'themeRef'), { max: 128 })
    const tags =
      f.tags === undefined
        ? ok([] as string[])
        : arrayField(f.tags, at(p, 'tags'), { max: 12 }, (value, tagPath) =>
            stringField(value, tagPath, { max: 40 }),
          )
    const license =
      f.license === undefined
        ? ok('original')
        : stringField(f.license, at(p, 'license'), { max: 200 })
    const issues = [
      ...(v.ok ? [] : v.issues),
      ...(id.ok ? [] : id.issues),
      ...(name.ok ? [] : name.issues),
      ...(background.ok ? [] : background.issues),
      ...(overlays.ok ? [] : overlays.issues),
      ...(mixer.ok ? [] : mixer.issues),
      ...(timer.ok ? [] : timer.issues),
      ...(layoutRef.ok ? [] : layoutRef.issues),
      ...(themeRef.ok ? [] : themeRef.issues),
      ...(tags.ok ? [] : tags.issues),
      ...(license.ok ? [] : license.issues),
    ]
    if (issues.length > 0) return no(issues)
    const scene: Scene = {
      v: SCENE_VERSION,
      id: (id as { value: string }).value,
      name: (name as { value: string }).value,
      background: (background as { value: SceneBackground }).value,
      overlays: (overlays as { value: SceneOverlay[] }).value,
      mixer: (mixer as { value: SceneMixer }).value,
      timer: (timer as { value: TimerPreset }).value,
      tags: (tags as { value: string[] }).value,
      license: (license as { value: string }).value,
    }
    const parsedLayout = (layoutRef as { value: string | undefined }).value
    if (parsedLayout !== undefined) scene.layoutRef = parsedLayout
    const parsedTheme = (themeRef as { value: string | undefined }).value
    if (parsedTheme !== undefined) scene.themeRef = parsedTheme
    return ok(scene)
  })
}

export const sceneSchema: SceneValidator<Scene> = validator(parseScene)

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
