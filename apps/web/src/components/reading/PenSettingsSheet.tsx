'use client'

/**
 * Pen settings sheet (spec 18/32 PEN-001, PEN-003, PEN-006, PEN-007).
 *
 * One sheet sets what a stylus, a finger and a mouse do on the page: the pressure curve (three presets
 * and a custom slider), tilt shading, the writing hand, smoothing per tool, the hover ring and how a
 * finger or mouse sets width. The test pad at the top draws with the live settings, so every control
 * shows its effect as it is changed. Hover never draws and nothing depends on it (PEN-006 rules 2 and
 * 3). The settings belong to this device (PEN-001 rule 6); the caller stores them.
 */
import React, { useRef, useState } from 'react'
import { Sheet, Toggle } from '@/ui'
import type { InkPoint } from '@learning-hub/core/ink'
import {
  CUSTOM_EXPONENT_MAX,
  CUSTOM_EXPONENT_MIN,
  SMOOTHING_LEVELS,
  fingerWidth,
  hoverEnabled,
  penWidth,
  smoothPoints,
  tiltOpacity,
  type CurveChoice,
  type PenSettings,
  type SmoothTool,
  type SmoothingLevel,
} from '@learning-hub/core/ink/pen-settings'
import { hoverPreview } from '@learning-hub/core/penhints/hover'
import type { PointerKind } from '@learning-hub/core/penhints/pressure'
import './reading-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export interface PenSettingsSheetProps {
  open: boolean
  onClose: () => void
  settings: PenSettings
  onChange: (next: PenSettings) => void
  t: T
  reducedMotion?: boolean
}

const CURVES: CurveChoice[] = ['light', 'normal', 'firm', 'custom']
const BASE_WIDTH = 4

interface PadStroke {
  id: number
  pointer: PointerKind
  tilt: number
  points: InkPoint[]
}

function pointerKind(raw: string): PointerKind {
  return raw === 'pen' || raw === 'touch' ? raw : 'mouse'
}

const chip = (on: boolean) =>
  on
    ? 'min-h-11 rounded-lg bg-ac-text/10 px-3 text-sm font-medium'
    : 'min-h-11 rounded-lg px-3 text-sm text-secondary'

/** The test pad: draws with the settings now in force, so a change shows at once. */
function TestPad({
  settings,
  t,
  reducedMotion,
}: Pick<PenSettingsSheetProps, 'settings' | 't'> & { reducedMotion: boolean }) {
  const [strokes, setStrokes] = useState<PadStroke[]>([])
  const [hover, setHover] = useState<{ x: number; y: number; kind: PointerKind } | null>(null)
  const live = useRef<PadStroke | null>(null)
  const nextId = useRef(1)
  const box = useRef<HTMLDivElement | null>(null)

  const at = (e: React.PointerEvent): InkPoint => {
    const r = box.current?.getBoundingClientRect()
    return {
      x: e.clientX - (r?.left ?? 0),
      y: e.clientY - (r?.top ?? 0),
      p: e.pressure > 0 ? e.pressure : 0.5,
      t: Math.round(e.timeStamp),
    }
  }

  const down = (e: React.PointerEvent) => {
    const kind = pointerKind(e.pointerType)
    const tilt = Math.max(Math.abs(e.tiltX || 0), Math.abs(e.tiltY || 0))
    const s: PadStroke = { id: nextId.current++, pointer: kind, tilt, points: [at(e)] }
    live.current = s
    setHover(null)
    setStrokes((prev) => [...prev.slice(-7), s])
  }
  const move = (e: React.PointerEvent) => {
    const kind = pointerKind(e.pointerType)
    const s = live.current
    if (!s) {
      // Hover: only a pen reports it, and it only shows a ring. It never draws (PEN-006 rule 2).
      setHover(e.buttons === 0 && kind === 'pen' ? { ...at(e), kind } : null)
      return
    }
    s.points = [...s.points, at(e)]
    setStrokes((prev) => prev.map((x) => (x.id === s.id ? { ...s } : x)))
  }
  const up = () => {
    const s = live.current
    live.current = null
    if (!s) return
    // Smoothing is shown on a copy once the stroke ends; the raw points stay as they were drawn.
    const smoothed = { ...s, points: smoothPoints(s.points, settings.smoothing.pen) }
    setStrokes((prev) => prev.map((x) => (x.id === s.id ? smoothed : x)))
  }

  const widthAt = (s: PadStroke, i: number): number => {
    const pt = s.points[i]!
    if (s.pointer === 'pen') return penWidth(settings, BASE_WIDTH, pt.p, 'pen')
    const prev = s.points[i - 1]
    const dt = prev ? Math.max(1, pt.t - prev.t) : 1
    const speed = prev ? Math.hypot(pt.x - prev.x, pt.y - prev.y) / dt : 0
    return fingerWidth(settings, BASE_WIDTH, speed, s.pointer)
  }

  const preview = hover
    ? hoverPreview(hoverEnabled(settings, reducedMotion), hover.kind, BASE_WIDTH)
    : null

  return (
    <div>
      <div
        ref={box}
        data-testid="pen-test-pad"
        role="img"
        aria-label={t('pen.pad.label')}
        className="relative h-40 w-full touch-none overflow-hidden rounded-xl border border-ac-text/20"
        style={{ touchAction: 'none' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHover(null)}
      >
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {strokes.map((s) =>
            s.points.slice(1).map((pt, i) => {
              const a = s.points[i]!
              return (
                <line
                  key={`${s.id}-${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="currentColor"
                  strokeOpacity={tiltOpacity(settings, s.tilt)}
                  strokeWidth={widthAt(s, i + 1)}
                  strokeLinecap="round"
                />
              )
            }),
          )}
          {hover && preview ? (
            <circle
              data-testid="pen-hover-ring"
              cx={hover.x}
              cy={hover.y}
              r={preview.size / 2 + 2}
              fill="none"
              stroke="currentColor"
              className={preview.animated ? 'transition-[cx,cy,r]' : undefined}
            />
          ) : null}
        </svg>
        {strokes.length === 0 ? (
          <p className="pointer-events-none absolute inset-0 grid place-items-center p-3 text-center text-xs text-tertiary">
            {t('pen.pad.hint')}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        className="mt-2 min-h-11 rounded-lg px-3 text-sm text-secondary"
        onClick={() => setStrokes([])}
      >
        {t('pen.pad.clear')}
      </button>
    </div>
  )
}

export function PenSettingsSheet({
  open,
  onClose,
  settings,
  onChange,
  t,
  reducedMotion = false,
}: PenSettingsSheetProps) {
  const set = (patch: Partial<PenSettings>) => onChange({ ...settings, ...patch })
  const setLevel = (tool: SmoothTool, level: SmoothingLevel) =>
    set({ smoothing: { ...settings.smoothing, [tool]: level } })

  return (
    <Sheet open={open} onClose={onClose} title={t('pen.title')} closeLabel={t('pen.close')}>
      <div className="space-y-5 p-4">
        <p className="text-xs text-tertiary">{t('pen.perDevice')}</p>

        <section aria-label={t('pen.pad.title')}>
          <h3 className="text-sm font-medium">{t('pen.pad.title')}</h3>
          <div className="mt-2">
            <TestPad settings={settings} t={t} reducedMotion={reducedMotion} />
          </div>
        </section>

        <section aria-label={t('pen.curve.title')}>
          <h3 className="text-sm font-medium">{t('pen.curve.title')}</h3>
          <div role="group" aria-label={t('pen.curve.title')} className="mt-2 flex flex-wrap gap-1">
            {CURVES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={settings.curve === c}
                className={chip(settings.curve === c)}
                onClick={() => set({ curve: c })}
              >
                {t(`pen.curve.${c}`)}
              </button>
            ))}
          </div>
          {settings.curve === 'custom' ? (
            <label className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span>{t('pen.curve.custom.label')}</span>
              <input
                type="range"
                min={CUSTOM_EXPONENT_MIN}
                max={CUSTOM_EXPONENT_MAX}
                step={0.1}
                value={settings.customExponent}
                aria-label={t('pen.curve.custom.label')}
                onChange={(e) => set({ customExponent: Number(e.target.value) })}
              />
            </label>
          ) : null}
        </section>

        <section aria-label={t('pen.tilt.title')}>
          <Toggle
            label={t('pen.tilt.title')}
            description={t('pen.tilt.note')}
            checked={settings.tilt}
            onChange={(next) => set({ tilt: next })}
          />
        </section>

        <section aria-label={t('pen.hand.title')}>
          <h3 className="text-sm font-medium">{t('pen.hand.title')}</h3>
          <div role="group" aria-label={t('pen.hand.title')} className="mt-2 flex gap-1">
            {(['left', 'right'] as const).map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={settings.hand === h}
                className={chip(settings.hand === h)}
                onClick={() => set({ hand: h })}
              >
                {t(`pen.hand.${h}`)}
              </button>
            ))}
          </div>
        </section>

        <section aria-label={t('pen.smooth.title')}>
          <h3 className="text-sm font-medium">{t('pen.smooth.title')}</h3>
          <p className="mt-1 text-xs text-tertiary">{t('pen.smooth.note')}</p>
          {(['pen', 'highlighter'] as const).map((tool) => (
            <label key={tool} className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span>
                {t(`pen.smooth.${tool}`)}:{' '}
                {settings.smoothing[tool] === 0 ? t('pen.smooth.raw') : settings.smoothing[tool]}
              </span>
              <input
                type="range"
                min={0}
                max={SMOOTHING_LEVELS[SMOOTHING_LEVELS.length - 1]}
                step={1}
                value={settings.smoothing[tool]}
                aria-label={t(`pen.smooth.${tool}`)}
                onChange={(e) => setLevel(tool, Number(e.target.value) as SmoothingLevel)}
              />
            </label>
          ))}
        </section>

        <section aria-label={t('pen.hover.title')}>
          <Toggle
            label={t('pen.hover.title')}
            description={t('pen.hover.note')}
            checked={settings.hover}
            onChange={(next) => set({ hover: next })}
          />
        </section>

        <section aria-label={t('pen.finger.title')}>
          <h3 className="text-sm font-medium">{t('pen.finger.title')}</h3>
          <div role="group" aria-label={t('pen.finger.title')} className="mt-2 flex gap-1">
            {(['constant', 'speed'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={settings.fingerWidth === m}
                className={chip(settings.fingerWidth === m)}
                onClick={() => set({ fingerWidth: m })}
              >
                {t(`pen.finger.${m}`)}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-tertiary">{t('pen.finger.note')}</p>
        </section>
      </div>
    </Sheet>
  )
}
