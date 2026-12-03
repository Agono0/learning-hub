/**
 * The theme package: one manifest, one token file, bounded assets (MKT-700, MKT-701).
 *
 * AS BUILT: the themeable token surface and its lookup stay in design-systems/registry.ts, colour
 * parsing in design-systems/color.ts, request signing in online/publish.ts and the listing kinds in
 * marketplace/types.ts. This module adds the package rules those do not hold: the file list, the
 * unknown token refusal that names the property, the asset and size caps, the hash check, the ban on
 * executable content, and the version bump the token diff actually justifies.
 */

import { isThemeableToken } from '../design-systems/registry'

export const PACKAGE_FILES = ['manifest.json', 'tokens.json'] as const
export const OPTIONAL_FILES = ['print.json'] as const
export const ASSET_PREFIX = 'assets/'

/** Rule 4: each asset under 400 KB, PNG or SVG only. */
export const ASSET_MAX_BYTES = 400 * 1024
export const ASSET_TYPES = ['image/png', 'image/svg+xml'] as const

/** Rule 5: the whole package under 2 MB. */
export const PACKAGE_MAX_BYTES = 2 * 1024 * 1024

export interface PackageFile {
  path: string
  bytes: number
  sha256: string
  type?: string
}

export interface ThemeManifest {
  id: string
  name: string
  /** Semantic `major.minor.patch`, no build metadata (rule MKT-701.7). */
  version: string
  author: string
  license: string
  paletteBase: string
  tokenFamilies: string[]
  /** True when the theme ships an RTL variant; a theme without one still installs. */
  rtl: boolean
  files: PackageFile[]
}

export type PackageProblem =
  | { kind: 'missing_file'; path: string }
  | { kind: 'unknown_token'; name: string }
  | { kind: 'asset_too_large'; path: string; bytes: number }
  | { kind: 'asset_type'; path: string }
  | { kind: 'package_too_large'; bytes: number }
  | { kind: 'hash_mismatch'; path: string }
  | { kind: 'executable_content'; path: string }
  | { kind: 'bad_version'; version: string }

const EXECUTABLE_PATTERNS = [
  /<script\b/i,
  /javascript:/i,
  /\bon[a-z]+\s*=/i,
  /https?:\/\//i,
  /^\s*(?:import|require)\s*\(/m,
]

/** Rule 7: no scripts, no handlers, no remote URLs, in any file of the package. */
export function hasExecutableContent(text: string): boolean {
  return EXECUTABLE_PATTERNS.some((pattern) => pattern.test(text))
}

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/

export function isSemver(version: string): boolean {
  return SEMVER.test(version)
}

export function isPrerelease(version: string): boolean {
  return isSemver(version) && version.includes('-')
}

export interface PackageInput {
  manifest: ThemeManifest
  /** The custom properties in `tokens.json`, name to value. */
  tokens: Record<string, string>
  /** File text by path, for the executable check and the hash check. */
  contents?: Readonly<Record<string, string>>
  /** Hash the caller computed over the received bytes, by path. */
  receivedHashes?: Readonly<Record<string, string>>
}

/** Every problem at once, so the upload dialog can list them per file (acceptance 1 to 4). */
export function validatePackage(input: PackageInput): PackageProblem[] {
  const problems: PackageProblem[] = []
  const { manifest } = input
  if (!isSemver(manifest.version)) problems.push({ kind: 'bad_version', version: manifest.version })

  const paths = manifest.files.map((file) => file.path)
  for (const required of PACKAGE_FILES) {
    if (!paths.includes(required)) problems.push({ kind: 'missing_file', path: required })
  }

  for (const name of Object.keys(input.tokens)) {
    if (!isThemeableToken(name)) problems.push({ kind: 'unknown_token', name })
  }

  for (const file of manifest.files) {
    if (file.path.startsWith(ASSET_PREFIX)) {
      if (file.bytes > ASSET_MAX_BYTES) {
        problems.push({ kind: 'asset_too_large', path: file.path, bytes: file.bytes })
      }
      if (file.type && !(ASSET_TYPES as readonly string[]).includes(file.type)) {
        problems.push({ kind: 'asset_type', path: file.path })
      }
    }
    const received = input.receivedHashes?.[file.path]
    if (received !== undefined && received !== file.sha256) {
      problems.push({ kind: 'hash_mismatch', path: file.path })
    }
    const text = input.contents?.[file.path]
    if (text !== undefined && hasExecutableContent(text)) {
      problems.push({ kind: 'executable_content', path: file.path })
    }
  }

  const total = manifest.files.reduce((sum, file) => sum + file.bytes, 0)
  if (total > PACKAGE_MAX_BYTES) problems.push({ kind: 'package_too_large', bytes: total })
  return problems
}

/** Rule 6: a hash mismatch refuses the install and names the file. */
export function installRefusal(problems: readonly PackageProblem[]): PackageProblem | null {
  return problems.find((problem) => problem.kind === 'hash_mismatch') ?? problems[0] ?? null
}

/** A theme without an RTL variant installs, marked as not RTL tuned (Arabic and RTL row). */
export function rtlNote(manifest: ThemeManifest): 'rtl_tuned' | 'not_rtl_tuned' {
  return manifest.rtl ? 'rtl_tuned' : 'not_rtl_tuned'
}

export type Bump = 'patch' | 'minor' | 'major'

export interface VersionCheck {
  ok: boolean
  /** What the diff actually requires. */
  required: Bump
  /** Token names the new version removed, named in the rejection (MKT-701.4). */
  removed: string[]
  added: string[]
}

/** MKT-701 rules 1 to 4: the publisher picks the bump and the diff decides whether it is honest. */
export function checkVersionBump(input: {
  claimed: Bump
  previousTokens: Record<string, string>
  nextTokens: Record<string, string>
  previousPaletteBase: string
  nextPaletteBase: string
  previousPrintSet?: string | null
  nextPrintSet?: string | null
}): VersionCheck {
  const previousNames = Object.keys(input.previousTokens)
  const nextNames = Object.keys(input.nextTokens)
  const removed = previousNames.filter((name) => !nextNames.includes(name))
  const added = nextNames.filter((name) => !previousNames.includes(name))
  const paletteChanged = input.previousPaletteBase !== input.nextPaletteBase
  const printChanged =
    (input.previousPrintSet ?? null) !== (input.nextPrintSet ?? null) &&
    input.previousPrintSet != null

  let required: Bump = 'patch'
  if (added.length > 0) required = 'minor'
  if (removed.length > 0 || paletteChanged || printChanged) required = 'major'

  const order: Record<Bump, number> = { patch: 0, minor: 1, major: 2 }
  return { ok: order[input.claimed] >= order[required], required, removed, added }
}

/** Rule 5: a major version installs beside the old one instead of replacing it. */
export function installTarget(
  installedVersion: string | null,
  nextVersion: string,
): 'replace' | 'side_by_side' {
  if (installedVersion === null) return 'replace'
  const majorOf = (version: string): string => version.split('.')[0]
  return majorOf(installedVersion) === majorOf(nextVersion) ? 'replace' : 'side_by_side'
}

/** Rule 6: a pre-release is for the publisher's own testing and never appears in browse. */
export function inBrowse(version: string): boolean {
  return !isPrerelease(version)
}
