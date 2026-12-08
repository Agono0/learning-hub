'use client'
/**
 * API keys (PAPI-002, PAPI-003). Lists keys by label and prefix with scopes and last use,
 * creates one with a scope picker (the same list the server serves), shows the value once,
 * and revokes or replaces a key. A revoked key stays in the list, marked, so its history is
 * visible.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Badge, Button, Callout, EmptyState, Sheet, TextField } from '@/ui'
import { useConfirm } from '@/components/ui/use-confirm'
import { l7, type KeyView, type ScopeView } from '@/lib/l7-api'
import { SecretOnce } from './SecretOnce'
import './automations-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

export function KeysPanel({
  t,
  workspaceId,
}: {
  t: Translator['t']
  /** The workspace whose rules, endpoints or keys this panel shows. */
  workspaceId: string
}) {
  const [list, setList] = useState<KeyView[] | null>(null)
  const [scopes, setScopes] = useState<ScopeView[]>([])
  const [error, setError] = useState(false)
  const [creating, setCreating] = useState(false)
  const [value, setValue] = useState<string | null>(null)
  const { ask, confirmDialog } = useConfirm()

  const load = useCallback(() => {
    setError(false)
    l7.keys(workspaceId).then(setList, () => setError(true))
  }, [])
  useEffect(load, [load])
  useEffect(() => {
    l7.scopes(workspaceId).then(setScopes, () => setError(true))
  }, [])

  const rotate = async (k: KeyView) => {
    // Rotation ends the current secret at once, so it asks first, the same way revoke does.
    if (
      !(await ask({
        title: t('l7.keys.rotate.title'),
        description: t('l7.keys.rotate.body'),
        confirmLabel: t('l7.keys.rotate'),
        cancelLabel: t('l7.common.cancel'),
        destructive: true,
      }))
    )
      return
    await l7.rotateKey(workspaceId, k.id).then(
      (r) => {
        setValue(r.value)
        load()
      },
      () => setError(true),
    )
  }

  const revoke = async (k: KeyView) => {
    if (
      !(await ask({
        title: t('l7.keys.revoke.title'),
        description: t('l7.keys.revoke.body'),
        confirmLabel: t('l7.keys.revoke'),
        cancelLabel: t('l7.common.cancel'),
        destructive: true,
      }))
    )
      return
    await l7.revokeKey(workspaceId, k.id).catch(() => setError(true))
    load()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}>{t('l7.keys.new')}</Button>
      </div>
      {error && <Callout tone="danger">{t('l7.common.error')}</Callout>}
      {list === null && !error && <p className="text-sm text-tertiary">{t('l7.common.loading')}</p>}
      {list?.length === 0 && (
        <EmptyState title={t('l7.keys.empty.title')}>{t('l7.keys.empty.body')}</EmptyState>
      )}
      <ul className="space-y-3">
        {list?.map((k) => (
          <li
            key={k.id}
            data-testid="l7-key"
            className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-medium" dir="auto">
                  {k.label}
                </div>
                <code dir="ltr" className="text-xs text-tertiary">
                  lhk_{k.prefix}_…
                </code>
              </div>
              {k.revokedAt !== null && <Badge tone="neutral">{t('l7.keys.revoked')}</Badge>}
            </div>
            <div className="mt-1 text-xs text-tertiary" dir="ltr">
              {k.scopes.join(', ')}
            </div>
            <div className="mt-1 text-sm text-tertiary">
              {t('l7.keys.lastUsed', {
                when:
                  k.lastUsedAt === null
                    ? t('l7.hooks.never')
                    : (formatMoment(new Date(k.lastUsedAt), currentAppLocale(), 'date-time') ?? ''),
              })}
            </div>
            {k.revokedAt === null && (
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => void rotate(k)}>
                  {t('l7.keys.rotate')}
                </Button>
                <Button variant="ghost" onClick={() => void revoke(k)}>
                  {t('l7.keys.revoke')}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {creating && (
        <KeySheet
          t={t}
          workspaceId={workspaceId}
          scopes={scopes}
          onClose={() => setCreating(false)}
          onCreated={(v) => {
            setCreating(false)
            setValue(v)
            load()
          }}
        />
      )}
      <SecretOnce
        open={value !== null}
        title={t('l7.keys.value.title')}
        body={t('l7.keys.value.body')}
        value={value ?? ''}
        onClose={() => setValue(null)}
        t={t}
      />
      {confirmDialog}
    </div>
  )
}

function KeySheet({
  t,
  workspaceId,
  scopes,
  onClose,
  onCreated,
}: {
  workspaceId: string
  t: Translator['t']
  scopes: ScopeView[]
  onClose: () => void
  onCreated: (v: string) => void
}) {
  const [label, setLabel] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    setError(null)
    try {
      onCreated((await l7.createKey(workspaceId, label, picked)).value)
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.change'))
    }
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('l7.keys.new')}
      closeLabel={t('l7.common.close')}
      footer={<Button onClick={() => void save()}>{t('l7.common.create')}</Button>}
    >
      <div className="space-y-3">
        <TextField
          label={t('l7.keys.label')}
          hint={t('l7.keys.label.hint')}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <fieldset>
          <legend className="mb-1 text-sm font-medium">{t('l7.keys.scopes')}</legend>
          <p className="mb-2 text-xs text-tertiary">{t('l7.keys.scopes.note')}</p>
          {scopes.map((s) => (
            <label
              key={s.scope}
              className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="checkbox"
                checked={picked.includes(s.scope)}
                onChange={(e) =>
                  setPicked((p) =>
                    e.target.checked ? [...p, s.scope] : p.filter((x) => x !== s.scope),
                  )
                }
              />
              <span dir="ltr">{s.scope}</span>
              <span className="text-tertiary">{t(s.descriptionKey)}</span>
            </label>
          ))}
        </fieldset>
        {error && <Callout tone="danger">{error}</Callout>}
      </div>
    </Sheet>
  )
}
