'use client'

import { useState } from 'react'
import {
  type FeynmanDiagnosticReport,
  type GapCardCandidate,
  type SocraticProbe,
} from '@learning-hub/core/feynman'
import type { Translator } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Badge } from './Feedback'
import { StatCard } from './StatCard'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'
import { MetricText } from '@/ui/MetricText'

export interface FeynmanExplanationCardProps {
  report: FeynmanDiagnosticReport
  onSelectProbe?: (probe: SocraticProbe) => void
  onSaveGapCard?: (card: { front: string; back: string; tags: string[] }) => void | Promise<void>
  className?: string
}

/**
 * The verdict, the probe type and the gap card's reason, in the reader's words.
 *
 * Each is a code on the wire and a literal `t()` call here. A key assembled at render - the shape the
 * studio used before - is invisible to `scripts/gen-surface-catalogs.mjs`, so the surface subset never
 * carries it and the page paints the dotted key in English too.
 */
function verdictText(verdict: FeynmanDiagnosticReport['summaryVerdict'], t: Translator['t']): string {
  switch (verdict) {
    case 'mastery_clarity':
      return t('s4m.feynman.card.verdict.masteryClarity')
    case 'jargon_heavy':
      return t('s4m.feynman.card.verdict.jargonHeavy')
    case 'illusion_of_depth':
      return t('s4m.feynman.card.verdict.illusionOfDepth')
    case 'rudimentary':
      return t('s4m.feynman.card.verdict.rudimentary')
  }
}

function probeTypeText(type: SocraticProbe['type'], t: Translator['t']): string {
  switch (type) {
    case 'clarify_jargon':
      return t('s4m.feynman.card.probeType.clarifyJargon')
    case 'causal_mechanism':
      return t('s4m.feynman.card.probeType.causalMechanism')
    case 'concrete_analogy':
      return t('s4m.feynman.card.probeType.concreteAnalogy')
    case 'counter_example':
      return t('s4m.feynman.card.probeType.counterExample')
  }
}

/** Also in `FeynmanSocraticStudio`, which is the other reader of this field and a separate surface. */
function gapReasonText(reason: GapCardCandidate['reason'], t: Translator['t']): string {
  switch (reason) {
    case 'jargonBust':
      return t('s4m.feynman.reason.jargonBust')
    case 'causalDepth':
      return t('s4m.feynman.reason.causalDepth')
  }
}

export function FeynmanExplanationCard({
  report,
  onSelectProbe,
  onSaveGapCard,
  className,
}: FeynmanExplanationCardProps) {
  const [savedCardIndex, setSavedCardIndex] = useState<number | null>(null)
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const gradeTone =
    report.fleschKincaidGradeLevel <= 7.5
      ? 'success'
      : report.fleschKincaidGradeLevel <= 10
        ? 'warning'
        : 'danger'

  const scoreTone =
    report.explanatoryDepthScore >= 70
      ? 'success'
      : report.explanatoryDepthScore >= 45
        ? 'warning'
        : 'danger'

  const ioedTone = report.ioedGap >= 30 ? 'danger' : report.ioedGap >= 15 ? 'warning' : 'success'

  return (
    <MotionSurface
      id="hud.feynman-explanation"
      className={cx(
        'panel relative overflow-hidden p-5 transition-[background-color,border-color,box-shadow,opacity]',
        className,
      )}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4 dark:border-(--hub-border)">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-ac-text dark:text-indigo-400">
              <Lightbulb className="h-4 w-4" />
            </span>
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
              {t('s4m.feynman.card.heading', { concept: report.concept })}
            </h3>
          </div>
          <p className="text-xs text-tertiary dark:text-faint">
            {t('s4m.feynman.card.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={scoreTone} dot pulse={report.explanatoryDepthScore >= 70}>
            <MetricText
              label={t('s4m.feynman.card.metric.depthScore')}
              value={report.explanatoryDepthScore}
              unit="%"
            />
          </Badge>
          <Badge
            tone={
              report.summaryVerdict === 'mastery_clarity'
                ? 'success'
                : report.summaryVerdict === 'illusion_of_depth'
                  ? 'danger'
                  : 'warning'
            }
          >
            {verdictText(report.summaryVerdict, t)}
          </Badge>
        </div>
      </div>

      {/* Metric tiles row */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t('s4m.feynman.card.metric.readabilityGrade')}
          value={t('s4m.feynman.grade.value', { grade: report.fleschKincaidGradeLevel })}
          hint={t('s4m.feynman.card.hint.fleschEase', { ease: report.fleschReadingEase })}
          accent={report.fleschKincaidGradeLevel <= 7.5 ? 'emerald' : 'amber'}
          icon={<BookOpen className="h-4 w-4" />}
          badge={
            <Badge tone={gradeTone}>
              {report.isTwelveYearOldAccessible
                ? t('s4m.feynman.card.badge.twelveYoReady')
                : t('s4m.feynman.card.badge.needsSimplicity')}
            </Badge>
          }
        />

        <StatCard
          label={t('s4m.feynman.card.metric.jargonDensity')}
          value={`${report.jargonDensity}%`}
          hint={
            report.jargonTerms.length > 0
              ? t('s4m.feynman.card.hint.complexWords', { count: report.jargonTerms.length })
              : t('s4m.feynman.card.hint.zeroBarriers')
          }
          accent={report.jargonTerms.length === 0 ? 'emerald' : 'rose'}
          icon={<AlertTriangle className="h-4 w-4" />}
          badge={
            <Badge tone={report.jargonTerms.length === 0 ? 'success' : 'danger'}>
              {report.jargonTerms.length === 0
                ? t('s4m.feynman.card.badge.plainWords')
                : t('s4m.feynman.card.badge.jargonAlert')}
            </Badge>
          }
        />

        <StatCard
          label={t('s4m.feynman.card.metric.causalConnectors')}
          value={report.causalMarkerCount}
          hint={t('s4m.feynman.card.hint.markersPerSentence', { count: report.causalDensity })}
          accent={report.causalMarkerCount >= 2 ? 'emerald' : 'amber'}
          icon={<Zap className="h-4 w-4" />}
          badge={
            <Badge tone={report.causalMarkerCount >= 2 ? 'success' : 'warning'}>
              {report.causalMarkerCount >= 2
                ? t('s4m.feynman.card.badge.mechanistic')
                : t('s4m.feynman.card.badge.descriptive')}
            </Badge>
          }
        />

        <StatCard
          label={t('s4m.feynman.card.metric.illusionGap')}
          value={t('s4m.feynman.card.value.points', { points: report.ioedGap })}
          hint={t('s4m.feynman.card.hint.initialConfidence', {
            confidence: report.initialConfidence,
          })}
          accent={report.ioedGap < 20 ? 'emerald' : 'rose'}
          icon={<HelpCircle className="h-4 w-4" />}
          badge={
            <Badge tone={ioedTone}>
              {report.ioedGap >= 30
                ? t('s4m.feynman.card.badge.illusionAlert')
                : t('s4m.feynman.card.badge.calibrated')}
            </Badge>
          }
        />
      </div>

      {/* Jargon Words Section */}
      {report.jargonTerms.length > 0 && (
        <div className="mt-4 rounded-xl border border-rose-200/50 bg-rose-50/40 p-3.5 dark:border-rose-900/30 dark:bg-rose-950/20">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-danger-text">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{t('s4m.feynman.card.jargon.heading')}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {report.jargonTerms.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-md border border-rose-300/50 bg-white/80 px-2 py-0.5 text-xs font-medium text-danger-text shadow-2xs dark:border-rose-800/60 dark:bg-rose-900/30 dark:text-rose-200"
              >
                {term}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Socratic Probes Section */}
      {report.socraticProbes.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tertiary dark:text-faint">
            <MessageSquare className="h-3.5 w-3.5 text-ac-text" />
            <span>{t('s4m.feynman.card.probes.heading')}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {report.socraticProbes.map((probe) => (
              <div
                key={probe.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectProbe?.(probe)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  onSelectProbe?.(probe)
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-xl border border-neutral-200/80 bg-neutral-50/60 p-3 text-xs transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-(--hub-border) dark:bg-(--hub-panel-2)/60 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/20"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-neutral-800 dark:text-neutral-200">
                    {probe.prompt}
                  </p>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ac-text dark:text-tertiary dark:group-hover:text-indigo-400 rtl:-scale-x-100" />
                </div>
                <div className="mt-2 flex items-center justify-between text-11 text-faint dark:text-tertiary">
                  <span>{probeTypeText(probe.type, t)}</span>
                  <span className="font-medium text-ac-text opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 dark:text-indigo-400">
                    {t('s4m.feynman.card.probes.cta')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggested Gap Flashcards Section */}
      {report.suggestedGapCards.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3 dark:border-(--hub-border)">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tertiary dark:text-faint">
              <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
              <span>
                {t('s4m.feynman.card.gaps.heading', { count: report.suggestedGapCards.length })}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            {report.suggestedGapCards.map((card, i) => (
              <div
                key={i}
                className="panel-inset flex items-center justify-between gap-3 p-2.5 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium text-neutral-800 dark:text-neutral-200">
                    <MathText text={card.front} />
                  </p>
                  <p className="truncate text-tertiary dark:text-faint">
                    {gapReasonText(card.reason, t)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    // "Added!" is a claim about the person's deck, so it is only said once the save has
                    // actually landed. A rejected save leaves the row as it was and the page says why.
                    void Promise.resolve(
                      onSaveGapCard?.({ front: card.front, back: card.back, tags: card.tags }),
                    ).then(
                      () => setSavedCardIndex(i),
                      () => setSavedCardIndex((current) => (current === i ? null : current)),
                    )
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-ac-text transition-colors hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/60 h-6 [@media(pointer:coarse)]:min-h-11"
                >
                  {savedCardIndex === i ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                      <span>{t('s4m.feynman.card.added')}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t('s4m.feynman.card.add')}</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </MotionSurface>
  )
}
