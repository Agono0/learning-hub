'use client'

import type { ReactNode } from 'react'
import { Activity, Moon, ShieldCheck, Sparkles, Volume2, Wand2 } from 'lucide-react'
import { Badge } from './Feedback'
import { Button } from './Button'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SleepConsolidationHUDProps {
  /** Total cues in the night queue */
  activeCuesCount: number
  /** Cues already played softly during the sleep session */
  playedCuesCount: number
  /** Forecasted retention improvement (e.g. 0.22 = +22%) */
  forecastedRetentionGain?: number
  /** Frequency in Hz currently being played */
  currentFrequency?: number | null
  /** Whether the full night OLED screen is active */
  isNightMode: boolean
  /** Toggle callback */
  onToggleNightMode: () => void
  /** Trigger to mint recent reviews into TMR cues */
  onMintQueue?: () => void
  /** Loading state for minting */
  isMinting?: boolean
  className?: string
}

/**
 * Targeted Memory Reactivation (TMR) Sleep Consolidation HUD.
 * Grounded in Rasch & Born (2007, 2013) Slow-Wave Sleep memory replay.
 */
export function SleepConsolidationHUD({
  activeCuesCount,
  playedCuesCount,
  forecastedRetentionGain = 0.22,
  currentFrequency,
  isNightMode,
  onToggleNightMode,
  onMintQueue,
  isMinting = false,
  className,
}: SleepConsolidationHUDProps): ReactNode {
  const { t } = useAppTranslator()
  const boostPct = Math.round(forecastedRetentionGain * 100)

  return (
    <div
      // Intentional dark surface (same night-mode sleep design as SleepConsolidationStudio,
      // ux-audit D1): `dark` scopes the dark token ramp and bg-(--hub-bg) gives the
      // translucent gradient and bg-neutral-900/60 tiles the opaque dark backdrop they
      // assume. Without both, light mode washed the tiles to gray mud with dark-ink token
      // text: measured 1.28-2.51:1 on /sleep-tmr light (AA floor 4.5:1). In dark mode
      // --hub-bg paints over --hub-bg, so the dark render is pixel-identical.
      className={cx(
        'dark panel-glass relative overflow-hidden p-5 space-y-5 border border-indigo-500/20 shadow-lg bg-white dark:bg-(--hub-bg)',
        'bg-linear-to-b from-indigo-950/20 via-neutral-900/40 to-neutral-950/60',
        className,
      )}
    >
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -start-20 -bottom-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-inner">
            <Moon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
              {t('s57.sleephud.01')}
              <Badge tone="violet" dot pulse={isNightMode}>
                {isNightMode ? t('s57.sleephud.02') : t('s57.sleephud.03')}
              </Badge>
            </h3>
            <p className="text-xs text-faint">{t('s57.sleephud.04')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onMintQueue && (
            <Button
              variant="ghost"
              onClick={onMintQueue}
              disabled={isMinting}
              className="border border-neutral-700 bg-neutral-800/80 text-xs text-neutral-200 hover:bg-neutral-700"
            >
              <Wand2 className="h-3.5 w-3.5 me-1 text-indigo-400" />
              {isMinting ? t('s57.sleephud.05') : t('s57.sleephud.06')}
            </Button>
          )}

          <Button
            variant={isNightMode ? 'danger' : 'primary'}
            onClick={onToggleNightMode}
            className="text-xs shadow-md"
          >
            <Moon className="h-3.5 w-3.5 me-1" />
            {isNightMode ? t('s57.sleephud.07') : t('s57.sleephud.08')}
          </Button>
        </div>
      </div>

      {/* Visual Telemetry Grid */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/60 p-3.5">
          <div className="text-xs text-faint flex items-center justify-between">
            <span>{t('s57.sleephud.09')}</span>
            <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="mt-1 text-xl font-bold font-mono text-neutral-100 flex items-baseline gap-1.5">
            {activeCuesCount}
            <span className="text-xs font-normal text-faint">{t('s57.sleephud.10')}</span>
          </div>
          <div className="mt-0.5 text-11 text-tertiary">
            {t('s57.sleephud.11', { count: playedCuesCount })}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/60 p-3.5">
          <div className="text-xs text-faint flex items-center justify-between">
            <span>{t('s57.sleephud.12')}</span>
            <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
          </div>
          <div className="mt-1 text-xl font-bold font-mono text-status-success-text flex items-baseline gap-1.5">
            +{boostPct}%
            <span className="text-xs font-normal text-faint">{t('s57.sleephud.13')}</span>
          </div>
          <div className="mt-0.5 text-11 text-tertiary">Empirical SWS effect size d ≈ 0.45</div>
        </div>

        <div className="rounded-xl border border-neutral-800/80 bg-neutral-900/60 p-3.5">
          <div className="text-xs text-faint flex items-center justify-between">
            <span>{t('s57.sleephud.14')}</span>
            <Activity className="h-3.5 w-3.5 text-status-info-text" />
          </div>
          <div className="mt-1 text-xl font-bold font-mono text-status-info-text flex items-baseline gap-1.5">
            {currentFrequency ? `${Math.round(currentFrequency)} Hz` : t('s57.sleephud.15')}
          </div>
          <div className="mt-0.5 text-11 text-tertiary">{t('s57.sleephud.16')}</div>
        </div>
      </div>

      {/* Protocol safety info */}
      <div className="relative z-10 flex items-start gap-2.5 rounded-lg border border-indigo-500/20 bg-indigo-950/20 p-3 text-xs text-neutral-300">
        <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />
        <div>
          <span className="font-semibold text-neutral-100">{t('s57.sleephud.17')}</span>
          {t('s57.sleephud.18', { min: 20, max: 35, year: '2013' })}
        </div>
      </div>
    </div>
  )
}
