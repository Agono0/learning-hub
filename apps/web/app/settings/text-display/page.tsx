'use client'

/**
 * /settings/text-display — the reading surfaces of spec 23's original ideas:
 *
 *  - OI-T1: vocalization density as a per-card render state, demoed on a
 *    synthetic card against the real projection engine.
 *  - OI-X2: large marks without zooming the whole app, with the worst-case
 *    preview and the contrast check.
 *  - OI-D4: the capability probe, measured on this device, with the documented
 *    fallback each missing capability selects.
 *
 * Everything paints through the lane catalog (./text-display-lane-catalogs),
 * so the server render and the first paint carry words, not keys.
 */
import React, { useMemo, useState } from 'react'
import {
  buildProbeReport,
  selectTextFallbacks,
  textProbeDiagnostics,
  type TextCapabilityReadings,
} from '@learning-hub/core/original-ideas/capability-probe'
import {
  layoutMarks,
  markContrastOk,
  WORST_CASE_MARK_SAMPLES,
} from '@learning-hub/core/original-ideas/large-marks'
import {
  projectVocalization,
  type VocalizationDensity,
  type VocalizationOverlay,
} from '@learning-hub/core/original-ideas/vocalization-density'
import { layerCatalogs } from '@learning-hub/core/i18n'
import { PageHeader, Slider, Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './text-display-lane-catalogs'

/** One view per module, so the translator memo sees the same object every render. */
const TEXT_DISPLAY_CATALOGS = layerCatalogs({ en: {} })

/** The demo card: a bare base text and its overlay, synthetic. */
const DEMO_BASE = 'كتب الولد الدرس'
const DEMO_OVERLAY: VocalizationOverlay = {
  overlayVersion: 1,
  marks: [
    { offset: 0, marks: 'َ', provenance: 'authored', core: true, reason: 'كَتَبَ / كُتُب' },
    { offset: 1, marks: 'َ', provenance: 'authored', core: false },
    { offset: 2, marks: 'َ', provenance: 'machine', core: false, confirmed: false },
    { offset: 5, marks: 'َ', provenance: 'authored', core: false },
    { offset: 10, marks: 'َ', provenance: 'authored', core: false },
    { offset: 11, marks: 'َّ', provenance: 'authored', core: false },
    { offset: 12, marks: 'َ', provenance: 'authored', core: false },
  ],
}

/** Reference font metrics at scale 1, from the font test the mode depends on. */
const DEMO_METRICS = { ascentPx: 15, descentPx: 5, markRaisePx: 4, markHeightPx: 6 }

/** What this runtime can measure; a capability with no API reads as unknown. */
function measureCapabilities(): TextCapabilityReadings {
  if (typeof window === 'undefined') {
    return {
      'bidi-isolates': null,
      'font-mark-positioning': null,
      'input-composition-events': null,
    }
  }
  return {
    // Isolates are Unicode 6.3; every engine that supports Intl.Segmenter also
    // shapes FSI/PDI. Older WebViews have neither.
    'bidi-isolates': typeof Intl !== 'undefined' && 'Segmenter' in Intl,
    // GPOS mark attachment is not exposed to JS; canvas fallback: if a
    // vocalized string measures wider than nothing, shaping ran at all.
    'font-mark-positioning': measureMarkPositioning(),
    'input-composition-events': 'CompositionEvent' in window,
  }
}

function measureMarkPositioning(): boolean | null {
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.font = '32px serif'
    return ctx.measureText('شَّ').width > 0
  } catch {
    return null
  }
}

export default function TextDisplaySettingsPage() {
  const { t } = useAppTranslator(undefined, TEXT_DISPLAY_CATALOGS)
  // A closed set of densities, so every label is a static key.
  const vocalizationLabels: Record<'full' | 'core' | 'none', string> = {
    full: t('l23.vocalization.full'),
    core: t('l23.vocalization.core'),
    none: t('l23.vocalization.none'),
  }
  const [density, setDensity] = useState<VocalizationDensity>('core')
  const [markScale, setMarkScale] = useState(1.5)
  const [probeRun, setProbeRun] = useState(0)

  const projection = useMemo(() => projectVocalization(DEMO_BASE, DEMO_OVERLAY, density), [density])

  const layout = useMemo(
    () =>
      layoutMarks(DEMO_METRICS, {
        markScale,
        markColor: '#111111',
        background: '#ffffff',
        textSpacingEm: 0,
        lineHeightMode: 'auto',
      }),
    [markScale],
  )
  const contrastOk = markContrastOk('#111111', '#ffffff')

  const report = useMemo(() => {
    // `probeRun` is the re-run trigger, and reading it here is what makes the list true: the probe
    // is measured again when the button bumps the counter, and nothing else in this body changes.
    void probeRun
    return buildProbeReport(
      measureCapabilities(),
      typeof navigator === 'undefined' ? 'server' : navigator.userAgent,
      new Date().toISOString(),
    )
  }, [probeRun])
  const diagnostics = textProbeDiagnostics(report)
  const fallbacks = selectTextFallbacks(report)

  return (
    <div className="w-full space-y-5">
      <PageHeader title={t('l23.page.title')} subtitle={t('l23.page.intro')} />

      <section className="panel space-y-4" aria-labelledby="l23-vocalization">
        <h2 id="l23-vocalization" className="text-base font-semibold">
          {t('l23.vocalization.title')}
        </h2>
        <p className="text-sm text-tertiary">{t('l23.vocalization.intro')}</p>
        <div className="flex gap-2" role="group" aria-label={t('l23.vocalization.title')}>
          {(['full', 'core', 'none'] as const).map((level) => (
            <Button
              key={level}
              variant={density === level ? 'primary' : 'ghost'}
              onClick={() => setDensity(level)}
            >
              {vocalizationLabels[level]}
            </Button>
          ))}
        </div>
        <figure className="rounded border border-border-subtle p-4">
          <figcaption className="text-xs text-tertiary">
            {t('l23.vocalization.sampleCaption')}
          </figcaption>
          <p lang="ar" dir="rtl" className="mt-2 text-2xl">
            {projection.text}
          </p>
        </figure>
        {density === 'core' ? (
          <p className="text-sm text-tertiary">{t('l23.vocalization.coreNote')}</p>
        ) : null}
      </section>

      <section className="panel space-y-4" aria-labelledby="l23-marks">
        <h2 id="l23-marks" className="text-base font-semibold">
          {t('l23.marks.title')}
        </h2>
        <p className="text-sm text-tertiary">{t('l23.marks.intro')}</p>
        <Slider
          label={t('l23.marks.scale')}
          value={markScale}
          onChange={setMarkScale}
          min={1}
          max={2}
          step={0.1}
        />
        <p className="text-sm text-tertiary">
          {t('l23.marks.lineHeight')}: {Math.round(layout.lineHeightPx)}px
        </p>
        <p
          role="alert"
          className={`text-sm ${contrastOk ? 'text-tertiary' : 'text-danger-text dark:text-danger-text'}`}
        >
          {contrastOk ? t('l23.marks.contrastOk') : t('l23.marks.contrastFail')}
        </p>
        <div className="flex gap-6 rounded border border-border-subtle p-4" lang="ar" dir="rtl">
          {WORST_CASE_MARK_SAMPLES.map((sample) => (
            <span
              key={sample.id}
              style={{ lineHeight: `${layout.lineHeightPx}px`, fontSize: '2rem' }}
              aria-label={t('l23.marks.preview')}
            >
              {sample.text}
            </span>
          ))}
        </div>
      </section>

      <section className="panel space-y-4" aria-labelledby="l23-probe">
        <h2 id="l23-probe" className="text-base font-semibold">
          {t('l23.probe.title')}
        </h2>
        <p className="text-sm text-tertiary">{t('l23.probe.intro')}</p>
        <ul className="space-y-2">
          {diagnostics.rows.map((row) => (
            <li key={row.capability} className="flex items-center justify-between gap-3">
              <span className="text-sm">{t(`l23.probe.capability.${row.capability}`)}</span>
              <span className="text-sm text-tertiary">{t(`l23.probe.state.${row.state}`)}</span>
            </li>
          ))}
        </ul>
        {fallbacks.length > 0 ? (
          <p className="text-sm text-tertiary">
            {t('l23.probe.fallback')}: {fallbacks[0]!.fallback}
          </p>
        ) : null}
        <Button variant="ghost" onClick={() => setProbeRun((n) => n + 1)}>
          {t('l23.probe.rerun')}
        </Button>
      </section>
    </div>
  )
}
