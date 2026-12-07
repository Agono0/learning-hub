'use client'

/**
 * Who is in the room and the code to read out loud (spec SOC-801, SOC-803). Presence is a live
 * connection: the strip names who is here now, says how many more there are past the cap, and lets
 * a person hide themselves while still seeing others. The code block is large because the common
 * case is reading it out, and a code typed in lower case or with spaces still joins. Logical CSS
 * properties mirror the panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface PresenceView {
  listed: { alias: string; hidden: boolean }[]
  rest: number
  count: number
}

/** One plain line for a join refusal. A wrong code never says whether a room once existed. */
export function presenceErrorKey(code: unknown): string {
  if (code === 'not_found') return 'l9.presence.err.notFound'
  if (code === 'too_many_attempts') return 'l9.presence.err.wait'
  if (code === 'not_allowed') return 'l9.presence.err.notAllowed'
  return 'l9.presence.err.generic'
}

export function PresenceStrip({ view, t }: { view: PresenceView; t: Translator }) {
  return (
    <div className="space-y-1" data-testid="presence-strip">
      <p className="text-xs text-faint">{t.t('l9.presence.count', { n: view.count })}</p>
      {view.count === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.presence.empty')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {view.listed.map((person) => (
            <li
              key={person.alias}
              className="rounded-full border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-1 text-xs backdrop-blur"
            >
              <span dir="auto">{person.alias}</span>
            </li>
          ))}
          {view.rest > 0 ? (
            <li className="rounded-full border border-neutral-200 dark:border-white/10 px-3 py-1 text-xs text-faint">
              {t.t('l9.presence.rest', { n: view.rest })}
            </li>
          ) : null}
        </ul>
      )}
    </div>
  )
}

export function PresencePanel({
  guildId,
  alias,
  canModerate,
  locale,
}: {
  guildId: number | null
  alias: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [view, setView] = useState<PresenceView | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [joinCode, setJoinCode] = useState('')
  const [hidden, setHidden] = useState(false)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const [p, c] = await Promise.all([
        apiGet<{ presence: PresenceView }>(`/api/social/presence?guildId=${guildId}`),
        apiGet<{ code: string | null }>(`/api/social/room-codes?guildId=${guildId}`),
      ])
      setView(p.presence)
      setCode(c.code)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const post = async (path: string, payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend(path, 'POST', { ...payload, guildId })
      setNote(t.t(done))
      await load()
    } catch (err) {
      setNote(t.t(presenceErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.presence.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.presence.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.presence.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.presence.error')}
        </p>
      ) : (
        <>
          <PresenceStrip view={view} t={t} />
          <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => {
                setHidden(e.target.checked)
                void post(
                  '/api/social/presence',
                  { action: 'hide', hidden: e.target.checked },
                  'l9.presence.hiddenSet',
                )
              }}
            />
            {t.t('l9.presence.hide')}
          </label>
          <p className="text-xs text-faint">{t.t('l9.presence.hideNote')}</p>

          <div className="space-y-1">
            <h3 className="text-sm font-medium">{t.t('l9.presence.codeTitle')}</h3>
            <p className="text-2xl font-semibold tracking-[0.3em]" dir="ltr">
              {code ?? t.t('l9.presence.noCode')}
            </p>
            <p className="text-xs text-faint">{t.t('l9.presence.codeNote')}</p>
            {canModerate ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void post(
                      '/api/social/room-codes',
                      { action: 'issue' },
                      'l9.presence.codeIssued',
                    )
                  }
                >
                  {t.t('l9.presence.issue')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy || !code}
                  onClick={() =>
                    void post(
                      '/api/social/room-codes',
                      { action: 'release' },
                      'l9.presence.codeReleased',
                    )
                  }
                >
                  {t.t('l9.presence.release')}
                </Button>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post(
                '/api/social/room-codes',
                { action: 'join', code: joinCode },
                'l9.presence.joined',
              )
              setJoinCode('')
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.presence.joinLabel')}
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={busy || !joinCode.trim()}>
              {t.t('l9.presence.join')}
            </Button>
          </form>
        </>
      )}
    </Panel>
  )
}
