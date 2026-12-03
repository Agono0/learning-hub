import { describe, expect, it } from 'vitest'
import {
  AUTOMATION_COALESCE_MS,
  AUTOMATION_PER_MINUTE_CAP,
  MCP_LOG_FIELDS,
  MCP_RESULT_MAX_BYTES,
  QUICK_CAPTURE_COLD_BUDGET_MS,
  SHORTCUT_ERROR_KINDS,
  WIDGET_STALE_THRESHOLD_MS,
  binaryInlineInResults,
  clipboardMonitoringDisclosed,
  coldLaunchAction,
  forcesDefaultHandler,
  mcpBreakingChangeStrategy,
  mcpCallLocks,
  mcpLogsArguments,
  mcpServerLifecycle,
  mcpTransports,
  passwordClipboardHandled,
  quickCaptureSurvivesKill,
  schemeConflictBehavior,
  sharePositionPromised,
  shellInterpolationUsed,
  uriActionAllowed,
  widgetRefreshAdaptsToBattery,
} from '../src/platform-automation-edge'

describe('desktop automation', () => {
  it('types shortcut errors and sanitizes URIs (PLAT-698, PLAT-699)', () => {
    expect(SHORTCUT_ERROR_KINDS).toEqual(['timeout', 'permission', 'not-found'])
    expect(uriActionAllowed('open', ['open', 'capture'])).toBe(true)
    expect(uriActionAllowed('delete-all', ['open'])).toBe(false)
    expect(shellInterpolationUsed()).toBe(false)
  })

  it('protects password clipboard content with disclosure (PLAT-700)', () => {
    expect(passwordClipboardHandled()).toBe('never-index-sync-log')
    expect(clipboardMonitoringDisclosed()).toBe(true)
  })

  it('reports scheme conflicts and bounds automation rates (PLAT-702, PLAT-703)', () => {
    expect(schemeConflictBehavior()).toBe('report-never-fight')
    expect(AUTOMATION_COALESCE_MS).toBe(500)
    expect(AUTOMATION_PER_MINUTE_CAP).toBe(60)
    expect(coldLaunchAction()).toBe('queue-until-ready')
  })
})

describe('mobile automation', () => {
  it('marks stale widgets and never promises share position (PLAT-706, PLAT-708)', () => {
    expect(WIDGET_STALE_THRESHOLD_MS).toBe(3600000)
    expect(sharePositionPromised()).toBe(false)
    expect(forcesDefaultHandler()).toBe(false)
  })

  it('keeps quick capture fast and kill-safe with battery-aware widgets (PLAT-711, PLAT-712)', () => {
    expect(QUICK_CAPTURE_COLD_BUDGET_MS).toBe(3000)
    expect(quickCaptureSurvivesKill()).toBe(true)
    expect(widgetRefreshAdaptsToBattery()).toBe(true)
  })
})

describe('mcp', () => {
  it('adds tools for breaking changes and locks mutations only (PLAT-715, PLAT-716)', () => {
    expect(mcpBreakingChangeStrategy()).toBe('add-new-tool')
    expect(mcpCallLocks(true)).toBe(true)
    expect(mcpCallLocks(false)).toBe(false)
  })

  it('truncates results with references for binaries (PLAT-717)', () => {
    expect(MCP_RESULT_MAX_BYTES).toBe(102400)
    expect(binaryInlineInResults()).toBe(false)
  })

  it('binds locally with on-demand lifecycle (PLAT-718, PLAT-719)', () => {
    expect(mcpTransports()).toEqual(['stdio', 'localhost-socket'])
    expect(mcpServerLifecycle()).toBe('on-demand-exit-on-disconnect')
  })

  it('logs outcomes, never user-content arguments (PLAT-721)', () => {
    expect(MCP_LOG_FIELDS).toEqual(['tool-name', 'duration', 'outcome'])
    expect(mcpLogsArguments()).toBe(false)
  })
})
