'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

export type GuestLevel = 'view' | 'comment' | 'edit'

export interface GuestRow {
  id: string
  email: string
  level: GuestLevel
  language: 'en' | 'ar'
  invitedAt: number
  expiresAt: number
  removedAt: number | null
  badge?: { key: string; params: { count: number } }
}

const FALLBACK: Record<string, string> = {
  'guest.panel.title': 'Guests',
  'guest.panel.empty': 'No guests on this page yet.',
  'guest.panel.loading': 'Loading guests',
  'guest.panel.failed': 'The guests could not be loaded.',
  'guest.panel.invite': 'Invite',
  'guest.panel.email': 'Email',
  'guest.panel.resend': 'Resend',
  'guest.panel.remove': 'Remove',
  'guest.panel.expires': 'Invite ends',
  'guest.panel.language': 'Invite language',
  'guest.panel.failed-send': 'That invite did not send.',
  'guest.panel.failed-remove': 'That guest was not removed.',
  'guest.level.view': 'Can view',
  'guest.level.comment': 'Can comment',
  'guest.level.edit': 'Can edit',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

const LEVEL_WORD: Record<GuestLevel, string> = {
  view: 'guest.level.view',
  comment: 'guest.level.comment',
  edit: 'guest.level.edit',
}

/** A guest's invite end date in the invite's language, or a dash when it has no date. */
export function guestExpiryLabel(expiresAt: number, language: 'en' | 'ar' = 'en'): string {
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) return '-'
  return new Date(expiresAt).toLocaleDateString(language === 'ar' ? 'ar' : 'en', {
    day: 'numeric',
    month: 'short',
  })
}

/**
 * Guest invites (spec 04 PGS-324, PGS-325): who is a guest, what they can do, when the invite ends,
 * and invite, resend or remove. A guest never sees the member list, so the row carries the level and
 * the expiry instead of people.
 */
export function GuestPanelView({
  guests,
  loading,
  error,
  busyId,
  draftEmail,
  draftLevel,
  draftLanguage,
  onEmailChange,
  onLevelChange,
  onLanguageChange,
  onInvite,
  onResend,
  onRemove,
  t = t0,
}: {
  guests: readonly GuestRow[]
  loading: boolean
  error: string | null
  busyId: string | null
  draftEmail: string
  draftLevel: GuestLevel
  draftLanguage: 'en' | 'ar'
  onEmailChange: (value: string) => void
  onLevelChange: (level: GuestLevel) => void
  onLanguageChange: (language: 'en' | 'ar') => void
  onInvite: () => void
  onResend: (guest: GuestRow) => void
  onRemove: (guest: GuestRow) => void
  t?: Translate
}) {
  return (
    <section
      data-testid="guest-panel"
      aria-label={t('guest.panel.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('guest.panel.title')}
      </h2>
      {error ? (
        <p dir="auto" role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('guest.panel.loading')}
        </p>
      ) : null}
      {!loading && guests.length === 0 && !error ? (
        <p
          data-testid="guest-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          {t('guest.panel.empty')}
        </p>
      ) : null}
      <ul className="mt-3 space-y-2">
        {guests.map((guest) => (
          <li
            key={guest.id}
            data-testid={`guest-${guest.id}`}
            className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-900/[0.03] px-3 py-2 dark:bg-white/5"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm text-start text-neutral-800 dark:text-neutral-200">
                {guest.email}
              </span>
              <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                {t(LEVEL_WORD[guest.level])}
                {' · '}
                {t('guest.panel.expires')} {guestExpiryLabel(guest.expiresAt, guest.language)}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === guest.id}
                onClick={() => onResend(guest)}
                className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
              >
                {t('guest.panel.resend')}
              </button>
              <button
                type="button"
                disabled={busyId === guest.id}
                onClick={() => onRemove(guest)}
                className="min-h-11 rounded-xl px-3 text-sm text-neutral-500 hover:bg-neutral-900/5 disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-white/10"
              >
                {t('guest.panel.remove')}
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (draftEmail.trim().length === 0) return
          onInvite()
        }}
      >
        <label htmlFor="guest-email" className="sr-only">
          {t('guest.panel.email')}
        </label>
        <input
          id="guest-email"
          type="email"
          value={draftEmail}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder={t('guest.panel.email')}
          className="min-h-11 flex-1 rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm text-start text-neutral-800 placeholder:text-neutral-400 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100"
        />
        <label htmlFor="guest-level" className="sr-only">
          {t('guest.panel.level')}
        </label>
        <select
          id="guest-level"
          value={draftLevel}
          onChange={(event) => onLevelChange(event.target.value as GuestLevel)}
          className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
        >
          {(Object.keys(LEVEL_WORD) as GuestLevel[]).map((level) => (
            <option key={level} value={level}>
              {t(LEVEL_WORD[level])}
            </option>
          ))}
        </select>
        <label htmlFor="guest-language" className="sr-only">
          {t('guest.panel.language')}
        </label>
        <select
          id="guest-language"
          value={draftLanguage}
          onChange={(event) => onLanguageChange(event.target.value as 'en' | 'ar')}
          className="min-h-11 rounded-xl border border-neutral-200/80 bg-white/80 px-2 text-sm dark:border-neutral-700/70 dark:bg-neutral-900/70"
        >
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </select>
        <button
          type="submit"
          disabled={busyId !== null || draftEmail.trim().length === 0}
          className="min-h-11 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
        >
          {t('guest.panel.invite')}
        </button>
      </form>
    </section>
  )
}

/** The guest panel wired to the guest routes. */
export function GuestPanel({
  workspaceId,
  pageId,
  t,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [guests, setGuests] = useState<GuestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [level, setLevel] = useState<GuestLevel>('view')
  const [language, setLanguage] = useState<'en' | 'ar'>('en')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{ guests: GuestRow[] }>(
        `pages/${encodeURIComponent(pageId)}/guests`,
        workspaceId,
      )
      setGuests(body.guests)
      setError(null)
    } catch {
      setError(translate('guest.panel.failed'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const invite = useCallback(async () => {
    setBusyId('new')
    setError(null)
    try {
      await pagesRequest(`pages/${encodeURIComponent(pageId)}/guests`, workspaceId, 'POST', {
        email: email.trim(),
        level,
        language,
      })
      setEmail('')
      await load()
    } catch {
      setError(translate('guest.panel.failed-send'))
    } finally {
      setBusyId(null)
    }
  }, [pageId, workspaceId, email, level, language, load, translate])

  const act = useCallback(
    async (guest: GuestRow, action: 'resend' | 'remove') => {
      setBusyId(guest.id)
      setError(null)
      try {
        if (action === 'resend') {
          await pagesRequest(
            `pages/${encodeURIComponent(pageId)}/guests/${encodeURIComponent(guest.id)}/resend`,
            workspaceId,
            'POST',
          )
        } else {
          await pagesRequest(
            `pages/${encodeURIComponent(pageId)}/guests/${encodeURIComponent(guest.id)}`,
            workspaceId,
            'DELETE',
          )
        }
        await load()
      } catch {
        setError(
          translate(action === 'resend' ? 'guest.panel.failed-send' : 'guest.panel.failed-remove'),
        )
      } finally {
        setBusyId(null)
      }
    },
    [pageId, workspaceId, load, translate],
  )

  return (
    <GuestPanelView
      guests={guests}
      loading={loading}
      error={error}
      busyId={busyId}
      draftEmail={email}
      draftLevel={level}
      draftLanguage={language}
      onEmailChange={setEmail}
      onLevelChange={setLevel}
      onLanguageChange={setLanguage}
      onInvite={() => void invite()}
      onResend={(guest) => void act(guest, 'resend')}
      onRemove={(guest) => void act(guest, 'remove')}
      t={translate}
    />
  )
}
