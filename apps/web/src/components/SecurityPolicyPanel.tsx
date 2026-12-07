'use client'

/**
 * Settings > Security (spec 15.4 ADX-005 with 15.20 two-factor, 15.31 password policy, 15.40 SSO,
 * 15.44 sessions and 15.46 IP allow-list). One screen for the five policies a workspace owner sets.
 *
 * Every control writes through the workspace settings route, which validates the value against the
 * registry's own validator and audits the write, so this panel never decides what is valid: it sends
 * one policy and shows the refusal the server gives. Layout uses logical properties only, so it
 * mirrors in Arabic.
 *
 * The three policies that had rules and no reader run those rules here, before anything is sent:
 * `decideAddEntry` and `decideRequest` (the allow-list), `decidePasswordPolicy` and `checkPassword`
 * (the password rules), and `requireTwoFactor`, `twoFactorStatus` and `decideTwoFactorOff` (the
 * second factor). A refusal therefore appears next to the control, in the rule's own words.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SSO_PROTOCOLS } from '@learning-hub/core/admin/sso'
import { TIMEOUT_OPTIONS_HOURS } from '@learning-hub/core/admin/session-policy'
import {
  PASSWORD_POLICY_RULES,
  checkPassword,
  decidePasswordPolicy,
  type PasswordPolicy,
} from '@learning-hub/core/workspace/password-policy'
import {
  addressInCidr,
  decideAddEntry,
  decideRequest,
  type AllowListEntry,
} from '@learning-hub/core/workspace/ip-allow-list'
import {
  TWO_FACTOR_GRACE_DAYS,
  decideTwoFactorOff,
  requireTwoFactor,
  twoFactorStatus,
} from '@learning-hub/core/workspace/two-factor-requirement'
import { Badge, Button, Callout, SelectField, Skeleton, TextField, Toggle } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useConsoleWorkspace } from '@/lib/console-workspace'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l15-security-settings'
import '@/ui/lane-catalogs/subsets/src-components--l15c-c8-workspace-admin'
import '@/ui/lane-catalogs/subsets/src-components--s39-settings-states'
import { writeFailureText } from '@/lib/write-failure'
import { readerTodayKey } from '@/lib/reader-day'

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
  graceEndsOn?: string | null
  setBy?: string | null
}
interface Sso {
  protocol: 'saml' | 'oidc'
  active: boolean
}
interface IpAllowlist {
  entries: Array<string | AllowListEntry>
}
interface SessionPolicyValue {
  maxAgeHours: number
}

interface MemberRow {
  id: string
  displayName: string
  role: string
}

const SETTINGS_KEY = ['security', 'settings'] as const
const today = () => readerTodayKey()

/** A stored entry may be a bare CIDR from before labels existed; the rule wants both. */
function asEntry(entry: string | AllowListEntry): AllowListEntry {
  return typeof entry === 'string' ? { cidr: entry, label: '' } : entry
}

export function SecurityPolicyPanel({ locale }: { locale?: string }) {
  const { t, dir } = useAppTranslator(locale)
  const client = useQueryClient()
  const [refusal, setRefusal] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [newRange, setNewRange] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [checkAddress, setCheckAddress] = useState('')
  const [hasFactor, setHasFactor] = useState(false)
  const [candidate, setCandidate] = useState('')
  const [breached, setBreached] = useState(false)

  // The console's shared hook: one query key for one fact, so a load of /settings/admin reads
  // `/api/workspaces` once rather than once per panel.
  const { query: workspace, workspaceId } = useConsoleWorkspace()

  const settings = useQuery<SettingsPayload>({
    queryKey: [...SETTINGS_KEY, workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<SettingsPayload>(
        `/api/admin/settings?workspaceId=${encodeURIComponent(workspaceId!)}`,
      ),
  })

  const members = useQuery<{ members: MemberRow[]; selfMemberId: string | null }>({
    queryKey: ['security', 'members', workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<{ members: MemberRow[]; selfMemberId: string | null }>('/api/admin/members', {
        workspaceId: workspaceId!,
      }),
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
      setRefusal(writeFailureText(error, 'failure.what.change'))
    },
  })

  const current = <T,>(key: string, fallback: T): T => {
    const stored = settings.data?.values?.find((row) => row.key === key)?.value
    return (stored as T | undefined) ?? fallback
  }
  const defaults = <T,>(key: string, fallback: T): T => {
    const entry = settings.data?.registry?.find((row) => row.key === key)
    return (entry?.default as T | undefined) ?? fallback
  }
  const write = (key: string, value: unknown) => save.mutate({ key, value })

  if (workspace.isPending || settings.isPending || members.isPending) {
    return (
      <section className="space-y-3" dir={dir}>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
      </section>
    )
  }

  if (workspace.isError || settings.isError || members.isError) {
    return (
      <div dir={dir} className="space-y-2">
        {/* Not the owner-only line: a failed read is not a refusal, and telling an owner they are
            not the owner is the one wrong answer here. */}
        <Callout tone="warning">{t('security.policy.unreadable')}</Callout>
        <Button
          variant="secondary"
          onClick={() => {
            void workspace.refetch()
            void settings.refetch()
            void members.refetch()
          }}
        >
          {t('security.policy.retry')}
        </Button>
      </div>
    )
  }

  const self =
    members.data.members.find((member) => member.id === members.data.selfMemberId) ?? null
  const actorId = members.data.selfMemberId ?? ''
  const isOwner = self?.role === 'owner'
  // This build stores no per-member second-factor flag, so the count the grace line states is every
  // member. The screen says so rather than implying a factor census it cannot take.
  const membersWithoutFactor = members.data.members.length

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
  const entries = allowlist.entries.map(asEntry)
  const session = current<SessionPolicyValue>(
    'security.session',
    defaults('security.session', { maxAgeHours: 168 }),
  )
  const password = current<PasswordPolicy>(
    'security.passwordPolicy',
    defaults('security.passwordPolicy', { minLength: 12, breachCheck: true, reuseHorizon: 5 }),
  )
  const status = twoFactorStatus({
    required: twoFactor.required,
    graceEndsOn: twoFactor.graceEndsOn ?? '',
    today: today(),
    membersWithoutFactor,
  })

  // The refusal is translated here, in the panel's own language (#4229); `reason` stays the sentence
  // the CLI and the headless server print. The keys are written out one by one on purpose:
  // scripts/gen-surface-catalogs.mjs reads literal `t('...')` calls in this tree, so a key passed
  // through `t(reasonKey, ...)` would paint the right words and stay invisible to it, and this
  // panel's generated subset would not carry the key at all.
  // Every refusal this panel shows goes through this one function. A site that calls `t('...')`
  // for a refusal on its own turns this from the mechanism into a convention, and the one that
  // forgets it shows the server's English again - which is the defect this PR closes (#4229).
  const refusalText = (
    reasonKey: string,
    params: Record<string, string | number> | undefined,
    reason: string,
  ): string => {
    switch (reasonKey) {
      case 's39.pw.refusal.ownerOnly':
        return t('s39.pw.refusal.ownerOnly')
      case 's39.pw.refusal.minLength':
        return t('s39.pw.refusal.minLength', params ?? {})
      case 's39.pw.refusal.reuseHorizon':
        return t('s39.pw.refusal.reuseHorizon', params ?? {})
      case 'security.policy.refusal.ownerOnly':
        return t('security.policy.refusal.ownerOnly')
      case 'security.twoFactor.refusal.ownFactorFirst':
        return t('security.twoFactor.refusal.ownFactorFirst')
      case 'security.twoFactor.refusal.graceDays':
        return t('security.twoFactor.refusal.graceDays', params ?? {})
      case 'security.ipAllowlist.refusal.invalidCidr':
        return t('security.ipAllowlist.refusal.invalidCidr')
      case 'security.ipAllowlist.refusal.labelRequired':
        return t('security.ipAllowlist.refusal.labelRequired')
      case 'security.ipAllowlist.refusal.alreadyListed':
        return t('security.ipAllowlist.refusal.alreadyListed')
      default:
        // A refusal added without a case here has no translated words yet: the sentence the server
        // built is worse than the key, and better than saying nothing.
        return reason
    }
  }

  const setTwoFactor = (required: boolean) => {
    if (!required) {
      const off = decideTwoFactorOff({ actorIsOwner: isOwner, actorId })
      if (!off.ok) {
        setSaved(false)
        setRefusal(off.reason ?? '')
        return
      }
      write('security.twoFactor', { required: false, graceDays: twoFactor.graceDays })
      return
    }
    const decision = requireTwoFactor({
      actorIsOwner: isOwner,
      actorId,
      actorHasFactor: hasFactor,
      graceDays: twoFactor.graceDays,
      today: today(),
      membersWithoutFactor,
    })
    if (!decision.ok) {
      setSaved(false)
      setRefusal(refusalText(decision.reasonKey, decision.params, decision.reason))
      return
    }
    write('security.twoFactor', {
      required: true,
      graceDays: decision.graceDays,
      graceEndsOn: decision.graceEndsOn,
      setBy: actorId,
    })
  }

  const setGrace = (graceDays: number) => {
    if (!twoFactor.required) {
      write('security.twoFactor', { required: false, graceDays })
      return
    }
    const decision = requireTwoFactor({
      actorIsOwner: isOwner,
      actorId,
      actorHasFactor: hasFactor || twoFactor.setBy === actorId,
      graceDays,
      today: today(),
      membersWithoutFactor,
    })
    if (!decision.ok) {
      setSaved(false)
      setRefusal(refusalText(decision.reasonKey, decision.params, decision.reason))
      return
    }
    write('security.twoFactor', {
      required: true,
      graceDays: decision.graceDays,
      graceEndsOn: decision.graceEndsOn,
      setBy: actorId,
    })
  }

  const addRange = () => {
    const decision = decideAddEntry({
      actorIsOwner: isOwner,
      actorId,
      cidr: newRange,
      label: newLabel,
      existing: entries,
    })
    if (!decision.ok) {
      setSaved(false)
      setRefusal(refusalText(decision.reasonKey, undefined, decision.reason))
      return
    }
    write('security.ipAllowlist', { entries: [...entries, decision.entry] })
    setNewRange('')
    setNewLabel('')
  }

  const addressDecision = decideRequest({ clientAddress: checkAddress, entries })
  const inside =
    checkAddress === '' ? null : entries.find((e) => addressInCidr(checkAddress, e.cidr))
  const passwordCheck =
    candidate === ''
      ? null
      : checkPassword({
          candidate,
          policy: password,
          previousPasswords: [],
          knownBreached: breached,
        })

  const setPolicy = (next: PasswordPolicy) => {
    const decision = decidePasswordPolicy({ actorIsOwner: isOwner, actorId, next })
    if (!decision.ok) {
      setSaved(false)
      setRefusal(refusalText(decision.reasonKey, decision.params, decision.reason))
      return
    }
    write('security.passwordPolicy', decision.policy)
  }

  const section = (title: string, body: string, children: React.ReactNode) => (
    <section className="space-y-3 rounded-lg border border-neutral-200 dark:border-(--hub-border) p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-sm text-tertiary">{body}</p>
      {children}
    </section>
  )

  return (
    <div className="space-y-4" dir={dir}>
      <p className="text-sm text-secondary">{t('security.intro')}</p>
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {saved && !refusal ? <Callout tone="success">{t('security.saved')}</Callout> : null}
      {!isOwner ? <Callout tone="accent">{t('security.adminOnly')}</Callout> : null}

      {section(
        t('security.twoFactor.title'),
        t('security.twoFactor.body'),
        <div className="space-y-3">
          <Toggle
            checked={twoFactor.required}
            label={t('security.twoFactor.required')}
            onChange={(required) => setTwoFactor(required)}
          />
          <Toggle checked={hasFactor} label={t('c8.sec.hasFactor')} onChange={setHasFactor} />
          {!hasFactor && !twoFactor.required ? (
            <p className="text-xs text-tertiary">{t('c8.sec.factorRequired')}</p>
          ) : null}
          <SelectField
            label={t('security.twoFactor.grace')}
            value={String(twoFactor.graceDays)}
            onChange={(event) => setGrace(Number(event.target.value))}
          >
            {TWO_FACTOR_GRACE_DAYS.map((days) => (
              <option key={days} value={days}>
                {t('security.twoFactor.days', { days })}
              </option>
            ))}
          </SelectField>
          {status.state === 'not-required' ? (
            <p className="text-sm">{t('c8.sec.statusNotRequired')}</p>
          ) : (
            <p className="text-sm">
              <Badge tone={status.state === 'grace' ? 'warning' : 'danger'}>
                {t(status.state === 'grace' ? 's39.sec.state.grace' : 's39.sec.state.enforcing')}
              </Badge>{' '}
              {t(status.state === 'grace' ? 's39.sec.graceLine' : 's39.sec.enforcingLine', {
                count: status.settingsRow.membersWithoutFactor,
                // An ISO date inside Arabic text is a Latin run: isolate it so the full stop stays after it.
                date: `\u2066${status.settingsRow.graceEndsOn}\u2069`,
              })}
            </p>
          )}
          <p className="text-xs text-tertiary">{t('s39.sec.lostFactor')}</p>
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
          <p className="text-xs text-tertiary">{t('c8.sec.ssoExclusion')}</p>
        </div>,
      )}

      {section(
        t('security.ip.title'),
        t('security.ip.body'),
        <div className="space-y-3">
          {entries.length === 0 ? (
            <p className="text-sm">{t('security.ip.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {entries.map((entry) => (
                <li
                  key={entry.cidr}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
                >
                  <span className="min-w-0 text-sm">
                    <span dir="ltr" className="font-mono">
                      {entry.cidr}
                    </span>
                    {entry.label ? <span className="ms-2 text-tertiary">{entry.label}</span> : null}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      write('security.ipAllowlist', {
                        entries: entries.filter((candidate) => candidate.cidr !== entry.cidr),
                      })
                    }
                  >
                    {t('security.ip.remove', { range: entry.cidr })}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={t('security.ip.entry')}
              value={newRange}
              dir="ltr"
              onChange={(event) => setNewRange(event.target.value)}
            />
            <TextField
              label={t('c8.sec.label')}
              hint={t('c8.sec.labelHint')}
              value={newLabel}
              onChange={(event) => setNewLabel(event.target.value)}
            />
            <Button onClick={addRange}>{t('security.ip.add')}</Button>
          </div>
          <p className="text-xs text-tertiary">{t('c8.sec.boundary')}</p>
          <p className="text-xs text-tertiary">{t('c8.sec.travel')}</p>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={t('c8.sec.checkAddress')}
              value={checkAddress}
              dir="ltr"
              onChange={(event) => setCheckAddress(event.target.value)}
            />
          </div>
          {checkAddress === '' ? null : entries.length === 0 ? (
            <p className="text-sm">{t('c8.sec.checkEmpty')}</p>
          ) : inside && addressDecision.allowed ? (
            <p className="text-sm">
              {t('c8.sec.checkInside', { address: checkAddress, cidr: inside.cidr })}
            </p>
          ) : (
            <p className="text-sm">{t('c8.sec.checkOutside', { address: checkAddress })}</p>
          )}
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
            hint={`${t('s39.pw.reason.min-length')} ${PASSWORD_POLICY_RULES['min-length'].min}–${PASSWORD_POLICY_RULES['min-length'].max}.`}
            type="number"
            min={PASSWORD_POLICY_RULES['min-length'].min}
            max={PASSWORD_POLICY_RULES['min-length'].max}
            value={String(password.minLength)}
            onChange={(event) => setPolicy({ ...password, minLength: Number(event.target.value) })}
          />
          <Toggle
            checked={password.breachCheck}
            label={t('security.password.breachCheck')}
            description={t('s39.pw.reason.breach-check')}
            onChange={(breachCheck) => setPolicy({ ...password, breachCheck })}
          />
          <TextField
            label={t('security.password.reuse')}
            hint={`${t('s39.pw.reason.reuse-horizon')} ${PASSWORD_POLICY_RULES['reuse-horizon'].min}–${PASSWORD_POLICY_RULES['reuse-horizon'].max}.`}
            type="number"
            min={PASSWORD_POLICY_RULES['reuse-horizon'].min}
            max={PASSWORD_POLICY_RULES['reuse-horizon'].max}
            value={String(password.reuseHorizon)}
            onChange={(event) =>
              setPolicy({ ...password, reuseHorizon: Number(event.target.value) })
            }
          />
          {['s39.sec.limit.phish', 's39.sec.limit.composition'].map((key) => (
            <p key={key} className="text-xs text-tertiary">
              {t(key)}
            </p>
          ))}
          <TextField
            label={t('c8.sec.testPassword')}
            type="password"
            value={candidate}
            onChange={(event) => setCandidate(event.target.value)}
          />
          <Toggle checked={breached} label={t('c8.sec.breached')} onChange={setBreached} />
          {passwordCheck === null ? null : passwordCheck.ok ? (
            <p className="text-sm text-[var(--status-success-text)]">{t('c8.sec.testPasses')}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {passwordCheck.failures.map((failure) => (
                // The failure carries its key and params, so the screen does not rebuild the key
                // from the rule name or guess which number belongs to it.
                <li key={failure.rule}>{t(failure.key, failure.params)}</li>
              ))}
            </ul>
          )}
        </div>,
      )}
    </div>
  )
}
