'use client'

import React, { useState } from 'react'
import { Box, Compass, Eye, Sparkles, Volume2 } from 'lucide-react'
import type { SpatialLocus } from '@learning-hub/core/spatial'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { isolateFigure } from '@/lib/studio-a11y'

export interface SpatialLocusHUDProps {
  locus: SpatialLocus
  distanceMeters: number
  stereoPan?: number // -1.0 (Left) to +1.0 (Right)
  retentionBonusMultiplier?: number // e.g. 1.25x
  cardContent?: {
    front: string
    back: string
  }
  onRecordRecall?: (rating: 1 | 2 | 3 | 4) => void
  onStartTour?: () => void
  onClose?: () => void
  className?: string
}

export function SpatialLocusHUD({
  locus,
  distanceMeters,
  stereoPan = 0,
  retentionBonusMultiplier = 1.22,
  cardContent,
  onRecordRecall,
  onStartTour,
  onClose,
  className,
}: SpatialLocusHUDProps) {
  const [isRevealed, setIsRevealed] = useState(false)

  const panDirection =
    Math.abs(stereoPan) < 0.15
      ? 'Center'
      : stereoPan < 0
        ? `${isolateFigure(Math.round(Math.abs(stereoPan) * 100), '%')} Left`
        : `${isolateFigure(Math.round(stereoPan * 100), '%')} Right`

  const assetBadge =
    locus.assetType === 'holographic_orb'
      ? { label: 'Holographic Orb', color: 'border-sky-500/30 bg-sky-500/10 text-status-info-text' }
      : locus.assetType === 'wall_canvas'
        ? {
            label: 'Wall Canvas',
            color: 'border-emerald-500/30 bg-emerald-500/10 text-status-success-text',
          }
        : {
            label: 'Pedestal Plaque',
            color: 'border-amber-500/30 bg-amber-500/10 text-status-warning-text',
          }

  return (
    <MotionSurface
      id="hud.spatial-locus"
      className={cx(
        'relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 p-5 shadow-2xl backdrop-blur-xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] shadow-indigo-500/20 text-neutral-800 dark:text-slate-200',
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-200/70 dark:border-white/5 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-11 font-semibold',
                assetBadge.color,
              )}
            >
              <Box className="h-3 w-3" />
              {assetBadge.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-11 font-bold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3 w-3 text-status-warning-text" />
              {retentionBonusMultiplier.toFixed(2)}x Spatial Retention
            </span>
          </div>
          <h3 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
            {locus.title}
          </h3>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-7 items-center justify-center rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 text-faint hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* Spatial Telemetry Bar */}
      <div className="my-3 grid grid-cols-2 gap-2 text-xs">
        <div className="panel-inset px-3 py-2">
          <span className="text-10 uppercase tracking-wider text-faint block mb-0.5">
            Proximity
          </span>
          <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
            {distanceMeters.toFixed(1)}m away
          </span>
        </div>
        <div className="panel-inset px-3 py-2">
          <span className="text-10 uppercase tracking-wider text-faint block mb-0.5 flex items-center gap-1">
            <Volume2 className="h-3 w-3 text-indigo-600 dark:text-indigo-400" /> Spatial Pan
          </span>
          <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
            {panDirection}
          </span>
        </div>
      </div>

      {/* Linked Mnemonic Card Recall Box */}
      {cardContent ? (
        <div className="my-3 space-y-3 rounded-xl border border-neutral-200/70 dark:border-white/5 bg-neutral-50/60 dark:bg-slate-950/60 p-4">
          <div className="space-y-1">
            <span className="text-10 uppercase font-semibold text-faint tracking-wider">
              Prompt (Front)
            </span>
            <p className="text-sm font-semibold text-neutral-900 dark:text-slate-100">
              {cardContent.front}
            </p>
          </div>

          {isRevealed ? (
            <div className="space-y-1 border-t border-neutral-200 dark:border-white/10 pt-2 animate-fade-in">
              <span className="text-10 uppercase font-semibold text-status-success-text tracking-wider">
                Mnemonic Target (Back)
              </span>
              <p className="text-xs text-neutral-800 dark:text-slate-200 leading-relaxed">
                {cardContent.back}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 py-2 text-xs font-semibold text-secondary hover:bg-neutral-900/10 dark:hover:bg-white/10 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] shadow-sm"
            >
              <Eye className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Reveal Answer (Space)</span>
            </button>
          )}

          {/* FSRS Rating Buttons */}
          {isRevealed && onRecordRecall && (
            <div className="grid grid-cols-4 gap-1.5 pt-2">
              <button
                type="button"
                onClick={() => onRecordRecall(1)}
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 py-1.5 text-center text-xs font-semibold text-danger-text hover:bg-rose-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
              >
                Again
              </button>
              <button
                type="button"
                onClick={() => onRecordRecall(2)}
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 py-1.5 text-center text-xs font-semibold text-status-warning-text hover:bg-amber-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
              >
                Hard
              </button>
              <button
                type="button"
                onClick={() => onRecordRecall(3)}
                className="rounded-lg border border-sky-500/30 bg-sky-500/10 py-1.5 text-center text-xs font-semibold text-status-info-text hover:bg-sky-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
              >
                Good
              </button>
              <button
                type="button"
                onClick={() => onRecordRecall(4)}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-1.5 text-center text-xs font-semibold text-status-success-text hover:bg-emerald-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
              >
                Easy
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="panel-inset my-3 p-3 text-xs text-faint">
          <p>
            {locus.contentPreview ||
              'Spatial anchor placeholder — link a flashcard to enable spatial review.'}
          </p>
        </div>
      )}

      {/* Actions */}
      {onStartTour && (
        <button
          type="button"
          onClick={onStartTour}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-600/20 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/30 hover:text-neutral-900 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] shadow-sm"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Start Guided Tour from Here</span>
        </button>
      )}
    </MotionSurface>
  )
}
