'use client'

/**
 * The pen, as a device: the pressure curve this device's stylus uses, the hover preview, the
 * hold-to-snap switch, and a test pad (HNG-001..003).
 *
 * The test pad exists because a pressure curve is a feel, not a number: rule 5 says it appears only
 * once a pen has actually been seen, so a mouse-only reader is never handed a pad that cannot show
 * them anything.
 */
import React, { useCallback, useRef, useState } from 'react'
import {
  BASE_WIDTHS,
  showTestPad,
  strokeWidth,
  type PointerKind,
  type PressureCurve,
} from '@learning-hub/core/penhints/pressure'
import {
  GRID_CHOICES,
  HANDLE_SIZES,
  type GridChoice,
  type HandleSize,
} from '@learning-hub/core/zones/index'
import { Panel, SelectField, Toggle } from '@/ui'
import type { InkPenPrefs } from '@/lib/ink-pen-prefs'

export type Translate = (key: string, params?: Record<string, string | number>) => string

const CURVE_KEYS: { curve: PressureCurve; labelKey: string }[] = [
  { curve: 'light', labelKey: 'l6.ink.pen.curve.light' },
  { curve: 'normal', labelKey: 'l6.ink.pen.curve.normal' },
  { curve: 'firm', labelKey: 'l6.ink.pen.curve.firm' },
]

function kindOf(e: { pointerType: string }): PointerKind {
  if (e.pointerType === 'pen') return 'pen'
  if (e.pointerType === 'touch') return 'touch'
  return 'mouse'
}

interface TestPoint {
  x: number
  y: number
  p: number
}

/** A pad that draws with the curve in force and shows the pressure it felt. Nothing is stored. */
function PenTestPad({ curve, t }: { curve: PressureCurve; t: Translate }) {
  const [points, setPoints] = useState<TestPoint[]>([])
  const [pressure, setPressure] = useState<number | null>(null)
  const drawing = useRef(false)

  const at = (e: React.PointerEvent<SVGSVGElement>): TestPoint => {
    const box = e.currentTarget.getBoundingClientRect()
    const width = box.width || 320
    const height = box.height || 96
    return {
      x: ((e.clientX - box.left) / width) * 320,
      y: ((e.clientY - box.top) / height) * 96,
      p: e.pressure > 0 ? e.pressure : 0.5,
    }
  }

  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    drawing.current = true
    const point = at(e)
    setPoints([point])
    setPressure(point.p)
  }

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return
    const point = at(e)
    setPoints((current) => [...current, point])
    setPressure(point.p)
  }

  const up = () => {
    drawing.current = false
  }

  const last = points[points.length - 1]
  const width = last ? strokeWidth(BASE_WIDTHS.medium, last.p, 'pen', curve) : BASE_WIDTHS.medium

  return (
    <div className="space-y-1">
      <svg
        role="img"
        aria-label={t('l6.ink.pen.testPad')}
        viewBox="0 0 320 96"
        className="block w-full touch-none rounded-xl border border-black/10 bg-white/60 dark:border-white/10 dark:bg-neutral-950/40"
        style={{ aspectRatio: '320 / 96' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        <path
          d={points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')}
          fill="none"
          stroke="var(--ac-text)"
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="text-xs text-tertiary">{t('l6.ink.pen.testPadHint')}</p>
      {pressure !== null && (
        <p className="text-xs text-secondary" role="status">
          {t('l6.ink.pen.pressure', { level: pressure.toFixed(2) })}
        </p>
      )}
    </div>
  )
}

export function InkPenSettings({
  prefs,
  onChange,
  seenPointers,
  t,
}: {
  prefs: InkPenPrefs
  onChange: (patch: Partial<InkPenPrefs>) => void
  /** Every pointer kind the pad has seen, so the test pad only appears after a pen (rule 5). */
  seenPointers: readonly PointerKind[]
  t: Translate
}) {
  const withPen = showTestPad([...seenPointers])
  return (
    <Panel title={t('l6.ink.pen.title')} description={t('l6.ink.pen.subtitle')}>
      <SelectField
        label={t('l6.ink.pen.curve')}
        hint={t('l6.ink.pen.curveHint')}
        value={prefs.curve}
        onChange={(e) => onChange({ curve: e.target.value as PressureCurve })}
      >
        {CURVE_KEYS.map((entry) => (
          <option key={entry.curve} value={entry.curve}>
            {t(entry.labelKey)}
          </option>
        ))}
      </SelectField>
      <Toggle
        checked={prefs.hover}
        onChange={(next) => onChange({ hover: next })}
        label={t('l6.ink.pen.hover')}
        description={t('l6.ink.pen.hoverHint')}
      />
      <Toggle
        checked={prefs.snap}
        onChange={(next) => onChange({ snap: next })}
        label={t('l6.ink.pen.snap')}
        description={t('l6.ink.pen.snapHint')}
      />
      <SelectField
        label={t('l6.ink.pen.handle')}
        hint={t('l6.ink.pen.handleHint')}
        value={prefs.handle}
        onChange={(e) => onChange({ handle: e.target.value as HandleSize })}
      >
        {HANDLE_SIZES.map((size) => (
          <option key={size} value={size}>
            {t(`l6.ink.pen.handle.${size}`)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('l6.ink.pen.grid')}
        hint={t('l6.ink.pen.gridHint')}
        value={prefs.grid}
        onChange={(e) => onChange({ grid: e.target.value as GridChoice })}
      >
        {GRID_CHOICES.map((grid) => (
          <option key={grid} value={grid}>
            {t(`l6.ink.pen.grid.${grid}`)}
          </option>
        ))}
      </SelectField>
      <Toggle
        checked={prefs.palm}
        onChange={(next) => onChange({ palm: next })}
        label={t('l6.ink.pen.palm')}
        description={t('l6.ink.pen.palmHint')}
      />
      {withPen ? (
        <PenTestPad curve={prefs.curve} t={t} />
      ) : (
        <p className="text-xs text-tertiary">{t('l6.ink.pen.testPadWaiting')}</p>
      )}
    </Panel>
  )
}

/** Collects the pointer kinds the pad reports, once each, in the order they were seen. */
export function useSeenPointers(): [readonly PointerKind[], (kind: PointerKind) => void] {
  const [seen, setSeen] = useState<PointerKind[]>([])
  const note = useCallback((kind: PointerKind) => {
    setSeen((current) => (current.includes(kind) ? current : [...current, kind]))
  }, [])
  return [seen, note]
}
