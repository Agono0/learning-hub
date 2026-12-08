/**
 * Installed community themes (spec 07.03 MKT-701).
 *
 * A theme package arrives as a manifest plus tokens, is validated by
 * `@learning-hub/core/online/theme-package` before it gets here, and lands as one row. The row
 * keeps the manifest whole so an update is diffed against what was installed, and keeps the version
 * it replaced so `theme-lifecycle.ts` can offer a rollback inside its window.
 */
import { desc, eq } from 'drizzle-orm'
import { inReadScope, requireContentScope, type ContentScope } from './content-scope'
import { getDb, type LearningHubDB } from '../client'
import { onlineThemes, type OnlineThemeRow } from '../schema'
import type { Transaction } from '../transaction'

/** Every function here accepts the shared handle or an open transaction. */
type Db = LearningHubDB | Transaction

export type { OnlineThemeRow }

/** Every installed theme, most recently touched first. */
export function listInstalledThemes(database?: Db, scope?: ContentScope): OnlineThemeRow[] {
  const conn = database ?? getDb()
  const query = conn.select().from(onlineThemes)
  // A theme installed in another named workspace is not this caller's (#7089).
  const rows = scope
    ? query.where(inReadScope(onlineThemes.workspaceId, scope.workspaceId))
    : query
  return rows.orderBy(desc(onlineThemes.updatedAt)).all()
}

export function getInstalledTheme(themeId: string, database?: Db): OnlineThemeRow | null {
  const conn = database ?? getDb()
  return conn.select().from(onlineThemes).where(eq(onlineThemes.themeId, themeId)).get() ?? null
}

export interface InstallThemeInput {
  themeId: string
  name: string
  version: string
  author: string
  license: string
  manifest: Record<string, unknown>
  tokens: Record<string, string>
  rtl: boolean
}

/**
 * Install a theme, or update the one already installed under this id.
 *
 * An update keeps the version and manifest it replaced, which is what a rollback restores; a first
 * install leaves both null. Returns the row as stored.
 */
export function installTheme(
  scope: ContentScope,
  input: InstallThemeInput,
  database?: Db,
): OnlineThemeRow {
  const workspaceId = requireContentScope(scope, 'installTheme')
  const conn = database ?? getDb()
  const now = new Date().toISOString()
  const existing = getInstalledTheme(input.themeId, conn)

  if (existing) {
    conn
      .update(onlineThemes)
      .set({
        name: input.name,
        version: input.version,
        author: input.author,
        license: input.license,
        manifest: input.manifest,
        tokens: input.tokens,
        rtl: input.rtl ? 1 : 0,
        previousVersion: existing.version,
        previousManifest: existing.manifest,
        previousTokens: existing.tokens,
        updatedAt: now,
      })
      .where(eq(onlineThemes.themeId, input.themeId))
      .run()
    return getInstalledTheme(input.themeId, conn) as OnlineThemeRow
  }

  conn
    .insert(onlineThemes)
    .values({
      workspaceId,
      themeId: input.themeId,
      name: input.name,
      version: input.version,
      author: input.author,
      license: input.license,
      manifest: input.manifest,
      tokens: input.tokens,
      rtl: input.rtl ? 1 : 0,
      installedAt: now,
      updatedAt: now,
    })
    .run()
  return getInstalledTheme(input.themeId, conn) as OnlineThemeRow
}

/**
 * Put back the version an update replaced, and forget it: one rollback per update, so a person
 * cannot walk back through a whole history by pressing it repeatedly.
 */
export function rollbackTheme(themeId: string, database?: Db): OnlineThemeRow | null {
  const conn = database ?? getDb()
  const existing = getInstalledTheme(themeId, conn)
  if (!existing || !existing.previousVersion) return null

  conn
    .update(onlineThemes)
    .set({
      version: existing.previousVersion,
      manifest: existing.previousManifest ?? existing.manifest,
      tokens: existing.previousTokens ?? existing.tokens,
      previousVersion: null,
      previousManifest: null,
      previousTokens: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(onlineThemes.themeId, themeId))
    .run()
  return getInstalledTheme(themeId, conn)
}

/** Remove an installed theme. Its files are the package's; the row is the install. */
export function removeTheme(themeId: string, database?: Db): boolean {
  const conn = database ?? getDb()
  const existing = getInstalledTheme(themeId, conn)
  if (!existing) return false
  conn.delete(onlineThemes).where(eq(onlineThemes.themeId, themeId)).run()
  return true
}
