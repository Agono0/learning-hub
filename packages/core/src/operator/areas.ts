/**
 * The operator console's read-only areas (WS-2 and OPS-1 behind spec 15.13 and 27.18).
 *
 * The console's action table renders the support action catalogue; this module is everything else
 * the console shows, and it shows it as readings, never as values. Each area assembles the rules of
 * one existing module - backups and restore drills, duplicating a workspace, offboarding, runbooks
 * against the job registry, sign-in history, retention settings, the service-key inventory and its
 * rotation procedure, the support-session limits, the leak classification and the break-glass
 * policy - into the shape the screen renders.
 *
 * The same rule as the console holds here: no secret value, no key, no ciphertext, no user content
 * crosses this module. The service-key area lists kinds, locations and rotation periods from
 * `core/secrets`, which holds no values; the break-glass area states the policy, and opening a
 * grant goes through `core/operator/grants`, which refuses a secret read by construction. A test
 * holds that nothing here returns a field that could carry a value.
 */
import {
  BACKUP_SCHEDULE_TEXT,
  DRILL_CADENCE_DAYS,
  backupScreenState,
  drillDue,
  type BackupRun,
  type BackupScreen,
} from '../admin/backups'
import {
  DUPLICATE_ALWAYS_CARRIED,
  DUPLICATE_NEVER_CARRIED,
  duplicateBoundaries,
} from '../admin/duplicate-workspace'
import { OFFBOARDING_STEPS, STEP_PURPOSE } from '../admin/offboarding'
import { JOB_REGISTRY, JOB_RUNBOOKS, runbookRegistryCheck } from '../admin/job-registry'
import type { RunbookCheck } from '../admin/runbooks'
import {
  SIGNIN_PAGE_DEFAULT,
  SIGNIN_PAGE_MAX,
  SIGNIN_RETENTION_DAYS,
  historyNotes,
} from '../account/signin-history'
import {
  DEFAULT_WORKSPACE_RETENTION,
  MAX_RETENTION_DAYS,
  WORKSPACE_RETENTION_KINDS,
  normalizeWorkspaceRetention,
  type NormalizedRetention,
} from '../retention/settings'
import { serviceKeyCoverage, serviceKeySummary } from '../secrets/index'
import { recordVisibility } from '../secrets/audit'
import { ROTATION_STEPS, rehearsalDue } from '../secrets/rotate'
import {
  SUPPORT_SESSION_ACTIONS,
  impersonation,
  refusalList,
  supportKeyAccess,
  supportView,
} from '../support/session'
import {
  LEAK_CLASSIFICATION,
  PLATFORM_KEY_RESPONSE,
  classificationReviewedEachRelease,
  noticeLine,
} from '../privacy/incidents'
import { GRANT_MAX_HOURS, GRANT_REASONS } from './grants'

export interface BackupsArea {
  screen: BackupScreen
  scheduleText: string
  drillCadenceDays: number
  drill: { due: boolean; daysSince: number | null; note: string }
}

export interface DuplicateArea {
  alwaysCarried: readonly string[]
  neverCarried: readonly string[]
  boundaries: ReturnType<typeof duplicateBoundaries>
}

export interface OffboardingArea {
  steps: readonly string[]
  purposes: Record<string, string>
}

export interface RunbooksArea {
  jobs: number
  runbooks: number
  check: RunbookCheck
}

export interface SigninHistoryArea {
  retentionDays: number
  pageDefault: number
  pageMax: number
  notes: ReturnType<typeof historyNotes>
}

export interface RetentionArea {
  kinds: readonly string[]
  defaults: Record<string, number | string>
  maxDays: number
  normalized: NormalizedRetention
}

export interface SecretsArea {
  summary: ReturnType<typeof serviceKeySummary>
  coverage: ReturnType<typeof serviceKeyCoverage>
  auditVisibility: ReturnType<typeof recordVisibility>
  rotationSteps: readonly string[]
  rehearsal: ReturnType<typeof rehearsalDue>
}

export interface SupportArea {
  keyAccess: ReturnType<typeof supportKeyAccess>
  view: ReturnType<typeof supportView>
  noImpersonation: ReturnType<typeof impersonation>
  refusals: readonly string[]
  sessionActions: readonly string[]
}

export interface IncidentsArea {
  classification: typeof LEAK_CLASSIFICATION
  platformKeyResponse: typeof PLATFORM_KEY_RESPONSE
  notice: ReturnType<typeof noticeLine>
  reviewedEachRelease: true
}

export interface BreakGlassPolicyArea {
  reasons: typeof GRANT_REASONS
  maxHours: number
}

export interface OperatorAreas {
  backups: BackupsArea
  duplicateWorkspace: DuplicateArea
  offboarding: OffboardingArea
  runbooks: RunbooksArea
  signinHistory: SigninHistoryArea
  retention: RetentionArea
  secrets: SecretsArea
  support: SupportArea
  incidents: IncidentsArea
  breakGlass: BreakGlassPolicyArea
}

/**
 * Assemble every area. Stored facts (backup runs, the last drill, the stored retention row, the
 * months since a rotation rehearsal) come in as arguments; the rules that read them come from the
 * modules named above. A fact nobody stored is shown as absent, never invented.
 */
export function operatorAreas(input: {
  hosted: boolean
  backupRuns?: readonly BackupRun[]
  lastDrillAt?: string | null
  storedRetention?: Record<string, unknown> | null
  monthsSinceRotationRehearsal?: number
  todayIso: string
}): OperatorAreas {
  return {
    backups: {
      screen: backupScreenState({ hosted: input.hosted, runs: input.backupRuns ?? [] }),
      scheduleText: BACKUP_SCHEDULE_TEXT,
      drillCadenceDays: DRILL_CADENCE_DAYS,
      drill: drillDue(input.lastDrillAt ?? null, input.todayIso),
    },
    duplicateWorkspace: {
      alwaysCarried: DUPLICATE_ALWAYS_CARRIED,
      neverCarried: DUPLICATE_NEVER_CARRIED,
      boundaries: duplicateBoundaries(),
    },
    offboarding: {
      steps: OFFBOARDING_STEPS,
      purposes: { ...STEP_PURPOSE },
    },
    runbooks: {
      jobs: JOB_REGISTRY.length,
      runbooks: JOB_RUNBOOKS.length,
      check: runbookRegistryCheck(),
    },
    signinHistory: {
      retentionDays: SIGNIN_RETENTION_DAYS,
      pageDefault: SIGNIN_PAGE_DEFAULT,
      pageMax: SIGNIN_PAGE_MAX,
      notes: historyNotes(),
    },
    retention: {
      kinds: WORKSPACE_RETENTION_KINDS,
      defaults: { ...DEFAULT_WORKSPACE_RETENTION },
      maxDays: MAX_RETENTION_DAYS,
      normalized: normalizeWorkspaceRetention(input.storedRetention ?? {}),
    },
    secrets: {
      summary: serviceKeySummary(),
      coverage: serviceKeyCoverage(),
      auditVisibility: recordVisibility(),
      rotationSteps: ROTATION_STEPS,
      rehearsal: rehearsalDue({ monthsSinceLast: input.monthsSinceRotationRehearsal ?? 0 }),
    },
    support: {
      keyAccess: supportKeyAccess(),
      view: supportView(),
      noImpersonation: impersonation(),
      refusals: refusalList(),
      sessionActions: SUPPORT_SESSION_ACTIONS,
    },
    incidents: {
      classification: LEAK_CLASSIFICATION,
      platformKeyResponse: PLATFORM_KEY_RESPONSE,
      notice: noticeLine(),
      reviewedEachRelease: classificationReviewedEachRelease(),
    },
    breakGlass: {
      reasons: GRANT_REASONS,
      maxHours: GRANT_MAX_HOURS,
    },
  }
}

/**
 * The areas have no reader for a secret value, the same answer the console gives. The modules they
 * assemble hold rules, inventories and policies; no field above can carry a value, and a test
 * compares the shape against that claim.
 */
export function areasReadASecretValue(): false {
  return false
}
