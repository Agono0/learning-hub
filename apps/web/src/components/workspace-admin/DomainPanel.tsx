'use client'

/**
 * Domain join (INV-004). An owner can let people with an address on a verified domain join without
 * an invite, in a stated default role. Three safeguards are visible here rather than implied:
 *
 * - a public email provider is refused with the reason, because anyone can hold an address there;
 * - the switch stays off until the domain verifies, and the panel says which record to publish for
 *   each method;
 * - turning the switch on requires naming the role a join grants, and owner is never offered.
 *
 * Honesty about scope: this build does not fetch the DNS record or the well-known file. The two
 * buttons that record a result are an attestation by the person who added the record, and the panel
 * says so instead of implying a check ran.
 */
import { useCallback, useEffect, useState } from 'react'
import { Globe, ShieldCheck } from 'lucide-react'
import { DOMAIN_VERIFICATION_METHODS } from '@learning-hub/core/workspace'
import { normalizeDomain } from '@learning-hub/core/admin/domains'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  Panel,
  SelectField,
  Skeleton,
  TextField,
  Toggle,
} from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import type { PanelProps } from './WorkspaceAdminConsole'
import {
  domainRegisterProblem,
  joinSwitchProblem,
  roleChoices,
  verificationRecord,
} from '@/lib/workspace-admin-controller'
import './workspace-admin-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface DomainRow {
  id: string
  domain: string
  verifiedAt: string | null
  method: string | null
  verificationOk: boolean
  defaultRole: string | null
  joinEnabled: boolean
  createdAt: string
}

export function DomainPanel({ workspaceId, members, selfMemberId, t }: PanelProps) {
  const self = members.find((m) => m.id === selfMemberId) ?? null
  const [domains, setDomains] = useState<DomainRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [joinRole, setJoinRole] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const body = await apiGet<{ domains?: DomainRow[] }>('/api/workspaces/domains', {
        workspaceId,
      })
      setDomains(body.domains ?? [])
    } catch {
      setFailed(true)
      setDomains([])
    }
  }, [workspaceId])

  useEffect(() => {
    setDomains(null)
    void load()
  }, [load])

  const registerProblem = draft.trim() ? domainRegisterProblem(draft) : null

  const register = async () => {
    if (!self || !draft.trim() || registerProblem) return
    setBusy('register')
    setServerError(null)
    setNotice(null)
    try {
      // VRY-001 rule 4: the server stores the canonical form, so the screen says what it read
      // rather than letting a pasted web address look like a domain that was accepted as typed.
      const { domain } = normalizeDomain(draft)
      await apiSend('/api/workspaces/domains', 'POST', {
        workspaceId,
        actorId: self.id,
        domain,
      })
      setDraft('')
      setNotice(
        domain === draft.trim()
          ? t('l7.admin.domain.registered')
          : t('l7.admin.domain.normalized', { domain }),
      )
      await load()
    } catch (error) {
      setServerError(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(null)
    }
  }

  const recordVerification = async (
    row: DomainRow,
    method: 'dns-txt' | 'well-known-file',
    ok: boolean,
  ) => {
    // Recording a verification names the member who does it, so there must be one.
    if (!self) return
    setBusy(row.id)
    setServerError(null)
    setNotice(null)
    try {
      await apiSend('/api/workspaces/domains/verify', 'POST', {
        workspaceId,
        actorId: self.id,
        domainId: row.id,
        method,
        ok,
      })
      setNotice(ok ? t('l7.admin.domain.verify.recorded') : t('l7.admin.domain.verify.failed'))
      await load()
    } catch (error) {
      setServerError(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(null)
    }
  }

  const flipSwitch = async (row: DomainRow, enable: boolean) => {
    if (!self) return
    const role = joinRole[row.id] ?? row.defaultRole ?? 'viewer'
    const problem = joinSwitchProblem({ enable, verifiedAt: row.verifiedAt, defaultRole: role })
    if (problem) {
      setServerError(problem)
      return
    }
    setBusy(row.id)
    setServerError(null)
    setNotice(null)
    try {
      await apiSend('/api/workspaces/domains/join-switch', 'POST', {
        workspaceId,
        actorId: self.id,
        domainId: row.id,
        enable,
        defaultRole: enable ? role : undefined,
      })
      setNotice(enable ? t('l7.admin.domain.switch.on') : t('l7.admin.domain.switch.offNotice'))
      await load()
    } catch (error) {
      setServerError(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(null)
    }
  }

  if (!self) return <Callout tone="warning">{t('l7.admin.members.noSeat')}</Callout>

  return (
    <div className="space-y-4">
      {notice && <Callout tone="success">{notice}</Callout>}
      {serverError && <Callout tone="danger">{serverError}</Callout>}

      <Panel title={t('l7.admin.domain.add.title')}>
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            label={t('l7.admin.domain.field')}
            value={draft}
            placeholder="example.com"
            onChange={(e) => setDraft(e.target.value)}
            hint={t('l7.admin.domain.field.hint')}
          />
          <Button
            disabled={!draft.trim() || !!registerProblem || busy !== null}
            onClick={() => void register()}
          >
            <Globe className="h-4 w-4" />
            {t('l7.admin.domain.add.button')}
          </Button>
        </div>
        {registerProblem && <Callout tone="warning">{registerProblem}</Callout>}
      </Panel>

      <Panel title={t('l7.admin.domain.list.title')}>
        {domains === null ? (
          <Skeleton className="h-32 w-full" />
        ) : failed ? (
          <Callout tone="danger">{t('l7.admin.common.error')}</Callout>
        ) : domains.length === 0 ? (
          <EmptyState title={t('l7.admin.domain.empty.title')}>
            {t('l7.admin.domain.empty.body')}
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {domains.map((row) => {
              const verified = !!row.verifiedAt && row.verificationOk
              const role = joinRole[row.id] ?? row.defaultRole ?? 'viewer'
              return (
                <li
                  key={row.id}
                  className="space-y-2 border-t border-subtle pt-3 first:border-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{row.domain}</span>
                    <Badge tone={verified ? 'success' : 'warning'}>
                      {verified ? t('l7.admin.domain.verified') : t('l7.admin.domain.unverified')}
                    </Badge>
                    {row.verifiedAt && (
                      <span className="text-xs text-tertiary">
                        {t('l7.admin.domain.verifiedAt', {
                          date: row.verifiedAt.slice(0, 10),
                          method: row.method ?? '',
                        })}
                      </span>
                    )}
                  </div>

                  {!verified && (
                    <div className="space-y-2">
                      <p className="text-xs text-secondary">{t('l7.admin.domain.record.hint')}</p>
                      <ul className="space-y-1 text-xs">
                        {DOMAIN_VERIFICATION_METHODS.map((method) => {
                          const record = verificationRecord(method, row.domain, 'TOKEN')
                          return (
                            <li key={method} className="font-mono text-tertiary">
                              {t(`l7.admin.domain.method.${method}`)}:{' '}
                              <bdi dir="ltr">
                                {record.name} = {record.value}
                              </bdi>
                            </li>
                          )
                        })}
                      </ul>
                      {/* What this record proves, and the name it used to have: a person who
                          published the older one has to know it still counts. */}
                      <p className="text-xs text-tertiary">
                        {t('l7.admin.domain.proves', { domain: row.domain })}
                      </p>
                      {verificationRecord('dns-txt', row.domain, 'TOKEN').previousName ? (
                        <p className="text-xs text-tertiary">
                          {t('l7.admin.domain.previous', {
                            name:
                              verificationRecord('dns-txt', row.domain, 'TOKEN').previousName ?? '',
                          })}
                        </p>
                      ) : null}
                      <p className="text-xs text-tertiary">{t('l7.admin.domain.attest')}</p>
                      <div className="flex flex-wrap gap-2">
                        {DOMAIN_VERIFICATION_METHODS.map((method) => (
                          <Button
                            key={method}
                            variant="secondary"
                            disabled={busy !== null}
                            onClick={() => void recordVerification(row, method, true)}
                          >
                            <ShieldCheck className="h-4 w-4" />
                            {t('l7.admin.domain.verify.as', {
                              method: t(`l7.admin.domain.method.${method}`),
                            })}
                          </Button>
                        ))}
                        <Button
                          variant="ghost"
                          disabled={busy !== null}
                          onClick={() => void recordVerification(row, 'dns-txt', false)}
                        >
                          {t('l7.admin.domain.verify.markFailed')}
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    <SelectField
                      label={t('l7.admin.domain.joinRole')}
                      value={role}
                      onChange={(e) => setJoinRole((cur) => ({ ...cur, [row.id]: e.target.value }))}
                    >
                      {roleChoices('owner').map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </SelectField>
                    <div className="self-end pb-1">
                      <Toggle
                        checked={row.joinEnabled}
                        onChange={(next) => void flipSwitch(row, next)}
                        label={t('l7.admin.domain.switch.label')}
                        description={t('l7.admin.domain.switch.hint')}
                        disabled={busy !== null}
                      />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
