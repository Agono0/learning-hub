'use client'

/**
 * EnergyCurveCard (spec 08.05, AMB-501): the curve the planner orders flexible work by, where it came
 * from, and the switch that turns it off.
 *
 * Three things this card is careful about:
 * - It never calls the default curve a reading of the learner. Until MIN_RATED_SESSIONS_FOR_FIT rated
 *   sessions exist it says "default", and the disclaimer sentence sits under the chart either way
 *   (rules 1 and 7).
 * - The fit is shown with the number of sessions behind it, and each moved hour says how many ratings
 *   moved it (rule 3, "what changed and why").
 * - Turning it off keeps due order, and says so (rule 5). Resetting clears the stored fit (rule 6).
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import {
  MIN_RATED_SESSIONS_FOR_FIT,
  defaultEnergyCurve,
  fitEnergyCurve,
  type EnergyCurve,
  type FocusRating,
} from '@learning-hub/core/planner/energy'
import { apiGet } from '@/lib/transport'
import { readResultOf } from '@/lib/read-state'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout } from '@/ui'
import {
  clearStoredFit,
  ratingsFromSessions,
  hydratePlannerDay,
  readEnergyEnabled,
  readStoredFit,
  writeEnergyEnabled,
  writeStoredFit,
  type SessionRowForEnergy,
} from '@/lib/planner-day'
import { formatMinuteOfDay } from '@/lib/planner-day-blocks'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** The hour with the highest and the lowest attention, for the two summary lines. */
function extremes(curve: EnergyCurve): { peak: number; dip: number } {
  let peak = 0
  let dip = 0
  curve.points.forEach((point, hour) => {
    if (point.value > curve.points[peak].value) peak = hour
    if (point.value < curve.points[dip].value) dip = hour
  })
  return { peak, dip }
}

export function EnergyCurveCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [enabled, setEnabled] = useState<boolean>(() => readEnergyEnabled())
  const [cleared, setCleared] = useState<boolean>(false)

  const sessionsRead = useQuery<{ sessions: SessionRowForEnergy[] }>({
    queryKey: ['sessions', 'energy'],
    queryFn: () => apiGet<{ sessions: SessionRowForEnergy[] }>('/api/sessions', { limit: 60 }),
  })
  // A read that failed is not "no sessions". The subtitle and the needs-line below are claims
  // about the person's own history, so they are drawn only from an answer (#7977); the chart keeps
  // its labelled default, which is a curve, not a statement about their data.
  const sessionsState = readResultOf(sessionsRead)

  const ratings: FocusRating[] = useMemo(
    () =>
      ratingsFromSessions(
        sessionsState.status === 'ready' ? (sessionsState.data.sessions ?? []) : [],
      ),
    [sessionsState],
  )
  const fit = useMemo(() => fitEnergyCurve(ratings), [ratings])

  // Keep the stored fit beside its session count, unless the learner just cleared it (rule 6).
  useEffect(() => {
    if (cleared) return
    if (!fit.curve.isDefault) writeStoredFit(fit.curve)
  }, [fit, cleared])

  // The server row is the copy that follows the person to another device; pull it once, then the
  // local mirror is the one this card reads. `hydrated` re-runs the read after it lands.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    let alive = true
    void hydratePlannerDay().then(() => {
      if (alive) setHydrated(true)
    })
    return () => {
      alive = false
    }
  }, [])

  const stored = useMemo(() => readStoredFit(), [fit, hydrated])
  const curve: EnergyCurve = cleared
    ? defaultEnergyCurve()
    : !fit.curve.isDefault
      ? fit.curve
      : (stored ?? defaultEnergyCurve())
  const { peak, dip } = extremes(curve)
  const movedHours = fit.adjustments.slice(0, 3)

  const toggle = () => {
    const next = !enabled
    setEnabled(next)
    writeEnergyEnabled(next)
  }

  const reset = () => {
    clearStoredFit()
    setCleared(true)
  }

  return (
    <GlassPanel
      as="section"
      aria-labelledby="energy-fit-title"
      radius={18}
      className="p-4 space-y-3"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 id="energy-fit-title" className="flex items-center gap-2 text-sm font-medium">
            <Sparkles aria-hidden className="h-4 w-4" />
            {t('planner.day.energyTitle')}
          </h2>
          {sessionsState.status === 'failed' ? null : (
            <p className="text-xs text-secondary">
              {curve.isDefault
                ? t('planner.day.energyDefault')
                : t('planner.day.energyFitted', { sessions: String(curve.sessions) })}
            </p>
          )}
        </div>
        <Button variant="ghost" onClick={toggle} aria-pressed={enabled}>
          {enabled ? t('planner.day.energyOff') : t('planner.day.energyOn')}
        </Button>
      </header>

      <div
        className="flex h-24 items-end gap-1"
        // Time runs left to right in both directions, so the chart itself is not mirrored (AMB-501 RTL).
        dir="ltr"
        role="img"
        aria-label={t('planner.day.energyTitle')}
      >
        {curve.points.map((point) => (
          <div
            key={point.hour}
            className="flex-1 rounded-sm bg-hub-accent/60"
            style={{ height: `${Math.max(4, Math.round(point.value * 100))}%` }}
            title={`${formatMinuteOfDay(point.hour * 60)}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
        <span>{t('planner.day.energyPeak', { time: formatMinuteOfDay(peak * 60) })}</span>
        <span>{t('planner.day.energyDip', { time: formatMinuteOfDay(dip * 60) })}</span>
      </div>

      {sessionsState.status === 'failed' ? (
        <LocalizedLoadFailure
          error={sessionsState.error}
          what={t('planner.day.energyTitle')}
          onRetry={() => void sessionsRead.refetch()}
        />
      ) : ratings.length < MIN_RATED_SESSIONS_FOR_FIT ? (
        <p className="text-xs text-secondary">
          {t('planner.day.energyNeeds', {
            count: MIN_RATED_SESSIONS_FOR_FIT - ratings.length,
          })}
        </p>
      ) : null}

      {!curve.isDefault && movedHours.length > 0 ? (
        <ul className="space-y-1 text-xs text-secondary">
          {movedHours.map((hour) => (
            <li key={hour.hour}>
              {t('planner.day.energyChanged', {
                hour: String(hour.hour),
                delta: `${hour.delta > 0 ? '+' : ''}${hour.delta.toFixed(2)}`,
                ratings: String(hour.ratings),
              })}
            </li>
          ))}
        </ul>
      ) : null}

      <Callout tone="neutral">{t('planner.day.energyDisclaimer')}</Callout>

      {!curve.isDefault || cleared ? (
        <Button variant="ghost" onClick={reset} disabled={curve.isDefault && cleared}>
          {cleared ? t('planner.day.energyResetDone') : t('planner.day.energyReset')}
        </Button>
      ) : null}
    </GlassPanel>
  )
}
