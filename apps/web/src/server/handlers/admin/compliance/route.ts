/**
 * GET /api/admin/compliance?workspaceId= — the owner compliance checklist (CPL-001 to CPL-003,
 * spec 15.32).
 *
 * Every state is computed here, at read time, from the control that owns it: the agreement record
 * from the settings registry, the region from the workspace row, retention from the retention keys
 * and the audit trail's own retention read, two-factor and the allow-list from their security keys,
 * the audit log from the log itself, and the export path from the export policy. Nothing is stored
 * and nothing is switched from here.
 *
 * A control that throws while being read comes back `unknown` with the reason named, never a
 * guessed green (rule 5). The checklist keeps no score: `checklist()` returns `score: null` and the
 * screen renders the states, not a number.
 */
import { z } from 'zod'
import { getWorkspaceSettings, listWorkspaceAudit } from '@learning-hub/db/repos/workspace-admin'
import { auditRetentionDays } from '@learning-hub/db/repos/workspace-audit-trail'
import { TRASH_RETENTION_DAYS } from '@learning-hub/core/history-rules/trash'
import { readWorkspaceRegion } from '@learning-hub/db/repos/workspace-region'
import { AGREEMENT_LATEST_VERSION } from '@learning-hub/core/admin/agreements'
import {
  ITEM_COPY,
  checklist,
  checklistSnapshot,
  controlState,
  type ChecklistItem,
  type ControlReading,
} from '@learning-hub/core/admin/compliance'
import { enforcementWired } from '@learning-hub/core/admin/enforcement-wiring.generated'
import { workspaceNameOf } from '@/server/admin-console'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

/** One stored setting value, or undefined when this workspace never wrote it. */
function settingReader(workspaceId: string) {
  const rows = getWorkspaceSettings(workspaceId)
  return (key: string): unknown => rows.find((row) => row.key === key)?.value
}

/**
 * Read one control. A failed read is `unknown` with the item and the error named, which is the only
 * honest answer: the control may be on, but this read could not see it.
 */
function read(item: ChecklistItem, control: () => ControlReading): ControlReading {
  try {
    return control()
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return { item, state: 'unknown', detail: `The ${item} read failed: ${reason}` }
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // The checklist names the agreement record and the security policy, which is an owner read.
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId })
  const setting = settingReader(workspaceId)

  const readings: ControlReading[] = [
    read('agreement', () => {
      const stored = setting('admin.agreement') as
        { version?: number; acceptedAt?: string | null } | undefined
      const version = stored?.version ?? 0
      if (!version)
        return {
          item: 'agreement',
          state: 'off',
          detail: `No version has been accepted in this workspace; version ${AGREEMENT_LATEST_VERSION} is the latest.`,
        }
      if (version < AGREEMENT_LATEST_VERSION)
        return {
          item: 'agreement',
          state: 'partial',
          detail: `Version ${version} was accepted on ${stored?.acceptedAt ?? 'an unrecorded date'}; version ${AGREEMENT_LATEST_VERSION} is the latest and has not been accepted.`,
        }
      return {
        item: 'agreement',
        state: 'on',
        detail: `Version ${version} was accepted on ${stored?.acceptedAt ?? 'an unrecorded date'}.`,
      }
    }),

    read('region_pin', () => {
      const { region, assigned } = readWorkspaceRegion(workspaceId)
      return assigned
        ? {
            item: 'region_pin',
            state: 'partial',
            detail: `This workspace reads ${region}, but the region was assigned when it was created rather than chosen, and there is no move path.`,
          }
        : {
            item: 'region_pin',
            state: 'on',
            detail: `Content lives in ${region}, chosen at creation.`,
          }
    }),

    read('retention', () => {
      // The retention keys have registry defaults, so the rules are in force even when nobody set
      // them. The detail says which values are the defaults rather than calling that a gap.
      //
      // Trashed content is no longer one of them (#3811): its period is fixed by the deletion
      // policy, the purge reads that constant, and a stored `retentionTrashDays` would change
      // nothing. The line states the effective number rather than a setting no run reads.
      const archives = setting('retentionExportArchivesDays') as number | undefined
      const auditDays = auditRetentionDays(workspaceId)
      const archiveDays = archives ?? 30
      const unchanged = [archives === undefined ? 'export archives' : null].filter(
        (name): name is string => name !== null,
      )
      const tail = unchanged.length
        ? ` ${unchanged.join(' and ')} ${unchanged.length === 1 ? 'uses' : 'use'} the registry defaults this workspace has not changed.`
        : ''
      return {
        item: 'retention',
        state: 'on',
        detail: `Trashed content is deleted ${TRASH_RETENTION_DAYS} days after it was deleted, and a restore is possible only inside that window; the period is fixed and no workspace setting changes it. Export archives are kept ${archiveDays} days, audit events ${auditDays} days.${tail}`,
      }
    }),

    read('two_factor', () => {
      const policy = (setting('security.twoFactor') as
        { required?: boolean; graceDays?: number } | undefined) ?? {
        required: false,
        graceDays: 14,
      }
      if (!policy.required)
        return {
          item: 'two_factor',
          state: 'off',
          detail: 'The workspace policy does not require two-factor.',
        }
      // The policy is stored; whether it is enforced is measured, not remembered.
      const enforced = enforcementWired('two_factor')
      return {
        item: 'two_factor',
        state: controlState({ policyPresent: true, enforced }),
        detail: enforced
          ? `Two-factor is required, with ${policy.graceDays ?? 14} days of grace, and sign-in reads the requirement.`
          : `Two-factor is required, with ${policy.graceDays ?? 14} days of grace, but nothing on a sign-in path reads the requirement in this build, so it is recorded and not enforced.`,
      }
    }),

    read('ip_allow_list', () => {
      const policy = (setting('security.ipAllowlist') as { entries?: string[] } | undefined) ?? {
        entries: [],
      }
      const entries = policy.entries ?? []
      if (!entries.length)
        return {
          item: 'ip_allow_list',
          state: 'off',
          detail: 'The list is empty, which the registry documents as admitting every address.',
        }
      const enforced = enforcementWired('ip_allow_list')
      return {
        item: 'ip_allow_list',
        state: controlState({ policyPresent: true, enforced }),
        detail: enforced
          ? `${entries.length} ${entries.length === 1 ? 'range is' : 'ranges are'} allowed, and a request outside them is refused.`
          : `${entries.length} ${entries.length === 1 ? 'range is' : 'ranges are'} stored as allowed, but nothing on a request path checks a request against them in this build, so they are recorded and not enforced.`,
      }
    }),

    read('audit_log', () => {
      const events = listWorkspaceAudit(workspaceId, { limit: 5 })
      const days = auditRetentionDays(workspaceId)
      return events.length
        ? {
            item: 'audit_log',
            state: 'on',
            detail: `The log is recording, most recently ${events[0]?.at ?? 'at an unrecorded time'}; events are kept ${days} days.`,
          }
        : {
            item: 'audit_log',
            state: 'off',
            detail: 'No audit events have been recorded in this workspace yet.',
          }
    }),

    read('export_path', () => {
      // `policyExport` defaults to true: members may export workspace content themselves.
      const allowed = (setting('policyExport') as boolean | undefined) ?? true
      return allowed
        ? {
            item: 'export_path',
            state: 'on',
            detail:
              'Members can export workspace content themselves, and every member can always export their own data.',
          }
        : {
            item: 'export_path',
            state: 'off',
            detail:
              'Members cannot export workspace content here; leaving with the data depends on an owner doing it for them.',
          }
    }),
  ]

  const body = checklist(readings)
  const at = new Date().toISOString()
  const agreementVersion = (setting('admin.agreement') as { version?: number } | undefined)?.version
  const snapshot = checklistSnapshot({
    workspaceName: workspaceNameOf(workspaceId),
    at,
    // The screen that owns each item, from the module's own map, so the panel links rather than
    // repeating the paths.
    rows: body.rows.map((row) => ({ ...row, screen: ITEM_COPY[row.item].screen })),
    versions: agreementVersion ? { agreement: String(agreementVersion) } : {},
  })

  return Response.json({
    workspaceId,
    readBy: principal.actorId,
    readAt: at,
    // The screen that owns each item, from the module's own map, so the panel links rather than
    // repeating the paths.
    rows: body.rows.map((row) => ({ ...row, screen: ITEM_COPY[row.item].screen })),
    statement: body.statement,
    noScoreNote: body.noScoreNote,
    score: body.score,
    snapshot,
  })
})
