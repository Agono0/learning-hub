/**
 * The warnings a database page can carry on the publish sheet (SIT-003), one per
 * `l7.sites.databases.warning.*` sentence. Kept apart from `sites-api.ts` so the set can be read
 * without the transport: the sheet compares its catalog keys to this list, so a new code cannot
 * ship without its sentence in both locales (#6386).
 */
export const SITE_DATABASE_WARNING_CODES = ['column', 'empty', 'view'] as const

export type SiteDatabaseWarningCode = (typeof SITE_DATABASE_WARNING_CODES)[number]
