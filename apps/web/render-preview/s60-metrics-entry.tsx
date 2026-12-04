/**
 * Section 4 slice S4-S60 harness: photographs the surfaces that carry a label next to a number.
 * Pick one with `?view=radar|compare|meter`. The runner seeds `language.locale` and lang/dir before
 * this bundle runs, so the translator reads the Arabic catalog when the shot says Arabic.
 *
 * `compare` draws the old one-string SVG label (`t('s4n.dyn.adlL')`) beside the new one
 * (`svgMetricLabel`) at the same size, so the before and after sit in one frame.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'

import { DynamicAssessmentStudio } from '@/components/DynamicAssessmentStudio'
import { CognitiveLoadMeter } from '@/ui/CognitiveLoadMeter'
import { MetricText } from '@/ui/MetricText'
import { useAppTranslator } from '@/lib/use-app-translator'
import { svgMetricLabel, isolateFigure } from '@/lib/studio-a11y'

registerCatalog('ar', arabicCatalog)

const FSI = '\u2068'
const PDI = '\u2069'
/** The pre-fix shape: only the number isolated, the colon and the unit left outside it. */
const old = (label: string, sep: string, n: number, unit: string, pre = '') =>
  `${label}${sep} ${pre}${FSI}${n}${PDI}${unit}`

function Compare() {
  const { t } = useAppTranslator()
  const pct = t('s60.unit.percent')
  const rows: [string, string][] = [
    ['before ADL', old(t('s60.radar.adl'), ':', 62, pct)],
    ['after ADL', svgMetricLabel(t('s60.radar.adl'), 62, pct)],
    ['before PDL', old(t('s60.radar.pdl'), ':', 88, pct)],
    ['after PDL', svgMetricLabel(t('s60.radar.pdl'), 88, pct)],
    ['before overload', old(t('s60.radar.overload'), ':', 91, pct, '~')],
    ['after overload', svgMetricLabel(t('s60.radar.overload'), '~91', pct)],
    ['before bandwidth', `${t('s60.radar.zpdActive')} (+${FSI}26${PDI}${pct})`],
    ['after bandwidth', `${t('s60.radar.zpdActive')} ${isolateFigure(`(+26${pct})`)}`],
  ]
  return (
    <svg viewBox="0 0 520 330" width="100%" role="img" aria-label="label comparison">
      {rows.map(([name, text], i) => (
        <g key={name}>
          <text x="8" y={28 + i * 38} fontSize="11" fill="gray">
            {name}
          </text>
          <text
            x="260"
            y={28 + i * 38}
            textAnchor="middle"
            fontSize="14"
            fontWeight="bold"
            fill="currentColor"
          >
            {text}
          </text>
        </g>
      ))}
    </svg>
  )
}

const VIEWS: Record<string, () => React.ReactNode> = {
  radar: () => <DynamicAssessmentStudio />,
  compare: () => (
    <div className="space-y-6">
      <Compare />
      <div className="flex gap-6 text-sm text-secondary">
        <MetricText label="Inter" value={40} unit="%" />
        <MetricText label="Const" value={35} unit="%" />
        <MetricText label="Depth Score" value={72} unit="%" />
        <MetricText label="Tour Progress" value={18} unit="%" />
      </div>
    </div>
  ),
  meter: () => (
    <CognitiveLoadMeter
      totalLoad={72}
      zone="optimal_flow"
      intrinsicLoad={30}
      germaneLoad={25}
      extraneousLoad={17}
    />
  ),
}

const view = new URLSearchParams(window.location.search).get('view') ?? 'compare'

createRoot(document.getElementById('root') as HTMLElement).render(
  <main className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-(--hub-bg) dark:text-neutral-100">
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {(VIEWS[view] ?? VIEWS.compare)()}
    </div>
  </main>,
)
