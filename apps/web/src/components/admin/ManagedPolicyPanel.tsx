'use client'

/**
 * Managed policy (spec 25, PLAT-270..273, PLAT-618..625), on `/settings/admin`.
 *
 * What an organization has switched off for this workspace, and when each change takes effect. The
 * rules are core's (`featureCodePathAllowed`, `policyApplyTiming`, `decideSyncPolicy`,
 * `readManagedUpdatePolicy`, `effectiveUpdateChannel`, `updateCheckAllowed`, `buildInstallAllowed`,
 * `policyEffectPoint`, `unenrollSetting`, `managedSettingsLine`, `organizationEndpointAllowed`,
 * `existingDataReadable`), and the write is the workspace settings endpoint that validates the
 * payload with the same parser the device uses before it stores anything.
 *
 * The point of the screen is that a switch states what it does to the code path, not only to a
 * control: hiding a button is not enforcement.
 */
import { useCallback, useEffect, useState } from 'react'
import { ShieldHalf } from 'lucide-react'
import {
  POLICY_CONTROLLED_FEATURES,
  POLICY_SCHEMA,
  buildInstallAllowed,
  decideSyncPolicy,
  effectiveUpdateChannel,
  existingDataReadable,
  featureCodePathAllowed,
  managedSettingsLine,
  organizationEndpointAllowed,
  parsePolicyPayload,
  policyApplyTiming,
  policyEffectPoint,
  readManagedUpdatePolicy,
  unenrollSetting,
  updateCheckAllowed,
  type UpdateChannel,
} from '@learning-hub/core/platform-policy'
import { Badge, Button, Callout, Panel, SelectField, Skeleton, Toggle } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import './admin-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type PolicyValues = Record<string, boolean | string>

interface SettingsResponse {
  values?: Array<{ key: string; value: unknown }>
}

const FEATURE_KEYS: Record<string, string> = {
  'local-sync': 'local-sync.disabled',
  export: 'export.disabled',
  'diagnostics-export': 'diagnostics-export.disabled',
}

export function ManagedPolicyPanel({
  workspaceId,
  t,
}: {
  workspaceId: string
  t: (key: string, params?: Record<string, string | number>) => string
}) {
  const [values, setValues] = useState<PolicyValues>({})
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [managed, setManaged] = useState(false)
  const [network, setNetwork] = useState({ managed: false, metered: false })

  const load = useCallback(async () => {
    try {
      const payload = await apiGet<SettingsResponse>('/api/admin/settings', { workspaceId })
      const stored = (payload.values ?? []).find((row) => row.key === 'managed.policy')?.value
      const parsed = parsePolicyPayload((stored as Record<string, unknown>) ?? {})
      setValues(parsed.values)
      setManaged(Object.keys(parsed.values).length > 0)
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

  const write = async (next: PolicyValues) => {
    try {
      await apiSend<unknown>('/api/admin/settings', 'PATCH', {
        workspaceId,
        key: 'managed.policy',
        value: next,
      })
      setValues(next)
      setManaged(Object.keys(next).length > 0)
      setRefusal(null)
      setSaved(true)
    } catch (error) {
      setSaved(false)
      setRefusal(writeFailureText(error, 'failure.what.change'))
    }
  }

  const setKey = (key: string, value: boolean | string) => {
    const next: PolicyValues = { ...values, [key]: value }
    void write(next)
  }

  if (!loaded) return <Skeleton className="h-32 w-full" />
  if (failed)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )

  const updatePolicy = readManagedUpdatePolicy(values)
  const sync = decideSyncPolicy(values, network)
  const userChoice: UpdateChannel = 'beta'

  return (
    <div className="space-y-4">
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {saved && !refusal ? <Callout tone="success">{t('c8.saved')}</Callout> : null}

      <Panel
        title={t('c8.mp.title')}
        actions={
          managed ? (
            <Badge tone="accent">{managedSettingsLine(true) ?? t('c8.mp.managedLine')}</Badge>
          ) : null
        }
      >
        <p className="text-sm text-tertiary">{t('c8.mp.body')}</p>
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-start font-medium">{t('c8.mp.feature')}</th>
              <th className="text-start font-medium">{t('c8.mp.codePath')}</th>
              <th className="text-start font-medium">{t('c8.mp.timing')}</th>
            </tr>
          </thead>
          <tbody>
            {POLICY_CONTROLLED_FEATURES.map((feature) => {
              const key = FEATURE_KEYS[feature]
              const disabled = values[key] === true
              return (
                <tr key={feature}>
                  <td className="py-2">
                    <Toggle
                      checked={disabled}
                      label={feature}
                      onChange={(next) => setKey(key, next)}
                    />
                  </td>
                  <td>
                    {featureCodePathAllowed(feature, disabled ? [feature] : [])
                      ? t('c8.mp.allowed')
                      : t('c8.mp.refused')}
                  </td>
                  <td className="text-xs text-tertiary">{policyApplyTiming(key)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="text-xs text-tertiary">{t('c8.mp.existing')}</p>
      </Panel>

      <Panel title={t('c8.mp.sync')}>
        <div className="flex flex-wrap gap-4">
          <Toggle
            checked={values['sync.managed-networks-only'] === true}
            label="sync.managed-networks-only"
            onChange={(next) => setKey('sync.managed-networks-only', next)}
          />
          <Toggle
            checked={values['sync.off-on-metered'] === true}
            label="sync.off-on-metered"
            onChange={(next) => setKey('sync.off-on-metered', next)}
          />
          <Toggle
            checked={network.managed}
            label="this network is managed"
            onChange={(next) => setNetwork({ ...network, managed: next })}
          />
          <Toggle
            checked={network.metered}
            label="this network is metered"
            onChange={(next) => setNetwork({ ...network, metered: next })}
          />
        </div>
        <p className="text-sm">
          {sync.syncAllowed
            ? t('c8.mp.syncAllowed')
            : t('c8.mp.syncBlocked', { reason: sync.reason ?? 'policy' })}
        </p>
      </Panel>

      <Panel title={t('c8.mp.updates')}>
        <SelectField
          label={t('c8.mp.channel')}
          value={String(values['update.channel'] ?? POLICY_SCHEMA['update.channel'].default)}
          onChange={(event) => setKey('update.channel', event.target.value)}
        >
          <option value="stable">stable</option>
          <option value="beta">beta</option>
        </SelectField>
        <Toggle
          checked={values['update.paused'] === true}
          label={t('c8.mp.paused')}
          onChange={(next) => setKey('update.paused', next)}
        />
        <p className="text-sm">
          {updateCheckAllowed(updatePolicy) ? t('c8.mp.checkAllowed') : t('c8.mp.checkPaused')}
        </p>
        <p className="text-sm">
          {buildInstallAllowed({ channel: userChoice }, updatePolicy)
            ? t('c8.mp.install', { channel: effectiveUpdateChannel(userChoice, updatePolicy) })
            : t('c8.mp.installRefused', { channel: userChoice })}
        </p>
        <p className="text-xs text-tertiary">{t('c8.mp.effect')}</p>
        <p className="text-xs text-tertiary">
          {policyEffectPoint()} · {t('c8.mp.unenroll')}{' '}
          {unenrollSetting({ userChose: true, policyForced: true })}
        </p>
      </Panel>

      <Panel title={t('c8.mp.managedLine')}>
        <p className="text-sm">{t('c8.mp.organization')}</p>
        <p className="text-sm">{organizationEndpointAllowed() ? '—' : t('c8.mp.organization')}</p>
        <p className="text-xs text-tertiary">
          {existingDataReadable() ? t('c8.mp.existing') : null}
        </p>
        <ShieldHalf className="h-4 w-4 text-tertiary" aria-hidden />
      </Panel>
    </div>
  )
}
