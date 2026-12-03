'use client'

import React from 'react'
import { formatAppNumber } from '@/lib/format'
import Link from 'next/link'
import { ArrowRight, Flame, Repeat2, Sparkles, Timer } from 'lucide-react'
import { FOCUS_TARGET_MINUTES } from '@learning-hub/core/agenda'
import { levelFromXp, levelProgress } from '@learning-hub/core/xp'
import { BentoTile } from '@/ui'
import { ProgressBar, ProgressRing } from '@/ui/Progress'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { EN_COPY, en, useDashCopy, type DashCopy } from '@/lib/dashboard-copy'
import { formatAppNumber } from '@/lib/format'

/**
 * What the learner should do right now, chosen from data the dashboard already has, in this
 * order: the most pressing agenda item (an exam inside its window outranks due cards), then an
 * open loop, then a calm default. One answer, one action: the rest of the page recedes.
 */
export function nextAction(
  d: DashboardData,
  cp: DashCopy = EN_COPY,
): {
  kind: 'review' | 'agenda' | 'loop' | 'start'
  title: string
  detail: string
  href: string
  cta: string
} {
  const { c, tUser, bidi } = cp
  const item = [...(d.agenda ?? [])].sort((a, b) => a.priority - b.priority)[0]
  if (item?.kind === 'review') {
    return {
      kind: 'review',
      title: c(
        'dash.hero.review.title',
        `${d.dueCount} ${en(d.dueCount, 'card is', 'cards are')} ready to review`,
        { count: d.dueCount },
      ),
      detail: c(
        'dash.hero.review.detail',
        'A short session now keeps them fresh. You can stop any time.',
      ),
      href: '/review',
      cta: c('dash.hero.review.cta', `Review ${d.dueCount} ${en(d.dueCount, 'card', 'cards')}`, {
        count: d.dueCount,
      }),
    }
  }
  if (item) {
    const detail = item.detailKey
      ? tUser(item.detailKey, item.detailParams)
      : item.detail
        ? bidi(item.detail)
        : c('dash.hero.agenda.detail', 'The next thing on your agenda.')
    return {
      kind: 'agenda',
      title: item.titleKey ? tUser(item.titleKey, item.titleParams) : bidi(item.title),
      detail,
      href: item.href,
      cta: c('dash.hero.agenda.cta', 'Open'),
    }
  }
  const loop = d.openLoops?.[0]
  if (loop) {
    return {
      kind: 'loop',
      title: bidi(loop.title),
      detail: bidi(loop.context),
      href: loop.href,
      cta: c('dash.hero.loop.cta', 'Pick it back up'),
    }
  }
  return {
    kind: 'start',
    title: c('dash.hero.start.title', 'Nothing is waiting for you'),
    detail: c(
      'dash.hero.start.detail',
      'Your queue is clear. Start a daily loop, or explore something new.',
    ),
    href: '/review',
    cta: c('dash.hero.start.cta', 'Start Daily Loop'),
  }
}

function CountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return (
    <span ref={ref} className="tnum">
      {formatAppNumber(value)}
    </span>
  )
}

/** The hero tile: the single next action, large and unmistakable. */
export function TodayHeroTile({ data: d }: { data: DashboardData }) {
  const cp = useDashCopy()
  const a = nextAction(d, cp)
  return (
    <BentoTile
      hero
      size="lg"
      tall
      aura="liquid"
      aria-labelledby="today-next-title"
      className="flex flex-col"
    >
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ac-text">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        {cp.c('dash.hero.upNext', 'Up next')}
      </p>
      <h2
        id="today-next-title"
        className="mt-3 max-w-[22ch] text-balance text-3xl font-bold leading-tight tracking-tight text-strong sm:text-4xl"
      >
        {a.title}
      </h2>
      <p className="mt-2 max-w-prose text-sm text-secondary sm:text-base">{a.detail}</p>
      <div className="mt-auto pt-6">
        <Link href={a.href} className="btn h-12 px-6 text-base">
          {a.kind === 'review' ? (
            <Repeat2 className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
          )}
          {a.cta}
        </Link>
      </div>
    </BentoTile>
  )
}

/** Small status tiles. Each one answers a single question and never shames. */
export function TodayStatTiles({ data: d }: { data: DashboardData }) {
  const { c } = useDashCopy()
  const level = levelFromXp(d.xpTotal)
  const lvl = levelProgress(d.xpTotal)
  const focusGoal = Math.min(1, d.focusMinutesToday / FOCUS_TARGET_MINUTES)
  return (
    <>
      <BentoTile
        size="stat"
        eyebrow={c('dash.stat.streak', 'Streak')}
        aria-label={c('dash.stat.streak', 'Streak')}
        aura="wave"
      >
        <div className="flex items-end gap-2">
          <Flame className="mb-1 h-6 w-6 text-status-warning-text" aria-hidden="true" />
          <span className="text-4xl font-bold leading-none text-strong">
            <CountUp value={d.streak.current} />
          </span>
          <span className="pb-0.5 text-sm text-tertiary">
            {d.streak.current === 1 ? c('dash.stat.day', 'day') : c('dash.stat.days', 'days')}
          </span>
        </div>
        <p className="mt-3 text-xs text-tertiary">
          {c('dash.stat.best', `Best ${d.streak.best}d`, { days: d.streak.best })}
          {d.streak.freezes > 0
            ? ` · ${c(
                'dash.stat.freezesSaved',
                `${d.streak.freezes} ${en(d.streak.freezes, 'freeze', 'freezes')} saved`,
                { count: d.streak.freezes },
              )}`
            : ''}
        </p>
      </BentoTile>

      <BentoTile
        size="stat"
        eyebrow={c('dash.stat.level', `Level ${level}`, { level })}
        aria-label={c('dash.stat.levelProgress', 'Level progress')}
        aura="capsule"
      >
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold leading-none text-strong">
            <CountUp value={d.xpToday} />
          </span>
          <span className="pb-0.5 text-sm text-tertiary">{c('dash.stat.xpToday', 'XP today')}</span>
        </div>
        <ProgressBar
          value={lvl}
          label={c('dash.stat.toLevel', `Progress to level ${level + 1}`, { level: level + 1 })}
          className="mt-3"
        />
        <p className="mt-2 text-xs text-tertiary tnum">
          {c('dash.stat.pctToLevel', `${Math.round(lvl * 100)}% to level ${level + 1}`, {
            pct: Math.round(lvl * 100),
            level: level + 1,
          })}
        </p>
      </BentoTile>

      <BentoTile
        size="stat"
        eyebrow={c('dash.stat.focus', 'Focus')}
        aria-label={c('dash.stat.focusToday', 'Focus today')}
        aura="cone"
      >
        <div className="flex items-center gap-3">
          <ProgressRing
            value={focusGoal}
            size={56}
            label={c('dash.stat.focusGoal', 'Focus goal')}
          />
          <div>
            <p className="text-2xl font-bold leading-none text-strong">
              <span className="tnum">{d.focusMinutesToday}</span>
              <span className="ms-1 text-sm font-normal text-tertiary">
                {c('dash.stat.min', 'min')}
              </span>
            </p>
            <p className="mt-1 text-xs text-tertiary">
              {c('dash.stat.ofGoal', `of ${FOCUS_TARGET_MINUTES} min goal`, {
                goal: FOCUS_TARGET_MINUTES,
              })}
            </p>
          </div>
        </div>
        <Link
          href="/focus"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ac-text hover:underline"
        >
          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          {c('dash.stat.startFocus', 'Start a focus block')}
        </Link>
      </BentoTile>
    </>
  )
}
