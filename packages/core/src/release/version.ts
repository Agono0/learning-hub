/**
 * Versions and build numbers (spec 22/07 REL-803, 22/03 REL-405).
 *
 * One rule set for every artefact: a semantic version for people, a build
 * number that only ever goes up for machines, and a version code Android will
 * accept. The rules are pure and tested, because a collision here is a store
 * rejection or, worse, an update that never arrives.
 */

export interface Semver {
  readonly major: number
  readonly minor: number
  readonly patch: number
}

const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

/** Parse `1.4.2`. Throws on a pre-release suffix, because the build number carries it. */
export function parseVersion(text: string): Semver {
  const match = SEMVER_RE.exec(text.trim())
  if (!match) throw new Error(`"${text}" is not a MAJOR.MINOR.PATCH version`)
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  }
}

/** Format a version back to text. */
export function formatVersion(v: Semver): string {
  return `${v.major}.${v.minor}.${v.patch}`
}

/** -1, 0 or 1: semantic ordering, so `1.10.0` is newer than `1.9.9`. */
export function compareVersions(a: string | Semver, b: string | Semver): -1 | 0 | 1 {
  const left = typeof a === 'string' ? parseVersion(a) : a
  const right = typeof b === 'string' ? parseVersion(b) : b
  const order: Array<keyof Semver> = ['major', 'minor', 'patch']
  for (const part of order) {
    if (left[part] > right[part]) return 1
    if (left[part] < right[part]) return -1
  }
  return 0
}

/** True when `candidate` is a strictly newer version than `current`. */
export function isNewer(candidate: string, current: string): boolean {
  return compareVersions(candidate, current) === 1
}

/**
 * The next build number. Build numbers are integers that only go up, across
 * every channel, so two artefacts can never share one (REL-803). The step
 * defaults to 1; a caller may jump ahead, never back.
 */
export function nextBuildNumber(previous: number, step = 1): number {
  if (!Number.isInteger(previous) || previous < 0) {
    throw new Error(`Build number ${previous} is not a non-negative integer`)
  }
  if (!Number.isInteger(step) || step < 1)
    throw new Error(`Build step ${step} must be a positive integer`)
  return previous + step
}

/** Throws unless `next` is a strictly larger build number than `previous`. */
export function assertBuildNumber(previous: number, next: number): void {
  if (!Number.isInteger(next) || next <= previous) {
    throw new Error(`Build number ${next} must be an integer greater than ${previous}`)
  }
}

/**
 * Android's versionCode: an integer that sorts in the same order as the
 * version and the build number. Major and minor are capped so the arithmetic
 * stays inside a 32-bit signed integer (the store limit).
 */
export function androidVersionCode(version: string | Semver, build: number): number {
  const v = typeof version === 'string' ? parseVersion(version) : version
  if (!Number.isInteger(build) || build < 0)
    throw new Error('Build number must be a non-negative integer')
  if (v.major > 99) throw new Error('Major version above 99 does not fit an Android version code')
  if (v.minor > 99) throw new Error('Minor version above 99 does not fit an Android version code')
  if (v.patch > 99) throw new Error('Patch version above 99 does not fit an Android version code')
  if (build > 999) throw new Error('Build number above 999 does not fit an Android version code')
  return ((v.major * 100 + v.minor) * 100 + v.patch) * 1000 + build
}

export type ReleaseChannel = 'dev' | 'beta' | 'store' | 'prod'

export interface BuildIdentity {
  readonly version: string
  readonly build: number
  readonly channel: ReleaseChannel
}

/**
 * The one string every artefact and every crash report uses: `1.4.2 (412)
 * beta`. It names the channel, so a report from a beta build is never mistaken
 * for a report from the store build (REL-405).
 */
export function buildIdentity(identity: BuildIdentity): string {
  return `${formatVersion(parseVersion(identity.version))} (${identity.build}) ${identity.channel}`
}

/** A file-safe artefact name: `learning-hub-1.4.2-412-beta`. */
export function artefactName(identity: BuildIdentity, suffix = ''): string {
  const base = `learning-hub-${identity.version}-${identity.build}-${identity.channel}`
  return suffix ? `${base}.${suffix.replace(/^\./, '')}` : base
}
