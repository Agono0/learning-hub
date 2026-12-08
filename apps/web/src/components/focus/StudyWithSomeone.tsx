'use client'

/**
 * "Study with someone" on the /focus draft state (spec 08 file 36, AMB-3400 and AMB-3402, F20).
 *
 * The transport is the app's own HTTP API with short polling - decided 2026-12-08 in
 * `docs/roadmap/area-4-focus-sessions-and-notes.md:295` - so this card polls `/api/focus/pairings`
 * while a pairing is live and stops once it has finished. What it draws is the poll frame: whether
 * the two are running, whether it ended, and the planned end. It never asks for anything else about
 * the other person, because the frame is the whole of what crosses.
 *
 * The other person's name comes from the pairing's own record - `GET /api/focus/pairings/:id`, which
 * answers only to its two people - joined to the roster this card already fetches. It is deliberately
 * not on the poll frame: the frame says whether the two are running, and a name there would be a
 * disclosure to the other side rather than a fact about the pairing.
 *
 * One limit this card is honest about rather than working around: **a confirmation is remembered in
 * this tab only.** `status` stays `invited` until both people have confirmed, so after a reload the
 * button says "Start together" again. Pressing it twice is harmless: the route records one
 * confirmation per person.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatMoment } from '@/lib/app-locale'
import { showsOtherName } from '@learning-hub/core/focus/partner/shared-device'
import { reportWriteFailure } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'
import { GlassPanel } from '@/components/ui/glass-panel'
import './focus-lane-catalogs'

/** The three facts the frame carries, and nothing else. */
interface PairingFrame {
  running: boolean
  ended: boolean
  plannedEndMs: number
}

interface PairingResponse {
  ok: boolean
  pairing: null
  pairingId?: string
  status?: 'invited' | 'running' | 'ended' | 'expired'
  inviteExpiresAtMs?: number | null
  frame?: PairingFrame
}

interface RosterMember {
  /** The person, by the actor id a pairing stores - one entry per person, not per seat. */
  actorId: string
  name: string
}

/** The pairing's own record, as its two people may read it. */
interface PairingRecord {
  pairingId: string
  status: string
  invitedBy: string
  peerActorId: string
  startsAtMs: number | null
}

interface EndResponse {
  ok: boolean
  /** The one neutral line, from `early-end.ts` through the route. Absent when the end was refused. */
  notice?: string
}

interface ConfirmResponse {
  ok: boolean
  status?: string
  startsAtMs?: number | null
}

/** Short polling: often enough that a confirmation lands in a few seconds, slow enough to be cheap. */
const POLL_MS = 4000

export function StudyWithSomeone() {
  const locale = useStoredSetting<string>('language.locale')
  // The same flag the session panel reads for a shared device (AMB-3406): on one, the state shows and
  // no name does.
  const sharedDevice = useStoredSetting<boolean>('focus.shared.enabled') === true
  // No public-space setting exists in the app yet, so that half of the rule is read as false here
  // rather than the condition being written out by hand a second time.
  const namesAllowed = showsOtherName({ sharedDisplay: sharedDevice, publicSpaceMode: false })
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [invitedActorId, setInvitedActorId] = useState('')
  const [confirmedLocally, setConfirmedLocally] = useState(false)
  const [startsAtMs, setStartsAtMs] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const pairing = useQuery({
    queryKey: ['focus-pairing'],
    queryFn: () => apiGet<PairingResponse>('/api/focus/pairings'),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === undefined) return false
      return status === 'ended' || status === 'expired' ? false : POLL_MS
    },
  })

  const roster = useQuery({
    queryKey: ['focus-pairing-roster'],
    queryFn: () => apiGet<{ ok: boolean; members: RosterMember[] }>('/api/focus/pairings/members'),
    // Fetched while a pairing is live too: the card names the other person by joining the pairing's
    // own record to this list, so the list has to be there when there is a pairing.
  })

  // Who the other side is, from the invite's own record. Only its two people may read it, and the
  // name itself comes from the roster above - the record carries the actor id and no name.
  const invitation = useQuery({
    queryKey: ['focus-pairing-record', pairing.data?.pairingId],
    queryFn: () =>
      apiGet<{ ok: boolean; pairing: PairingRecord }>(
        `/api/focus/pairings/${pairing.data?.pairingId ?? ''}`,
      ),
    enabled: typeof pairing.data?.pairingId === 'string',
  })

  // One ticker for the countdown, running only while there is an instant ahead of us.
  useEffect(() => {
    if (startsAtMs === null || startsAtMs <= Date.now()) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [startsAtMs])

  const refresh = () => void qc.invalidateQueries({ queryKey: ['focus-pairing'] })

  const invite = useMutation({
    mutationFn: () =>
      apiSend<{ ok: boolean }>('/api/focus/pairings', 'POST', { invitedActorId }),
    onSuccess: () => {
      setError(null)
      setInvitedActorId('')
      refresh()
    },
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.invites')
      setError(t('focPhone.pair.failed'))
    },
  })

  const confirm = useMutation({
    mutationFn: () =>
      apiSend<ConfirmResponse>(`/api/focus/pairings/${pairing.data?.pairingId ?? ''}/confirm`, 'POST'),
    onSuccess: (res) => {
      setConfirmedLocally(true)
      if (typeof res.startsAtMs === 'number') {
        setStartsAtMs(res.startsAtMs)
        setNow(Date.now())
      }
      refresh()
    },
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.invites')
      setError(t('focPhone.pair.failed'))
    },
  })

  const end = useMutation({
    mutationFn: () =>
      apiSend<EndResponse>(`/api/focus/pairings/${pairing.data?.pairingId ?? ''}/end`, 'POST'),
    onSuccess: () => {
      setConfirmedLocally(false)
      setStartsAtMs(null)
      refresh()
    },
    onError: (err) => {
      reportWriteFailure(err, 'failure.what.focusSession')
      setError(t('focPhone.pair.failed'))
    },
  })

  const peerName = namesAllowed
    ? ((roster.data?.members ?? []).find(
        (member) => member.actorId === invitation.data?.pairing.peerActorId,
      )?.name ?? null)
    : null
  const status = pairing.data?.status
  const frame = pairing.data?.frame
  const plannedEnd = frame !== undefined && frame.plannedEndMs > 0 ? frame.plannedEndMs : null
  // Narrowed in one expression: a boolean built from the null check does not narrow the value.
  const countdown =
    startsAtMs !== null && startsAtMs > now
      ? Math.max(1, Math.ceil((startsAtMs - now) / 1000))
      : null

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="space-y-3 p-4 text-xs"
      aria-labelledby="study-with-someone-title"
    >
      <header className="flex items-center gap-2">
        <Users className="h-4 w-4 text-indigo-400" aria-hidden="true" />
        <h2 id="study-with-someone-title" className="font-semibold text-strong">
          {t('focPhone.pair.title')}
        </h2>
      </header>
      <p className="text-tertiary leading-relaxed">{t('focPhone.pair.hint')}</p>
      {(status === 'invited' || status === 'running') && (
        // `claims.ts`'s own sentence: what crosses, and what never exists between the two.
        <p className="text-tertiary leading-relaxed">{t('focPhone.pair.scope')}</p>
      )}

      {error !== null && (
        <p role="alert" className="text-status-danger-text">
          {error}
        </p>
      )}

      {pairing.isError ? (
        <LoadFailure error={pairing.error} what={t('focPhone.pair.title')} onRetry={refresh} />
      ) : status === 'invited' ? (
        <div className="space-y-2">
          {peerName !== null && (
            <p className="text-tertiary">{t('focPhone.pair.invitedBy', { name: peerName })}</p>
          )}
          {confirmedLocally ? (
            <p className="text-tertiary">{t('focPhone.pair.confirmedWaiting')}</p>
          ) : (
            <button
              type="button"
              onClick={() => confirm.mutate()}
              disabled={confirm.isPending}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
            >
              {t('focPhone.pair.confirm')}
            </button>
          )}
        </div>
      ) : status === 'running' ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium text-strong">
            {countdown !== null ? (
              <span className="tabular-nums">{countdown}</span>
            ) : (
              t('focPhone.pair.running')
            )}
            {countdown === null && plannedEnd !== null && (
              <span className="ms-2 text-tertiary">
                {formatMoment(plannedEnd, locale, 'time')}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => end.mutate()}
            disabled={end.isPending}
            className="inline-flex items-center rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-secondary disabled:opacity-50 dark:border-white/10 [@media(pointer:coarse)]:min-h-11"
          >
            {t('focPhone.pair.end')}
          </button>
        </div>
      ) : status === 'ended' || status === 'expired' ? (
        // The line the route answered with, which is `early-end.ts`'s own sentence, rather than a
        // second copy of it in this card. A tab that learned of the end by polling has no answer to
        // read, so it falls back to the same sentence through the catalog.
        <p className="text-tertiary">{end.data?.notice ?? t('focPhone.pair.ended')}</p>
      ) : roster.isError ? (
        <LoadFailure error={roster.error} what={t('focPhone.pair.pick')} onRetry={() => void roster.refetch()} />
      ) : (roster.data?.members.length ?? 0) === 0 ? (
        <p className="text-tertiary">{t('focPhone.pair.empty')}</p>
      ) : !namesAllowed ? (
        // Rule 2 of AMB-3406: a shared display never shows another person's name, and a picker is
        // nothing but names. The card says why and leaves the invite to the person's own device.
        <p className="text-tertiary">{t('focPhone.pair.sharedNoPick')}</p>
      ) : (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (invitedActorId === '') return
            invite.mutate()
          }}
        >
          <label className="flex min-w-40 flex-1 flex-col gap-1">
            <span className="text-tertiary">{t('focPhone.pair.pick')}</span>
            <select
              value={invitedActorId}
              onChange={(event) => setInvitedActorId(event.target.value)}
              className="rounded-md border border-neutral-200 bg-black/30 px-2 py-1.5 text-xs text-strong dark:border-white/10"
              aria-label={t('focPhone.pair.pick')}
            >
              <option value="">{t('focPhone.pair.pick')}</option>
              {(roster.data?.members ?? []).map((member) => (
                <option key={member.actorId} value={member.actorId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={invite.isPending || invitedActorId === ''}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 [@media(pointer:coarse)]:min-h-11"
          >
            {t('focPhone.pair.invite')}
          </button>
        </form>
      )}
    </GlassPanel>
  )
}
