/**
 * Learning HUB — Spatial Memory Palace types and validators.
 *
 * Leaf module: depends on nothing else in the package, never on the barrel. The engines
 * (`./palace-engine`, `./spatial-rotation-engine`) and `./index` all import from here so no
 * module self-barrels through `./index` (load-order fragile).
 *
 * The validators are hand-written and expose `safeParse` and `parse`, the shapes the call sites
 * use: `readJson` in `apps/web/src/server/handlers/spatial/palace-3d/route.ts` takes anything with
 * `safeParse`. They answer what the zod schemas this module used to hold answered - the same
 * defaults, the same dropped unknown keys, the same issue paths and message text.
 * `tests/spatial-types-oracle.test.ts` keeps those schemas as the reference.
 */
export type EnvironmentArchetype =
  | 'roman_villa'
  | 'modern_gallery'
  | 'cyber_sanctum'
  | 'renaissance_library'
  | 'zen_monastery'

export type LocusAssetType = 'pedestal_plaque' | 'wall_canvas' | 'holographic_orb'

/** [x, y, z] in meters. */
export type SpatialVector3 = [number, number, number]

export interface SpatialLocus {
  id: string
  cardId?: number
  title: string
  /** [x, y, z] in meters. */
  position: SpatialVector3
  /** Yaw angle in radians. */
  rotationY: number
  assetType: LocusAssetType
  contentPreview?: string
}

export interface CameraStartPos {
  x: number
  y: number
  z: number
  pitch: number
  yaw: number
}

export interface Palace3dScene {
  palaceId: number
  title: string
  environmentArchetype: EnvironmentArchetype
  cameraStartPos: CameraStartPos
  loci: SpatialLocus[]
  audioPanningEnabled: boolean
}

/** One validation problem: where it is, and what is wrong. */
export interface SpatialIssue {
  path: (string | number)[]
  message: string
}

export type SpatialParse<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: SpatialIssue[] } }

export interface SpatialValidator<T> {
  safeParse(raw: unknown): SpatialParse<T>
  parse(raw: unknown): T
}

type Path = (string | number)[]

type Answer<T> = { ok: true; value: T } | { ok: false; issues: SpatialIssue[] }

const ok = <T>(value: T): Answer<T> => ({ ok: true, value })
const no = <T>(issues: SpatialIssue[]): Answer<T> => ({ ok: false, issues })

const at = (path: Path, key: string | number): Path => [...path, key]

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function received(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  if (typeof raw === 'number' && Number.isNaN(raw)) return 'NaN'
  return typeof raw
}

const wrongType = (path: Path, expected: string, raw: unknown): SpatialIssue => ({
  path,
  message: `Invalid input: expected ${expected}, received ${received(raw)}`,
})

const wrongOption = (path: Path, allowed: readonly string[]): SpatialIssue => ({
  path,
  message: `Invalid option: expected one of ${allowed.map((v) => `"${v}"`).join('|')}`,
})

function validator<T>(parseShape: (raw: unknown, path: Path) => Answer<T>): SpatialValidator<T> {
  return {
    safeParse(raw: unknown): SpatialParse<T> {
      const answer = parseShape(raw, [])
      return answer.ok
        ? { success: true, data: answer.value }
        : { success: false, error: { issues: answer.issues } }
    },
    parse(raw: unknown): T {
      const answer = parseShape(raw, [])
      if (answer.ok) return answer.value
      throw Object.assign(new Error(`Invalid spatial document: ${JSON.stringify(answer.issues)}`), {
        issues: answer.issues,
      })
    },
  }
}

function numberField(
  raw: unknown,
  path: Path,
  opts: { min?: number; gt?: number; int?: boolean } = {},
): Answer<number> {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return no([wrongType(path, 'number', raw)])
  if (opts.int && !Number.isInteger(raw)) {
    return no([{ path, message: 'Invalid input: expected int, received number' }])
  }
  // `.positive()` is a strict bound, and it says so: ">0", not ">=1".
  if (opts.gt !== undefined && raw <= opts.gt) {
    return no([{ path, message: `Too small: expected number to be >${opts.gt}` }])
  }
  if (opts.min !== undefined && raw < opts.min) {
    return no([{ path, message: `Too small: expected number to be >=${opts.min}` }])
  }
  return ok(raw)
}

function stringField(raw: unknown, path: Path, opts: { min?: number } = {}): Answer<string> {
  if (typeof raw !== 'string') return no([wrongType(path, 'string', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected string to have >=${opts.min} characters` }])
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

function objectField<T>(
  raw: unknown,
  path: Path,
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  return shape(raw, path)
}

/** A three-number tuple: `[x, y, z]`. */
function parseVector3(raw: unknown, path: Path): Answer<SpatialVector3> {
  if (!Array.isArray(raw)) return no([wrongType(path, 'tuple', raw)])
  if (raw.length < 3) {
    return no([{ path, message: 'Too small: expected array to have >=3 items' }])
  }
  if (raw.length > 3) {
    return no([{ path, message: 'Too big: expected array to have <=3 items' }])
  }
  const values: number[] = []
  const issues: SpatialIssue[] = []
  raw.forEach((value, index) => {
    const parsed = numberField(value, at(path, index))
    if (parsed.ok) values.push(parsed.value)
    else issues.push(...parsed.issues)
  })
  if (issues.length > 0) return no(issues)
  return ok([values[0], values[1], values[2]] as SpatialVector3)
}

const ASSET_TYPES = ['pedestal_plaque', 'wall_canvas', 'holographic_orb'] as const

const ARCHETYPES = [
  'roman_villa',
  'modern_gallery',
  'cyber_sanctum',
  'renaissance_library',
  'zen_monastery',
] as const

function parseLocus(raw: unknown, path: Path): Answer<SpatialLocus> {
  return objectField(raw, path, (f, p) => {
    const id = stringField(f.id, at(p, 'id'), { min: 1 })
    const cardId =
      f.cardId === undefined
        ? ok(undefined)
        : numberField(f.cardId, at(p, 'cardId'), { int: true, gt: 0 })
    const title =
      f.title === undefined
        ? ok('Locus Anchor')
        : stringField(f.title, at(p, 'title'))
    const position = parseVector3(f.position, at(p, 'position'))
    const rotationY = f.rotationY === undefined ? ok(0) : numberField(f.rotationY, at(p, 'rotationY'))
    const assetType =
      f.assetType === undefined
        ? ok('pedestal_plaque' as LocusAssetType)
        : enumField(f.assetType, at(p, 'assetType'), ASSET_TYPES)
    const contentPreview =
      f.contentPreview === undefined
        ? ok(undefined)
        : stringField(f.contentPreview, at(p, 'contentPreview'))
    const issues = [
      ...(id.ok ? [] : id.issues),
      ...(cardId.ok ? [] : cardId.issues),
      ...(title.ok ? [] : title.issues),
      ...(position.ok ? [] : position.issues),
      ...(rotationY.ok ? [] : rotationY.issues),
      ...(assetType.ok ? [] : assetType.issues),
      ...(contentPreview.ok ? [] : contentPreview.issues),
    ]
    if (issues.length > 0) return no<SpatialLocus>(issues)
    const locus: SpatialLocus = {
      id: (id as { value: string }).value,
      title: (title as { value: string }).value,
      position: (position as { value: SpatialVector3 }).value,
      rotationY: (rotationY as { value: number }).value,
      assetType: (assetType as { value: LocusAssetType }).value,
    }
    const parsedCardId = (cardId as { value: number | undefined }).value
    if (parsedCardId !== undefined) locus.cardId = parsedCardId
    const parsedPreview = (contentPreview as { value: string | undefined }).value
    if (parsedPreview !== undefined) locus.contentPreview = parsedPreview
    return ok(locus)
  })
}

export const spatialVector3Schema: SpatialValidator<SpatialVector3> = validator(parseVector3)

export const spatialLocusSchema: SpatialValidator<SpatialLocus> = validator(parseLocus)

function parseCameraStartPos(raw: unknown, path: Path): Answer<CameraStartPos> {
  return objectField(raw, path, (f, p) => {
    const x = f.x === undefined ? ok(0) : numberField(f.x, at(p, 'x'))
    // Standard standing eye height (1.6m).
    const y = f.y === undefined ? ok(1.6) : numberField(f.y, at(p, 'y'))
    const z = f.z === undefined ? ok(5) : numberField(f.z, at(p, 'z'))
    const pitch = f.pitch === undefined ? ok(0) : numberField(f.pitch, at(p, 'pitch'))
    const yaw = f.yaw === undefined ? ok(0) : numberField(f.yaw, at(p, 'yaw'))
    const issues = [
      ...(x.ok ? [] : x.issues),
      ...(y.ok ? [] : y.issues),
      ...(z.ok ? [] : z.issues),
      ...(pitch.ok ? [] : pitch.issues),
      ...(yaw.ok ? [] : yaw.issues),
    ]
    if (issues.length > 0) return no<CameraStartPos>(issues)
    return ok<CameraStartPos>({
      x: (x as { value: number }).value,
      y: (y as { value: number }).value,
      z: (z as { value: number }).value,
      pitch: (pitch as { value: number }).value,
      yaw: (yaw as { value: number }).value,
    })
  })
}

function parseLoci(raw: unknown, path: Path): Answer<SpatialLocus[]> {
  if (!Array.isArray(raw)) return no([wrongType(path, 'array', raw)])
  const loci: SpatialLocus[] = []
  const issues: SpatialIssue[] = []
  raw.forEach((value, index) => {
    const answer = parseLocus(value, at(path, index))
    if (answer.ok) loci.push(answer.value)
    else issues.push(...answer.issues)
  })
  return issues.length > 0 ? no(issues) : ok(loci)
}

function parsePalace3dScene(raw: unknown, path: Path): Answer<Palace3dScene> {
  return objectField(raw, path, (f, p) => {
    const palaceId = numberField(f.palaceId, at(p, 'palaceId'), { int: true, gt: 0 })
    const title = stringField(f.title, at(p, 'title'), { min: 1 })
    const environmentArchetype =
      f.environmentArchetype === undefined
        ? ok('roman_villa' as EnvironmentArchetype)
        : enumField(f.environmentArchetype, at(p, 'environmentArchetype'), ARCHETYPES)
    const cameraStartPos = parseCameraStartPos(f.cameraStartPos, at(p, 'cameraStartPos'))
    const loci = f.loci === undefined ? ok([] as SpatialLocus[]) : parseLoci(f.loci, at(p, 'loci'))
    const audioPanningEnabled =
      f.audioPanningEnabled === undefined
        ? ok(true)
        : booleanField(f.audioPanningEnabled, at(p, 'audioPanningEnabled'))
    const issues = [
      ...(palaceId.ok ? [] : palaceId.issues),
      ...(title.ok ? [] : title.issues),
      ...(environmentArchetype.ok ? [] : environmentArchetype.issues),
      ...(cameraStartPos.ok ? [] : cameraStartPos.issues),
      ...(loci.ok ? [] : loci.issues),
      ...(audioPanningEnabled.ok ? [] : audioPanningEnabled.issues),
    ]
    if (issues.length > 0) return no<Palace3dScene>(issues)
    return ok<Palace3dScene>({
      palaceId: (palaceId as { value: number }).value,
      title: (title as { value: string }).value,
      environmentArchetype: (environmentArchetype as { value: EnvironmentArchetype }).value,
      cameraStartPos: (cameraStartPos as { value: CameraStartPos }).value,
      loci: (loci as { value: SpatialLocus[] }).value,
      audioPanningEnabled: (audioPanningEnabled as { value: boolean }).value,
    })
  })
}

export const palace3dSceneSchema: SpatialValidator<Palace3dScene> = validator(parsePalace3dScene)
