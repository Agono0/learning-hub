/**
 * First-run workspace defaults (WCR-003, spec 15.12).
 *
 * A new workspace's defaults are READ FROM THEIR OWNING TABLES, never
 * restated as numbers in creation code (rule 1): settings from the
 * ADX-005 registry, limits from the ENT-001 limit table, retention from the
 * retention settings. This module composes those sources into the snapshot a
 * creation stores and the create screen shows BEFORE the workspace exists
 * (rule 6).
 *
 * Rules this module keeps:
 * - the default language is the CREATOR'S locale, not a fixed English
 *   default (rule 2), and the week start follows the creator's locale
 *   (rule 3);
 * - retention defaults to the LONGEST option (rule 4): a new workspace
 *   deletes nothing before its owner decided;
 * - notification defaults are on for the owner only, because there is nobody
 *   else yet (rule 5);
 * - the snapshot is stored on the workspace (`createdWith`), so a support
 *   question about an old workspace has an answer (rule 8) and a later
 *   default change provably affects new workspaces only (rule 7).
 */

import { WORKSPACE_SETTINGS } from './settings'

/** Locales whose week starts on Saturday in the catalog we ship. */
const SATURDAY_WEEK_START = /^ar\b/i

export interface CreatorLocale {
  /** BCP-47-ish tag the creator's device reports, e.g. "en", "ar-EG". */
  language: string
}

export interface WorkspaceDefaults {
  defaultLanguage: string
  weekStart: string
  retentionTrashDays: number
  retentionExportArchivesDays: number
  notifyNewMember: boolean
  /** The plan's limit set key the workspace starts with (ENT-001; free at creation, WCR-001 rule 2). */
  planId: 'free'
}

/**
 * The longest retention option the settings registry offers, per retention
 * key (rule 4). The registry's `default` is the conservative longest value
 * already; read it rather than restating a number here (rule 1).
 */
function registryDefault(key: string): unknown {
  const def = WORKSPACE_SETTINGS.find((s) => s.key === key)
  if (!def) throw new Error(`workspace defaults: settings registry has no "${key}"`)
  return def.default
}

/** The week start for a locale (rule 3): Arabic locales start Saturday. */
export function weekStartForLocale(language: string): string {
  return SATURDAY_WEEK_START.test(language) ? 'saturday' : 'monday'
}

/**
 * Compose the creation defaults for a creator locale.
 *
 * Every value names its owning source in the returned `sources` map, so the
 * create screen can say where each default came from and link to change it
 * after creation (rule 6).
 */
export function composeWorkspaceDefaults(creator: CreatorLocale): {
  defaults: WorkspaceDefaults
  sources: Record<string, string>
} {
  const defaults: WorkspaceDefaults = {
    defaultLanguage: creator.language,
    weekStart: weekStartForLocale(creator.language),
    retentionTrashDays: registryDefault('retentionTrashDays') as number,
    retentionExportArchivesDays: registryDefault('retentionExportArchivesDays') as number,
    notifyNewMember: true,
    planId: 'free',
  }
  return {
    defaults,
    sources: {
      defaultLanguage: "creator's locale (WCR-003 rule 2)",
      weekStart: "creator's locale (WCR-003 rule 3)",
      retentionTrashDays: 'workspace settings registry (ADX-005); longest option (WCR-003 rule 4)',
      retentionExportArchivesDays:
        'workspace settings registry (ADX-005); longest option (WCR-003 rule 4)',
      notifyNewMember: 'on for the owner only (WCR-003 rule 5)',
      planId: 'free plan at creation (WCR-001 rule 2); limits from the ENT-001 table',
    },
  }
}
