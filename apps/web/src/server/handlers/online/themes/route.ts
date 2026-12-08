/**
 * /api/online/themes — installing a theme package from the library.
 *
 * MKT-701: a package is validated before anything is written (missing files, unknown tokens, an
 * asset too large or the wrong type, a hash that does not match, executable content, a version that
 * is not semantic), and the first problem is the one the person is told about. An update must claim
 * a version bump the diff actually justifies, and a bump the person has not agreed to is refused
 * rather than applied quietly.
 */
import { z } from 'zod'
import {
  checkVersionBump,
  installRefusal,
  installTarget,
  rtlNote,
  validatePackage,
  type Bump,
  type PackageProblem,
  type ThemeManifest,
} from '@learning-hub/core/online/theme-package'
import { applyMode } from '@learning-hub/core/online/theme-lifecycle'
import {
  getInstalledTheme,
  installTheme,
  listInstalledThemes,
  removeTheme,
  rollbackTheme,
} from '@learning-hub/db/repos/online-themes'
import type { OnlineThemeRow } from '@learning-hub/db/schema/57-offline-exam-packs-spec-24-07-are-086-to-are'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const packageFileSchema = z.object({
  path: z.string().min(1).max(200),
  bytes: z.number().int().nonnegative(),
  sha256: z.string().min(1).max(200),
  type: z.string().max(120).optional(),
})

const manifestSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(80),
  version: z.string().min(1).max(40),
  author: z.string().max(80).default(''),
  license: z.string().min(1).max(40),
  paletteBase: z.string().max(80).default(''),
  tokenFamilies: z.array(z.string().max(80)).default([]),
  rtl: z.boolean().default(false),
  files: z.array(packageFileSchema).default([]),
})

const bodySchema = z.object({
  action: z.enum(['install', 'rollback', 'remove']).default('install'),
  manifest: manifestSchema.optional(),
  tokens: z.record(z.string(), z.string()).optional(),
  /** File text by path, for the executable check. */
  contents: z.record(z.string(), z.string()).optional(),
  /** Hashes the caller computed over the received bytes, by path. */
  receivedHashes: z.record(z.string(), z.string()).optional(),
  /** The bump the publisher claims; the diff decides whether it is honest. */
  claimedBump: z.enum(['patch', 'minor', 'major']).default('patch'),
  autoUpdate: z.boolean().default(false),
  /** True once the person has agreed to an update that would otherwise ask. */
  confirm: z.boolean().default(false),
})

/** Plain words per package problem, so the install dialog can say what to fix. */
const PROBLEM_MESSAGE: Readonly<Record<PackageProblem['kind'], string>> = {
  missing_file: 'The package is missing a file it must contain.',
  unknown_token: 'The package sets a token this app does not have.',
  asset_too_large: 'An image in the package is too large.',
  asset_type: 'The package contains an image type themes cannot use.',
  package_too_large: 'The package is too large to install.',
  hash_mismatch: 'A file in the package does not match its recorded hash.',
  executable_content: 'The package contains script or a remote link, which a theme may not.',
  bad_version: 'The version is not a semantic version such as 1.2.3.',
}

function describe(problem: PackageProblem): { kind: string; path?: string; message: string } {
  return {
    kind: problem.kind,
    path: 'path' in problem ? problem.path : undefined,
    message: PROBLEM_MESSAGE[problem.kind],
  }
}

/**
 * The row as a surface needs it. A rollback is offered while the replaced version is still on the
 * row: this store has no expiry window of its own, and the repo spends the replaced version the
 * moment a rollback uses it.
 */
function view(row: OnlineThemeRow) {
  return {
    themeId: row.themeId,
    name: row.name,
    version: row.version,
    author: row.author,
    license: row.license,
    rtl: row.rtl === 1,
    previousVersion: row.previousVersion,
    rollbackAvailable: row.previousVersion !== null,
    updatedAt: row.updatedAt,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // Themes carry a workspace (#7089): the list showed every workspace's installed themes.
  const themes = listInstalledThemes(undefined, writeScope(principal)).map(view)
  return Response.json({ ok: true, themes })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)

  if (body.action === 'rollback') {
    const manifest = body.manifest
    if (!manifest) {
      return Response.json({ ok: false, error: 'A theme id is required.' }, { status: 400 })
    }
    const row = rollbackTheme(manifest.id)
    if (!row) {
      return Response.json(
        {
          ok: false,
          code: 'nothing_to_roll_back',
          error: 'There is no earlier version to go back to.',
        },
        { status: 409 },
      )
    }
    return Response.json({ ok: true, theme: view(row) })
  }

  if (body.action === 'remove') {
    const manifest = body.manifest
    if (!manifest) {
      return Response.json({ ok: false, error: 'A theme id is required.' }, { status: 400 })
    }
    const removed = removeTheme(manifest.id)
    return Response.json({ ok: removed, code: removed ? undefined : 'not_installed' })
  }

  const manifest = body.manifest as ThemeManifest | undefined
  const tokens = body.tokens
  if (!manifest || !tokens) {
    return Response.json(
      { ok: false, error: 'A package needs a manifest and its tokens.' },
      { status: 400 },
    )
  }

  const problems = validatePackage({
    manifest,
    tokens,
    contents: body.contents,
    receivedHashes: body.receivedHashes,
  })
  const problem = installRefusal(problems)
  if (problem) {
    return Response.json(
      {
        ok: false,
        code: 'package_refused',
        problem: describe(problem),
        problems: problems.map(describe),
      },
      { status: 422 },
    )
  }

  const existing = getInstalledTheme(manifest.id)

  if (existing) {
    // Rule 5: a new major version installs beside the old one. This table keeps one row per theme
    // id, so say that plainly instead of replacing what the person has.
    if (installTarget(existing.version, manifest.version) === 'side_by_side') {
      return Response.json(
        {
          ok: false,
          code: 'side_by_side_required',
          error:
            'A new major version installs beside the one you have. Installing two versions of one theme is not built yet.',
        },
        { status: 409 },
      )
    }

    const check = checkVersionBump({
      claimed: body.claimedBump as Bump,
      previousTokens: existing.tokens,
      nextTokens: tokens,
      previousPaletteBase: String(existing.manifest.paletteBase ?? ''),
      nextPaletteBase: manifest.paletteBase,
    })
    if (!check.ok) {
      return Response.json(
        {
          ok: false,
          code: 'dishonest_bump',
          required: check.required,
          removed: check.removed,
          added: check.added,
          error: `This change needs a ${check.required} version bump.`,
        },
        { status: 422 },
      )
    }

    const mode = applyMode(
      {
        id: existing.themeId,
        version: existing.version,
        autoUpdate: body.autoUpdate,
        previousVersion: existing.previousVersion,
        previousExpiresAt: null,
      },
      check.required,
    )
    if (mode === 'ask' && !body.confirm) {
      return Response.json(
        {
          ok: false,
          code: 'confirmation_required',
          required: check.required,
          error: 'This update needs your agreement before it replaces what you have.',
        },
        { status: 409 },
      )
    }
  }

  const row = installTheme(writeScope(principal), {
    themeId: manifest.id,
    name: manifest.name,
    version: manifest.version,
    author: manifest.author,
    license: manifest.license,
    manifest: manifest as unknown as Record<string, unknown>,
    tokens,
    rtl: manifest.rtl,
  })

  return Response.json({ ok: true, theme: view(row), rtl: rtlNote(manifest) })
})
