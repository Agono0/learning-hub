'use client'

/**
 * Workspace policy (spec 15.4, unit C8). The three switches that decide what a member may do
 * outside this workspace, and how long a signed-in session lasts. Each switch states what keeps
 * working while it is off, because a switch that only says "off" invites the wrong fear: turning
 * publishing off does not take anything down, and turning export off does not stop a member
 * exporting their own data.
 *
 * The rules are core's (`POLICY_SWITCHES`, `parsePolicyState`, `SESSION_TIMEOUT_HOURS`,
 * `sessionTimeoutNote`), the write path is the workspace settings endpoint that already validates,
 * plan-gates and audits every write, and the panel only renders what those two say.
 */
import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import {
  POLICY_SWITCHES,
  POLICY_SWITCH_KEYS,
  parsePolicyState,
  type PolicyState,
  type PolicySwitchKey,
} from '@learning-hub/core/workspace/policy-switches'
import {
  SESSION_TIMEOUT_HOURS,
  sessionTimeoutNote,
} from '@learning-hub/core/workspace/session-timeout'
import { Callout, Panel, SelectField, Skeleton, Toggle } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import './workspace-admin-lane-catalogs'

interface SettingsResponse {
  /** Rows of { key, value }: the settings endpoint returns the stored rows, not a map. */
  values?: Array<{ key: string; value: unknown }>
}

export function PolicyPanel({ workspaceId, t }: PanelProps) {
  const [policy, setPolicy] = useState<PolicyState | null>(null)
  const [maxAgeHours, setMaxAgeHours] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<SettingsResponse>('/api/admin/settings', { workspaceId })
      const values = Object.fromEntries((body.values ?? []).map((row) => [row.key, row.value]))
      setPolicy(parsePolicyState(values as Partial<Record<PolicySwitchKey, boolean | null>>))
      const session = values['security.session'] as { maxAgeHours?: unknown } | undefined
      setMaxAgeHours(typeof session?.maxAgeHours === 'number' ? session.maxAgeHours : 168)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setLoaded(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const write = useCallback(
    async (key: string, value: unknown) => {
      setNotice(null)
      try {
        await apiSend('/api/admin/settings', 'PATCH', { workspaceId, key, value })
        setNotice(t('l7.admin.policy.saved'))
        setFailed(false)
        await load()
      } catch (error) {
        setFailed(true)
        if (error instanceof HubApiError && error.message) setNotice(error.message)
      }
    },
    [load, t, workspaceId],
  )

  if (!loaded) return <Skeleton className="h-64 w-full" />

  return (
    <Panel
      title={t('l7.admin.tab.policy')}
      description={t('l7.admin.policy.intro')}
      icon={<ShieldCheck className="h-5 w-5" />}
    >
      {failed && <Callout tone="danger">{t('l7.admin.policy.failed')}</Callout>}
      {notice && <Callout tone="info">{notice}</Callout>}

      <div className="flex flex-col gap-4">
        {POLICY_SWITCH_KEYS.map((key) => (
          <Toggle
            key={key}
            checked={policy?.[key] ?? true}
            label={POLICY_SWITCHES[key].label}
            description={POLICY_SWITCHES[key].keepsWorking}
            onChange={(next) => void write(POLICY_SWITCHES[key].settingKey, next)}
          />
        ))}

        <SelectField
          label={t('l7.admin.policy.session')}
          hint={sessionTimeoutNote({ maxAgeHours })}
          value={maxAgeHours === null ? 'off' : String(maxAgeHours)}
          onChange={(event) =>
            void write('security.session', {
              maxAgeHours: event.target.value === 'off' ? null : Number(event.target.value),
            })
          }
        >
          {SESSION_TIMEOUT_HOURS.map((hours) => (
            <option
              key={hours === null ? 'off' : hours}
              value={hours === null ? 'off' : String(hours)}
            >
              {hours === null ? t('l7.admin.policy.sessionOff') : `${hours} h`}
            </option>
          ))}
        </SelectField>
      </div>
    </Panel>
  )
}
