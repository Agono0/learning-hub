'use client'

/**
 * Study buddies (SOC-1001, 1002, 1004). One calm panel: invite a buddy, accept or end a pairing,
 * choose which of four figures the buddy sees, and send or answer a peer check. The panel never
 * shows card text, grades or notes, because the API never returns them. Logical CSS properties
 * keep it correct in Arabic, and every state is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { PEER_VERDICTS, PEER_CHECK_TEXT_MAX } from '@learning-hub/core/buddies'
import { Button, Panel, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface BuddyPairingView {
  id: string
  courseId: string
  state: 'invited' | 'active'
  buddy: string
  incoming: boolean
}

export interface BuddyCheckView {
  id: string
  mine: boolean
  text: string
  verdict: string | null
  comment: string | null
  closedAt: number | null
}

export interface ShareView {
  courseName: boolean
  daysStudiedThisWeek: boolean
  itemsDoneThisWeek: boolean
  streak: boolean
}

export const SHARE_KEYS = [
  'courseName',
  'daysStudiedThisWeek',
  'itemsDoneThisWeek',
  'streak',
] as const

/** Maps an API error body to one plain line. Unknown errors get the generic line. */
export function inviteErrorKey(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null ? (error as { code?: string }).code : undefined
  if (code === 'limit') return 'l9.buddies.invite.limit'
  if (code === 'already_paired') return 'l9.buddies.invite.already'
  return 'l9.buddies.invite.failed'
}

export function checkErrorKey(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null ? (error as { code?: string }).code : undefined
  if (code === 'too_long') return 'l9.buddies.check.tooLong'
  if (code === 'open_limit') return 'l9.buddies.check.limit'
  return 'l9.buddies.check.unsafe'
}

/** The API puts the structured error in `detail`, which the transport keeps on the error. */
async function errorOf(e: unknown): Promise<unknown> {
  return (e as { detail?: unknown } | null)?.detail ?? null
}

export function ShareSwitches({
  value,
  t,
  onChange,
}: {
  value: ShareView
  t: Translator
  onChange: (next: ShareView) => void
}) {
  const hidden = SHARE_KEYS.some((k) => !value[k])
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-faint">{t.t('l9.buddies.share.title')}</legend>
      {SHARE_KEYS.map((k) => (
        <label
          key={k}
          className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2.5 text-sm backdrop-blur transition-colors duration-200 hover:bg-neutral-200 dark:hover:bg-white/10"
        >
          <span>{t.t(`l9.buddies.share.${k}`)}</span>
          <input
            type="checkbox"
            role="switch"
            checked={value[k]}
            onChange={(e) => onChange({ ...value, [k]: e.target.checked })}
            className="h-6 w-8 cursor-pointer accent-current [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          />
        </label>
      ))}
      {hidden ? <p className="text-xs text-faint">{t.t('l9.buddies.share.hiddenNote')}</p> : null}
    </fieldset>
  )
}

export function PeerCheckList({
  checks,
  t,
  onReply,
}: {
  checks: BuddyCheckView[]
  t: Translator
  onReply: (id: string, verdict: string, comment: string) => void
}) {
  const [comment, setComment] = useState('')
  if (checks.length === 0)
    return <p className="text-sm text-faint">{t.t('l9.buddies.check.empty')}</p>
  return (
    <ul className="space-y-2">
      {checks.map((c) => (
        <li
          key={c.id}
          className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
          data-testid="peer-check"
        >
          <p className="whitespace-pre-wrap break-words text-sm">{c.text}</p>
          {c.verdict ? (
            <p className="text-xs text-faint">
              {t.t(`l9.buddies.verdict.${c.verdict}`)}
              {c.comment ? `: ${c.comment}` : ''}
            </p>
          ) : c.mine ? (
            <p className="text-xs text-faint">{t.t('l9.buddies.check.open')}</p>
          ) : (
            <div className="space-y-2">
              <TextField
                label={t.t('l9.buddies.check.reply')}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={1000}
              />
              <div className="flex flex-wrap gap-2">
                {PEER_VERDICTS.map((v) => (
                  <Button
                    key={v}
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      onReply(c.id, v, comment)
                      setComment('')
                    }}
                  >
                    {t.t(`l9.buddies.verdict.${v}`)}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

function PairingDetail({ pairing, t }: { pairing: BuddyPairingView; t: Translator }) {
  const [share, setShare] = useState<ShareView | null>(null)
  const [checks, setChecks] = useState<BuddyCheckView[]>([])
  const [loadError, setLoadError] = useState<unknown>(null)
  const [text, setText] = useState('')
  const [note, setNote] = useState<string | null>(null)

  // A read that failed and a read that answered without its two fields are the same failure, and
  // both are reported as one. Left alone, the first drew the detail with the share switches missing
  // and "no checks yet" - a failed read reported as an empty pairing - and the second threw in
  // `PeerCheckList` on `checks.length` and took the route down (#7008).
  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const res = await apiGet<{ share?: ShareView; checks?: BuddyCheckView[] }>(
        `/api/social/buddies?pairingId=${pairing.id}`,
      )
      if (!res || !res.share || !Array.isArray(res.checks))
        throw Object.assign(new Error('the buddies answer carried no shape'), {
          code: 'malformed_response',
        })
      setShare(res.share)
      setChecks(res.checks)
    } catch (err) {
      setShare(null)
      setChecks([])
      setLoadError(err)
    }
  }, [pairing.id])

  useEffect(() => {
    void load()
  }, [load])

  const saveShare = async (next: ShareView) => {
    setShare(next)
    try {
      await apiSend('/api/social/buddies', 'POST', {
        action: 'share',
        pairingId: pairing.id,
        ...next,
      })
    } catch (err) {
      // The share looked saved because the toggle moved; put it back and say why.
      setShare(share)
      reportWriteFailure(err, 'failure.what.shareSettings')
    }
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    try {
      await apiSend('/api/social/buddies', 'POST', {
        action: 'check',
        pairingId: pairing.id,
        text,
      })
      setText('')
      setNote(t.t('l9.buddies.check.sent'))
      await load()
    } catch (err) {
      setNote(t.t(checkErrorKey(await errorOf(err))))
    }
  }

  const reply = async (checkId: string, verdict: string, comment: string) => {
    try {
      await apiSend('/api/social/buddies', 'POST', {
        action: 'reply',
        checkId,
        verdict,
        comment,
      })
    } catch (err) {
      reportWriteFailure(err, 'failure.what.reply')
      return
    }
    await load()
  }

  if (loadError)
    return (
      <LocalizedLoadFailure
        error={loadError}
        what={t.t('failure.what.buddyPairing')}
        onRetry={() => void load()}
      />
    )

  return (
    <div className="space-y-4 pt-2">
      {share ? <ShareSwitches value={share} t={t} onChange={saveShare} /> : null}
      <form onSubmit={send} className="space-y-2" aria-label={t.t('l9.buddies.check.title')}>
        <h4 className="text-xs font-semibold text-faint">{t.t('l9.buddies.check.title')}</h4>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={PEER_CHECK_TEXT_MAX}
          aria-label={t.t('l9.buddies.check.label')}
          rows={3}
          className="w-full resize-y rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 text-sm backdrop-blur transition-colors duration-200 focus:bg-neutral-200 dark:focus:bg-white/10"
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={!text.trim()}>
            {t.t('l9.buddies.check.send')}
          </Button>
          <p role="status" aria-live="polite" className="text-xs text-faint">
            {note}
          </p>
        </div>
      </form>
      <PeerCheckList checks={checks} t={t} onReply={reply} />
    </div>
  )
}

export function StudyBuddiesPanel({ locale: requestedLocale }: { locale?: string }) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [rows, setRows] = useState<BuddyPairingView[] | null>(null)
  const [error, setError] = useState(false)
  const [buddy, setBuddy] = useState('')
  const [course, setCourse] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ pairings: BuddyPairingView[] }>(`/api/social/buddies`)
      // An answer without its list is a failed read, not an empty one: `rows.length` below would
      // throw and take the whole page down with it.
      if (!Array.isArray(res?.pairings)) {
        setError(true)
        return
      }
      setRows(res.pairings)
      setError(false)
    } catch {
      setError(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const invite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!buddy.trim() || !course.trim()) return
    try {
      await apiSend('/api/social/buddies', 'POST', {
        action: 'invite',
        buddy: buddy.trim(),
        courseId: course.trim(),
      })
      setBuddy('')
      setNote(t.t('l9.buddies.invite.sent'))
      await load()
    } catch (err) {
      setNote(t.t(inviteErrorKey(await errorOf(err))))
    }
  }

  const act = async (action: 'accept' | 'end', pairingId: string) => {
    await apiSend('/api/social/buddies', 'POST', { action, pairingId })
    if (action === 'end') setNote(t.t('l9.buddies.ended'))
    await load()
  }

  return (
    <Panel className="space-y-5 rounded-3xl" dir={t.dir}>
      <MotionSurface id="studio.study-buddies" className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">{t.t('l9.buddies.title')}</h2>
          <p className="text-xs text-faint">{t.t('l9.buddies.intro')}</p>
        </div>
        <form onSubmit={invite} className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <TextField
              label={t.t('l9.buddies.invite.buddy')}
              value={buddy}
              onChange={(e) => setBuddy(e.target.value)}
              maxLength={60}
            />
          </div>
          <div className="min-w-0 flex-1">
            <TextField
              label={t.t('l9.buddies.invite.course')}
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              maxLength={64}
            />
          </div>
          <Button type="submit" disabled={!buddy.trim() || !course.trim()}>
            {t.t('l9.buddies.invite.send')}
          </Button>
        </form>
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
          {note}
        </p>
        {error ? (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-faint">
              {t.t('l9.buddies.error')}
            </p>
            <Button variant="ghost" className="text-xs" onClick={() => void load()}>
              {t.t('l9.buddies.retry')}
            </Button>
          </div>
        ) : rows === null ? (
          <p role="status" className="text-sm text-faint">
            {t.t('l9.buddies.loading')}
          </p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-faint">{t.t('l9.buddies.empty')}</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((p) => (
              <li
                key={p.id}
                className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
                data-testid="buddy-row"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.buddy}</p>
                    <p className="text-xs text-faint">
                      {p.courseId} ·{' '}
                      {p.incoming ? t.t('l9.buddies.incoming') : t.t(`l9.buddies.state.${p.state}`)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {p.incoming ? (
                      <Button type="button" onClick={() => act('accept', p.id)}>
                        {t.t('l9.buddies.accept')}
                      </Button>
                    ) : null}
                    {p.state === 'active' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        aria-expanded={open === p.id}
                        onClick={() => setOpen(open === p.id ? null : p.id)}
                      >
                        {t.t('l9.buddies.share.title')}
                      </Button>
                    ) : null}
                    <Button type="button" variant="ghost" onClick={() => act('end', p.id)}>
                      {t.t('l9.buddies.end')}
                    </Button>
                  </div>
                </div>
                {open === p.id && p.state === 'active' ? <PairingDetail pairing={p} t={t} /> : null}
              </li>
            ))}
          </ul>
        )}
      </MotionSurface>
    </Panel>
  )
}
