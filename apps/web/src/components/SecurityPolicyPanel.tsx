'use client'

/**
 * Settings > Security (spec 15.4 ADX-005 with 15.20 two-factor, 15.31 password policy, 15.40 SSO,
 * 15.44 sessions and 15.46 IP allow-list). One screen for the five policies a workspace owner sets.
 *
 * Every control writes through the workspace settings route, which validates the value against the
 * registry's own validator and audits the write, so this panel never decides what is valid: it sends
 * one policy and shows the refusal the server gives. Layout uses logical properties only, so it
 * mirrors in Arabic.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { TWO_FACTOR_GRACE_DAYS_OPTIONS } from '@learning-hub/core/admin/two-factor'
import { SSO_PROTOCOLS } from '@learning-hub/core/admin/sso'
import { TIMEOUT_OPTIONS_HOURS } from '@learning-hub/core/admin/session-policy'
import { Button, Callout, SelectField, Skeleton, TextField, Toggle } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

interface RegistryEntry {
  key: string
  type: string
  default: unknown
  effect: string
  minPlan: 'free' | 'pro' | null
}

interface SettingsPayload {
  registry: RegistryEntry[]
  values: { key: string; value: unknown }[]
}

interface TwoFactor {
  required: boolean
  graceDays: number
}
interface Sso {
  protocol: 'saml' | 'oidc'
  active: boolean
}
interface IpAllowlist {
  entries: string[]
}
interface SessionPolicyValue {
  maxAgeHours: number
}
interface PasswordPolicyValue {
  minLength: number
  breachCheck: boolean
  reuseHorizon: number
}

const SETTINGS_KEY = ['security', 'settings'] as const

export function SecurityPolicyPanel({ locale = 'en' }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const [refusal, setRefusal] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [newRange, setNewRange] = useState('')

  const workspace = useQuery<{ workspaces: { id: string }[] }>({
    queryKey: ['security', 'workspace'],
    queryFn: () => apiGet<{ workspaces: { id: string }[] }>('/api/workspaces'),
  })
  const workspaceId = workspace.data?.workspaces[0]?.id ?? null

  const settings = useQuery<SettingsPayload>({
    queryKey: [...SETTINGS_KEY, workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<SettingsPayload>(
        `/api/admin/settings?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
  })

  const save = useMutation({
    mutationFn: (input: { key: string; value: unknown }) =>
      apiSend<unknown>('/api/admin/settings', 'PATCH', { workspaceId, ...input }),
    onSuccess: () => {
      setRefusal(null)
      setSaved(true)
      void client.invalidateQueries({ queryKey: SETTINGS_KEY })
    },
    onError: (error: unknown) => {
      setSaved(false)
      setRefusal(error instanceof Error ? error.message : String(error))
    },
  })

  const current = <T,>(key: string, fallback: T): T => {
    const stored = settings.data?.values.find((row) => row.key === key)?.value
    return (stored as T | undefined) ?? fallback
  }
  const defaults = <T,>(key: string, fallback: T): T => {
    const entry = settings.data?.registry.find((row) => row.key === key)
    return (entry?.default as T | undefined) ?? fallback
  }
  const write = (key: string, value: unknown) => save.mutate({ key, value })

  if (workspace.isPending || settings.isPending) {
    return (
      <section className="space-y-3" dir={dir}>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  if (workspace.isError || settings.isError) {
    return (
      <div dir={dir}>
        <Callout tone="warning">{t('security.adminOnly')}</Callout>
      </div>
    )
  }

  const twoFactor = current<TwoFactor>(
    'security.twoFactor',
    defaults('security.twoFactor', {
      required: false,
      graceDays: 14,
    }),
  )
  const sso = current<Sso>(
    'security.sso',
    defaults('security.sso', {
      protocol: 'saml',
      active: false,
    }),
  )
  const allowlist = current<IpAllowlist>(
    'security.ipAllowlist',
    defaults('security.ipAllowlist', {
      entries: [],
    }),
  )
  const session = current<SessionPolicyValue>(
    'security.session',
    defaults('security.session', { maxAgeHours: 168 }),
  )
  const password = current<PasswordPolicyValue>(
    'security.passwordPolicy',
    defaults('security.passwordPolicy', { minLength: 12, breachCheck: true, reuseHorizon: 5 }),
  )

  const section = (title: string, body: string, children: React.ReactNode) => (
    <section className="space-y-3 rounded-lg border border-[var(--border)] p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-sm text-[var(--text-muted)]">{body}</p>
      {children}
    </section>
  )

  return (
    <div className="space-y-4" dir={dir}>
      <p className="text-sm text-[var(--text-muted)]">{t('security.intro')}</p>
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {saved && !refusal ? <Callout tone="success">{t('security.saved')}</Callout> : null}

      {section(
        t('security.twoFactor.title'),
        t('security.twoFactor.body'),
        <div className="space-y-3">
          <Toggle
            checked={twoFactor.required}
            label={t('security.twoFactor.required')}
            onChange={(required) => write('security.twoFactor', { ...twoFactor, required })}
          />
          <SelectField
            label={t('security.twoFactor.grace')}
            value={String(twoFactor.graceDays)}
            onChange={(event) =>
              write('security.twoFactor', {
                ...twoFactor,
                graceDays: Number(event.target.value),
              })
            }
          >
            {TWO_FACTOR_GRACE_DAYS_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {t('security.twoFactor.days', { days })}
              </option>
            ))}
          </SelectField>
        </div>,
      )}

      {section(
        t('security.sso.title'),
        t('security.sso.body'),
        <div className="space-y-3">
          <SelectField
            label={t('security.sso.protocol')}
            value={sso.protocol}
            onChange={(event) =>
              write('security.sso', {
                ...sso,
                protocol: event.target.value as Sso['protocol'],
              })
            }
          >
            {SSO_PROTOCOLS.map((protocol) => (
              <option key={protocol} value={protocol}>
                {protocol.toUpperCase()}
              </option>
            ))}
          </SelectField>
          <Toggle
            checked={sso.active}
            label={t('security.sso.active')}
            onChange={(active) => write('security.sso', { ...sso, active })}
          />
        </div>,
      )}

      {section(
        t('security.ip.title'),
        t('security.ip.body'),
        <div className="space-y-3">
          {allowlist.entries.length === 0 ? (
            <p className="text-sm">{t('security.ip.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {allowlist.entries.map((range) => (
                <li key={range} className="flex items-center justify-between gap-3">
                  <span dir="ltr" className="font-mono text-sm">
                    {range}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      write('security.ipAllowlist', {
                        entries: allowlist.entries.filter((entry) => entry !== range),
                      })
                    }
                  >
                    {t('security.ip.remove', { range })}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-end gap-2">
            <TextField
              label={t('security.ip.entry')}
              value={newRange}
              dir="ltr"
              onChange={(event) => setNewRange(event.target.value)}
            />
            <Button
              onClick={() => {
                const entry = newRange.trim()
                if (!entry) return
                write('security.ipAllowlist', { entries: [...allowlist.entries, entry] })
                setNewRange('')
              }}
            >
              {t('security.ip.add')}
            </Button>
          </div>
        </div>,
      )}

      {section(
        t('security.session.title'),
        t('security.session.body'),
        <SelectField
          label={t('security.session.window')}
          value={String(session.maxAgeHours)}
          onChange={(event) =>
            write('security.session', { maxAgeHours: Number(event.target.value) })
          }
        >
          {TIMEOUT_OPTIONS_HOURS.map((hours) => (
            <option key={hours} value={hours}>
              {hours === 0 ? t('security.session.browser') : t('security.session.hours', { hours })}
            </option>
          ))}
        </SelectField>,
      )}

      {section(
        t('security.password.title'),
        t('security.password.body'),
        <div className="space-y-3">
          <TextField
            label={t('security.password.minLength')}
            type="number"
            min={8}
            max={64}
            value={String(password.minLength)}
            onChange={(event) =>
              write('security.passwordPolicy', {
                ...password,
                minLength: Number(event.target.value),
              })
            }
          />
          <Toggle
            checked={password.breachCheck}
            label={t('security.password.breachCheck')}
            onChange={(breachCheck) =>
              write('security.passwordPolicy', { ...password, breachCheck })
            }
          />
          <TextField
            label={t('security.password.reuse')}
            type="number"
            min={0}
            max={24}
            value={String(password.reuseHorizon)}
            onChange={(event) =>
              write('security.passwordPolicy', {
                ...password,
                reuseHorizon: Number(event.target.value),
              })
            }
          />
        </div>,
      )}
    </div>
  )
}
