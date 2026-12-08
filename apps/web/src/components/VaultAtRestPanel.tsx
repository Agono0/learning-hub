'use client'

/**
 * Settings, Storage: the at-rest switch (spec 27, ENC-055). A switch, the two limit sentences, the
 * passphrase fields and the conversion progress. Turning it off asks for the passphrase and a typed word that
 * names the exposure. The passphrase fields and the typed word are left to right inside a mirrored layout.
 * The panel is controlled: the caller owns the key work and the resumable job (ENC-062) and passes its state in.
 */
import React, { useState } from 'react'
import {
  AT_REST_DISABLE_WORD,
  effectiveMode,
  type AtRestJob,
  type AtRestMode,
} from '@learning-hub/core/private-vault/at-rest'
import { MIN_PASSPHRASE_LENGTH } from '@learning-hub/core/private-vault/key-ring'
import { Badge, Button, Callout, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { createAppTranslator } from '@/lib/app-translator'
import { useResolvedLocale } from '@/lib/use-resolved-locale'
import '@/ui/lane-catalogs/subsets/src-components--a8-vault-keys'

/** The Arabic word accepted when the interface is Arabic (ENC-054 and ENC-055 rule 6). */
export const AT_REST_DISABLE_WORD_AR = 'غير_مشفّر'

/** True when the typed word names the exposure in the active language. English is always accepted. */
export function canDisableAtRest(typed: string, locale?: string): boolean {
  const word = typed.trim()
  if (word.toLowerCase() === AT_REST_DISABLE_WORD) return true
  return (
    createAppTranslator(locale ?? 'en', 'latn').locale === 'ar' && word === AT_REST_DISABLE_WORD_AR
  )
}

export type AtRestFormError = 'short' | 'mismatch' | 'typed'

/** Validate the enable form. Returns the first problem, or null when it can go ahead. */
export function checkEnableForm(passphrase: string, confirm: string): AtRestFormError | null {
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) return 'short'
  if (passphrase !== confirm) return 'mismatch'
  return null
}

export interface VaultAtRestPanelProps {
  mode: AtRestMode
  job: AtRestJob
  locale?: string
  /** Called with the passphrase once the enable form is valid. */
  onEnable: (passphrase: string) => void
  /** Called with the passphrase once the disable form is valid. */
  onDisable: (passphrase: string) => void
  busy?: boolean
}

export function VaultAtRestPanel({
  mode,
  job,
  locale,
  onEnable,
  onDisable,
  busy = false,
}: VaultAtRestPanelProps) {
  const { t, dir } = useAppTranslator(locale)
  const resolvedLocale = useResolvedLocale(locale)
  const state = effectiveMode(mode, job)
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<AtRestFormError | null>(null)
  const [turningOff, setTurningOff] = useState(false)

  const converting = state === 'converting'
  const on = state === 'on'
  const word = t('vaultkeys.atrest.disableWord')

  const submitEnable = (e: React.FormEvent) => {
    e.preventDefault()
    const problem = checkEnableForm(pass, confirm)
    setError(problem)
    if (problem) return
    onEnable(pass)
    setPass('')
    setConfirm('')
  }

  const submitDisable = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canDisableAtRest(typed, resolvedLocale)) return setError('typed')
    setError(null)
    onDisable(pass)
    setPass('')
    setTyped('')
    setTurningOff(false)
  }

  const errorText =
    error === 'short'
      ? t('vaultkeys.atrest.error.short', { n: MIN_PASSPHRASE_LENGTH })
      : error === 'mismatch'
        ? t('vaultkeys.atrest.error.mismatch')
        : error === 'typed'
          ? t('vaultkeys.atrest.error.typed')
          : undefined

  return (
    <section
      dir={dir}
      aria-labelledby="vault-at-rest-title"
      className="flex flex-col gap-4 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 p-5"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 id="vault-at-rest-title" className="text-sm font-medium text-strong">
          {t('vaultkeys.atrest.title')}
        </h2>
        <Badge tone={converting ? 'warning' : on ? 'success' : 'neutral'}>
          {t(`vaultkeys.atrest.status.${state}`)}
        </Badge>
      </header>

      <ul className="flex list-disc flex-col gap-1 ps-5 text-sm text-neutral-600 dark:text-white/70">
        <li>{t('vaultkeys.atrest.limit1')}</li>
        <li>{t('vaultkeys.atrest.limit2')}</li>
      </ul>

      <Toggle
        checked={on || converting}
        disabled={busy || converting}
        label={t('vaultkeys.atrest.switch')}
        onChange={(next) => {
          setError(null)
          setTurningOff(!next)
        }}
      />

      {converting && (
        <div
          role="status"
          className="flex flex-col gap-2 text-sm text-neutral-600 dark:text-white/80"
        >
          <progress
            className="w-full"
            value={job.cursor}
            max={Math.max(job.total, 1)}
            aria-label={t('vaultkeys.atrest.progress', { done: job.cursor, total: job.total })}
          />
          <span>{t('vaultkeys.atrest.progress', { done: job.cursor, total: job.total })}</span>
        </div>
      )}
      {job.state === 'failed' && <Callout tone="warning">{t('vaultkeys.atrest.failed')}</Callout>}

      {!on && !converting && !turningOff && (
        <form onSubmit={submitEnable} className="flex flex-col gap-3">
          <TextField
            type="password"
            dir="ltr"
            autoComplete="new-password"
            label={t('vaultkeys.atrest.passphrase')}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
          <TextField
            type="password"
            dir="ltr"
            autoComplete="new-password"
            label={t('vaultkeys.atrest.confirm')}
            value={confirm}
            error={errorText}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <Button type="submit" disabled={busy}>
            {t('vaultkeys.atrest.enable')}
          </Button>
        </form>
      )}

      {on && turningOff && (
        <form onSubmit={submitDisable} className="flex flex-col gap-3">
          <Callout tone="danger">{t('vaultkeys.atrest.disableWarning')}</Callout>
          <TextField
            type="password"
            dir="ltr"
            autoComplete="current-password"
            label={t('vaultkeys.atrest.passphrase')}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
          <TextField
            dir="ltr"
            label={t('vaultkeys.atrest.typed', { word })}
            value={typed}
            error={errorText}
            onChange={(e) => setTyped(e.target.value)}
          />
          <Button type="submit" variant="danger" disabled={busy || pass.length === 0}>
            {t('vaultkeys.atrest.disable')}
          </Button>
        </form>
      )}
    </section>
  )
}
