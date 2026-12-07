'use client'

/**
 * The raid panel (spec 21 SOC-1404, SOC-1406). Pure props, so the markup can be rendered and checked
 * without a server: the places left, the target bar, the join button only when there is a place, and
 * once the raid has ended the result instead of the bar.
 *
 * The party's membership is a count. There is no list of who is in it and no order by contribution,
 * because the rules build the total from the party's damage and a ranking is the thing this spec rules
 * out. The result says how many joined and nothing about who.
 */
import React from 'react'
import './community-lane-catalogs'

export interface RaidView {
  id: string
  status: 'waiting' | 'active' | 'victory' | 'defeat'
  limit: number
  joined: number
  placesLeft: number
  open: boolean
  /** Whether the person looking is one of the party. Not derivable from `joined` or `open`. */
  youJoined: boolean
  target: number
  total: number
  remaining: number
  percent: number | null
  endsAt: string | null
}

export interface RaidResultView {
  total: number
  goal: number
  met: boolean
  membersJoined: number
  bonusPercent: number
  bonusScope: 'guild_score'
  computedAt: string
}

export type RaidRefusal = 'raid_full' | 'already_joined' | 'raid_ended' | 'not_joined' | 'other'

export interface RaidPanelProps {
  raid: RaidView
  result: RaidResultView | null
  refusal: RaidRefusal | null
  busy: boolean
  onJoin: () => void
  onLeave: () => void
  /** The translator from @learning-hub/core/i18n; the panel calls its `t`. */
  t: { t: (key: string, vars?: Record<string, string | number>) => string }
}

export function RaidPanel({ raid, result, refusal, busy, onJoin, onLeave, t }: RaidPanelProps) {
  const ended = raid.status === 'victory' || raid.status === 'defeat'
  const refusalText: Record<RaidRefusal, string> = {
    raid_full: t.t('l9.raid.full', { limit: String(raid.limit) }),
    already_joined: t.t('l9.raid.already'),
    raid_ended: t.t('l9.raid.ended'),
    not_joined: t.t('l9.raid.notJoined'),
    other: t.t('l9.raid.refused'),
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">{t.t('l9.raid.title')}</h1>
      <p className="mt-1 text-sm opacity-70">
        {t.t('l9.raid.places', {
          joined: String(raid.joined),
          limit: String(raid.limit),
          left: String(raid.placesLeft),
        })}
      </p>

      {ended && result ? (
        <section className="mt-6 rounded border p-4" aria-label={t.t('l9.raid.resultTitle')}>
          <h2 className="font-medium">{t.t('l9.raid.resultTitle')}</h2>
          <p className="mt-2">
            {t.t('l9.raid.resultTotal', { total: result.total, goal: result.goal })}
          </p>
          <p className="mt-1">
            {result.met ? t.t('l9.raid.resultMet') : t.t('l9.raid.resultMissed')}
          </p>
          <p className="mt-1 text-sm opacity-70">
            {t.t('l9.raid.resultMembers', { count: result.membersJoined })}
          </p>
          <p className="mt-1 text-sm opacity-70">
            {t.t('l9.raid.resultBonus', {
              percent: String(result.bonusPercent),
              scope: t.t('l9.raid.bonusScope'),
            })}
          </p>
        </section>
      ) : (
        <section className="mt-6" aria-label={t.t('l9.raid.targetTitle')}>
          <h2 className="font-medium">{t.t('l9.raid.targetTitle')}</h2>
          <p className="mt-2">
            {t.t('l9.raid.target', { total: raid.total, target: raid.target })}
          </p>
          <div
            className="mt-2 h-2 w-full rounded bg-black/10"
            role="img"
            aria-label={t.t('l9.raid.targetTitle')}
          >
            <div
              className="h-2 rounded bg-emerald-600"
              style={{ width: `${raid.percent ?? 0}%` }}
            />
          </div>
          {raid.percent === null ? (
            <p className="mt-2 text-sm opacity-70">{t.t('l9.raid.noTarget')}</p>
          ) : null}
          {ended ? (
            <p className="mt-2 text-sm opacity-70">{t.t('l9.raid.ended')}</p>
          ) : (
            <p className="mt-2 text-sm opacity-70">
              {t.t('l9.raid.remaining', { n: raid.remaining })}
            </p>
          )}
        </section>
      )}

      {refusal ? (
        <p role="alert" className="mt-4 text-sm text-danger-text">
          {refusalText[refusal]}
        </p>
      ) : null}

      {!ended && raid.open && !raid.youJoined ? (
        <button
          type="button"
          className="mt-6 rounded bg-emerald-700 px-4 py-2 text-white disabled:opacity-50"
          onClick={onJoin}
          disabled={busy}
        >
          {t.t('l9.raid.join')}
        </button>
      ) : null}
      {!ended && !raid.open ? (
        <p className="mt-6 text-sm opacity-70">
          {t.t('l9.raid.fullNote', { limit: String(raid.limit) })}
        </p>
      ) : null}
      {!ended && raid.youJoined ? (
        <button
          type="button"
          className="mt-6 ms-2 rounded border px-4 py-2 disabled:opacity-50"
          onClick={onLeave}
          disabled={busy}
        >
          {t.t('l9.raid.leave')}
        </button>
      ) : null}
    </div>
  )
}
