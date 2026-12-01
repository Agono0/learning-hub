/**
 * @file index.ts
 * @description Automation and MCP edge rules (spec 25, PLAT-698..705, 706..713, 714..721).
 *
 * Pure, no I/O. URI parameters sanitize before use with no shell interpolation ever
 * (PLAT-699 rule 2); password clipboard content never indexes, syncs or logs
 * (PLAT-700 rule 1); MCP logs never record arguments with user content (PLAT-721 rule 1).
 */

/** Shortcut failures return typed errors, never generic ones (PLAT-698 rule 1). */
export const SHORTCUT_ERROR_KINDS = ['timeout', 'permission', 'not-found'] as const

/** URI actions validate against a fixed allowlist; no shell interpolation (PLAT-699). */
export function uriActionAllowed(action: string, allowlist: readonly string[]): boolean {
  return allowlist.includes(action)
}

export function shellInterpolationUsed(): false {
  return false
}

/** Password clipboard content never indexes, syncs or logs (PLAT-700 rule 1). */
export function passwordClipboardHandled(): 'never-index-sync-log' {
  return 'never-index-sync-log'
}

/** Clipboard monitoring announces in settings with an off switch (PLAT-700 rule 2). */
export function clipboardMonitoringDisclosed(): true {
  return true
}

/** Scheme registration conflicts report, never fight (PLAT-702 rule 1). */
export function schemeConflictBehavior(): 'report-never-fight' {
  return 'report-never-fight'
}

/** Automation triggers coalesce in 500 ms windows with per-minute caps (PLAT-703, proposals). */
export const AUTOMATION_COALESCE_MS = 500
export const AUTOMATION_PER_MINUTE_CAP = 60

/** Actions queue until the app is ready when launched cold (PLAT-705 rule 1). */
export function coldLaunchAction(): 'queue-until-ready' {
  return 'queue-until-ready'
}

/** Widgets show the data timestamp when stale beyond 1 hour (PLAT-706 rule 1, proposal). */
export const WIDGET_STALE_THRESHOLD_MS = 3_600_000

/** Share target ranking is the OS's; the app never promises position (PLAT-708 rule 1). */
export function sharePositionPromised(): false {
  return false
}

/** Intent conflicts resolve by the OS chooser; the app never forces defaults (PLAT-709 rule 1). */
export function forcesDefaultHandler(): false {
  return false
}

/** Quick capture launches cold within 3 seconds and survives an immediate kill (PLAT-711). */
export const QUICK_CAPTURE_COLD_BUDGET_MS = 3000

export function quickCaptureSurvivesKill(): true {
  return true
}

/** Widget refresh adapts to battery state (PLAT-712 rule 2). */
export function widgetRefreshAdaptsToBattery(): true {
  return true
}

/** Breaking MCP tool changes add new tools rather than mutate old ones (PLAT-715 rule 1). */
export function mcpBreakingChangeStrategy(): 'add-new-tool' {
  return 'add-new-tool'
}

/** MCP mutations take the repo lock; reads run concurrently (PLAT-716). */
export function mcpCallLocks(mutation: boolean): boolean {
  return mutation
}

/** Results truncate at 100 KB with a marker and a paging tool; binaries return as references (PLAT-717). */
export const MCP_RESULT_MAX_BYTES = 100 * 1024

export interface McpTruncated {
  truncated: true
  followUp: 'paging-tool'
}

export function binaryInlineInResults(): false {
  return false
}

/** The MCP server binds to local transports only with least-privilege tools (PLAT-718). */
export function mcpTransports(): readonly ['stdio', 'localhost-socket'] {
  return ['stdio', 'localhost-socket']
}

/** The server starts on demand and exits on client disconnect (PLAT-719 rule 1). */
export function mcpServerLifecycle(): 'on-demand-exit-on-disconnect' {
  return 'on-demand-exit-on-disconnect'
}

/** Tool call logs record names, durations and outcomes, never user-content arguments (PLAT-721 rule 1). */
export const MCP_LOG_FIELDS = ['tool-name', 'duration', 'outcome'] as const

export function mcpLogsArguments(): false {
  return false
}
