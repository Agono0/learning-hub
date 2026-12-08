'use client'

/**
 * Metacognitive Journal & Reflection Studio.
 *
 * Implements structured reflection frameworks and metacognitive calibration:
 * - Gibbs Reflective Cycle (Gibbs 1988)
 * - Cognitive Friction Audit & Implementation Intentions (Gollwitzer 1999)
 * - Judgment of Learning (JOL) Calibration & Overconfidence Diagnostics (Dunlosky & Metcalfe 2009)
 * - One-click conversion of takeaways into active recall spaced flashcards
 */
import { useId, useMemo, useState } from 'react'
import { BookOpen, Brain, CheckCircle2, Gauge, Plus, RefreshCw, Sparkles, Zap } from 'lucide-react'
import {
  analyzeMetacognitiveCalibration,
  formatFrictionMarkdown,
  formatGibbsMarkdown,
  generateMetacognitiveActionCard,
  type FrictionAuditSteps,
  type GibbsReflectionSteps,
  type MetacognitiveFramework,
} from '@learning-hub/core/journal/metacognition'
import { Badge, Button, Callout, Panel } from '@/ui'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface MetacognitiveJournalStudioProps {
  onSaveToJournal: (text: string) => Promise<void>
  onCreateActionCard?: (card: { front: string; back: string }) => Promise<void>
  weeklyStats?: {
    totalReviews: number
    totalFocusMinutes: number
    habitsDone: number
    moodAvg: number | null
  }
}

export function MetacognitiveJournalStudio({
  onSaveToJournal,
  onCreateActionCard,
  weeklyStats,
}: MetacognitiveJournalStudioProps) {
  const { t } = useAppTranslator()
  const [activeTab, setActiveTab] = useState<MetacognitiveFramework | 'calibration'>('gibbs')
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  // A write that did not land, kept apart from saveSuccess so the two can never both be on screen.
  const [writeFailure, setWriteFailure] = useState<string | null>(null)
  const [cardCreatedMsg, setCardCreatedMsg] = useState<string | null>(null)

  // Gibbs Reflective Cycle state
  const [gibbs, setGibbs] = useState<GibbsReflectionSteps>({
    description: '',
    feelings: '',
    evaluation: '',
    analysis: '',
    conclusion: '',
    actionPlan: '',
  })

  // Friction Audit state
  const [friction, setFriction] = useState<FrictionAuditSteps>({
    frictionTrigger: '',
    cognitiveBottleneck: '',
    emotionalState: '',
    microIntervention: '',
    accountabilityAnchor: '',
  })

  // Calibration state
  const [predictedScore, setPredictedScore] = useState(85)
  const [actualScore, setActualScore] = useState(70)

  // Single-takeaway card generator state
  const [actionTakeaway, setActionTakeaway] = useState('')
  const [actionRule, setActionRule] = useState('')

  const calibrationResult = useMemo(
    () => analyzeMetacognitiveCalibration(predictedScore, actualScore),
    [predictedScore, actualScore],
  )

  const formattedMarkdown = useMemo(() => {
    if (activeTab === 'gibbs') return formatGibbsMarkdown(gibbs)
    if (activeTab === 'friction_audit') return formatFrictionMarkdown(friction)
    return `### Metacognitive Calibration Analysis\n- **Predicted vs Actual**: ${predictedScore}% vs ${actualScore}%\n- **Diagnosis**: ${calibrationResult.diagnosis}\n- **Remediation**: ${calibrationResult.remediationStrategy}`
  }, [activeTab, gibbs, friction, predictedScore, actualScore, calibrationResult])

  async function handleSave() {
    setIsSaving(true)
    setWriteFailure(null)
    try {
      await onSaveToJournal(formattedMarkdown)
      setSaveSuccess('Reflection saved to daily journal!')
      setTimeout(() => setSaveSuccess(null), 3000)
    } catch {
      // Nothing was stored. The answers stay in the form, so Save is the retry.
      setSaveSuccess(null)
      setWriteFailure(t('s4m.metacognitivejournal.01'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCreateCard() {
    if (!actionTakeaway.trim() || !actionRule.trim()) return
    const cardData = generateMetacognitiveActionCard(
      activeTab === 'calibration' ? 'gibbs' : activeTab,
      {
        keyTakeaway: actionTakeaway,
        actionableBehavior: actionRule,
      },
    )

    if (onCreateActionCard) {
      setWriteFailure(null)
      try {
        await onCreateActionCard({
          front: cardData.prompt,
          back: cardData.solution,
        })
        setCardCreatedMsg('Action flashcard created!')
        setTimeout(() => setCardCreatedMsg(null), 3000)
        setActionTakeaway('')
        setActionRule('')
      } catch {
        // The card was not created, so the takeaway and the rule stay in the form and the button retries.
        setWriteFailure('That flashcard was not created. Your takeaway and rule are still here.')
      }
    }
  }

  const predScoreId = useId()
  const actScoreId = useId()

  return (
    <MotionSurface id="studio.metacognitive-journal" className="space-y-6">
      {/* Framework Selector Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-(--glass-border) pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('gibbs')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'gibbs'
              ? 'bg-ac-fill text-white shadow-lg shadow-indigo-600/30'
              : 'bg-neutral-900/5 text-faint hover:bg-neutral-900/10 hover:text-body dark:bg-white/5 dark:hover:bg-white/10 dark:hover:text-white'
          }`}
        >
          <RefreshCw className="h-4 w-4" />
          <span>{t('s4m.metacognitivejournal.tab.gibbs')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('friction_audit')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'friction_audit'
              ? 'bg-ac-fill text-white shadow-lg shadow-indigo-600/30'
              : 'bg-neutral-900/5 text-faint hover:bg-neutral-900/10 hover:text-body dark:bg-white/5 dark:hover:bg-white/10 dark:hover:text-white'
          }`}
        >
          <Zap className="h-4 w-4" />
          <span>{t('s4m.metacognitivejournal.tab.friction')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calibration')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'calibration'
              ? 'bg-ac-fill text-white shadow-lg shadow-indigo-600/30'
              : 'bg-neutral-900/5 text-faint hover:bg-neutral-900/10 hover:text-body dark:bg-white/5 dark:hover:bg-white/10 dark:hover:text-white'
          }`}
        >
          <Gauge className="h-4 w-4" />
          <span>{t('s4m.metacognitivejournal.tab.jol')}</span>
        </button>
      </div>

      {/* Weekly Metacognitive Progress Summary */}
      {weeklyStats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="panel-inset p-3">
            <span className="text-10 uppercase font-semibold text-faint">
              {t('s4m.metacognitivejournal.stats.reviews')}
            </span>
            <div className="text-xl font-bold text-strong mt-0.5">{weeklyStats.totalReviews}</div>
          </div>
          <div className="panel-inset p-3">
            <span className="text-10 uppercase font-semibold text-faint">
              {t('s4m.metacognitivejournal.stats.focus')}
            </span>
            <div className="text-xl font-bold text-strong mt-0.5">
              {weeklyStats.totalFocusMinutes}m
            </div>
          </div>
          <div className="panel-inset p-3">
            <span className="text-10 uppercase font-semibold text-faint">
              {t('s4m.metacognitivejournal.stats.streaks')}
            </span>
            <div className="text-xl font-bold text-strong mt-0.5">
              {t('s4m.metacognitivejournal.stats.checkins', { count: weeklyStats.habitsDone })}
            </div>
          </div>
          <div className="panel-inset p-3">
            <span className="text-10 uppercase font-semibold text-faint">
              {t('s4m.metacognitivejournal.stats.mood')}
            </span>
            <div className="text-xl font-bold text-strong mt-0.5">
              {weeklyStats.moodAvg ? `${weeklyStats.moodAvg}/5` : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Main Tab Content */}
      {activeTab === 'gibbs' && (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-indigo-400" />
              <span>{t('s4m.metacognitivejournal.gibbs.title')}</span>
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-faint">{t('s4m.metacognitivejournal.gibbs.intro')}</p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  1. Description: What happened?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. In today's algorithms session, I got stuck on the Dijkstra implementation..."
                  value={gibbs.description}
                  onChange={(e) => setGibbs({ ...gibbs, description: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  2. Feelings: Thoughts & emotions?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. Felt imposter anxiety when the priority queue edge case failed..."
                  value={gibbs.feelings}
                  onChange={(e) => setGibbs({ ...gibbs, feelings: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  3. Evaluation: Good vs Bad?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. Good: understood the greedy choice property. Bad: rushed into code without pseudocode."
                  value={gibbs.evaluation}
                  onChange={(e) => setGibbs({ ...gibbs, evaluation: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  4. Analysis: Sense-making & causes?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. Fell into the Illusion of Competence because I had read the solution yesterday."
                  value={gibbs.analysis}
                  onChange={(e) => setGibbs({ ...gibbs, analysis: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  5. Conclusion: What else could you do?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. Trace on whiteboard with 3 graph nodes before opening IDE."
                  value={gibbs.conclusion}
                  onChange={(e) => setGibbs({ ...gibbs, conclusion: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  6. Action Plan: Next time commitment?
                </label>
                <textarea
                  className="input w-full h-20 text-xs"
                  placeholder="e.g. Enforce 5-minute pencil-and-paper dry run before typing any code."
                  value={gibbs.actionPlan}
                  onChange={(e) => setGibbs({ ...gibbs, actionPlan: e.target.value })}
                />
              </div>
            </div>
          </div>
        </Panel>
      )}

      {activeTab === 'friction_audit' && (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-status-warning-text" />
              <span>{t('s4m.metacognitivejournal.friction.title')}</span>
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-faint">{t('s4m.metacognitivejournal.friction.intro')}</p>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  {t('s4m.metacognitivejournal.friction.trigger')}
                </label>
                <input
                  type="text"
                  className="input w-full text-xs"
                  placeholder="e.g. Reached difficult section in physics chapter and immediately opened browser tab"
                  value={friction.frictionTrigger}
                  onChange={(e) => setFriction({ ...friction, frictionTrigger: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-secondary">
                    {t('s4m.metacognitivejournal.friction.bottleneck')}
                  </label>
                  <input
                    type="text"
                    className="input w-full text-xs"
                    placeholder="e.g. High extraneous cognitive load / unclear notation"
                    value={friction.cognitiveBottleneck}
                    onChange={(e) =>
                      setFriction({ ...friction, cognitiveBottleneck: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-secondary">
                    {t('s4m.metacognitivejournal.friction.arousal')}
                  </label>
                  <input
                    type="text"
                    className="input w-full text-xs"
                    placeholder="e.g. Subtle frustration / fear of failure"
                    value={friction.emotionalState}
                    onChange={(e) => setFriction({ ...friction, emotionalState: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  {t('s4m.metacognitivejournal.friction.micro')}
                </label>
                <input
                  type="text"
                  className="input w-full text-xs"
                  placeholder="e.g. Take 3 deep breaths and write down only the single next equation on paper"
                  value={friction.microIntervention}
                  onChange={(e) => setFriction({ ...friction, microIntervention: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary">
                  {t('s4m.metacognitivejournal.friction.anchor')}
                </label>
                <input
                  type="text"
                  className="input w-full text-xs"
                  placeholder="e.g. Log focus session in Learning HUB timer before touching keyboard"
                  value={friction.accountabilityAnchor}
                  onChange={(e) =>
                    setFriction({ ...friction, accountabilityAnchor: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        </Panel>
      )}

      {activeTab === 'calibration' && (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-status-success-text" />
              <span>{t('s4m.metacognitivejournal.jol.title')}</span>
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-faint">{t('s4m.metacognitivejournal.jol.intro')}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="panel p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <label htmlFor={predScoreId} className="text-xs font-semibold text-secondary">
                    {t('s4m.metacognitivejournal.jol.predicted')}
                  </label>
                  <span className="text-sm font-bold font-mono text-indigo-400">
                    {predictedScore}%
                  </span>
                </div>
                <input
                  id={predScoreId}
                  type="range"
                  min="0"
                  max="100"
                  value={predictedScore}
                  onChange={(e) => setPredictedScore(Number(e.target.value))}
                  className="w-full accent-indigo-400"
                />
              </div>

              <div className="panel p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <label htmlFor={actScoreId} className="text-xs font-semibold text-secondary">
                    {t('s4m.metacognitivejournal.jol.actual')}
                  </label>
                  <span className="text-sm font-bold font-mono text-status-success-text">
                    {actualScore}%
                  </span>
                </div>
                <input
                  id={actScoreId}
                  type="range"
                  min="0"
                  max="100"
                  value={actualScore}
                  onChange={(e) => setActualScore(Number(e.target.value))}
                  className="w-full accent-(--ac-strong)"
                />
              </div>
            </div>

            {/* Calibration Verdict Card */}
            <div className="rounded-xl border border-(--glass-border) bg-neutral-900/5 p-4 dark:bg-black/20 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-indigo-400" />
                  <span className="text-sm font-bold text-strong">
                    {t('s4m.metacognitivejournal.jol.verdict')}
                  </span>
                </div>

                <Badge
                  tone={
                    calibrationResult.calibrationZone === 'well_calibrated'
                      ? 'success'
                      : calibrationResult.calibrationZone === 'overconfident'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {calibrationResult.calibrationZone.toUpperCase()} (
                  {calibrationResult.biasPct > 0
                    ? `+${calibrationResult.biasPct}%`
                    : `${calibrationResult.biasPct}%`}
                  )
                </Badge>
              </div>

              <Callout
                tone={
                  calibrationResult.calibrationZone === 'well_calibrated'
                    ? 'success'
                    : calibrationResult.calibrationZone === 'overconfident'
                      ? 'danger'
                      : 'warning'
                }
              >
                <div className="space-y-1 text-xs">
                  <p className="font-semibold">{calibrationResult.diagnosis}</p>
                  <p className="opacity-90">{calibrationResult.remediationStrategy}</p>
                </div>
              </Callout>
            </div>
          </div>
        </Panel>
      )}

      {/* Convert Insight into Action Flashcard */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>{t('s4m.metacognitivejournal.card.title')}</span>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-faint">{t('s4m.metacognitivejournal.card.intro')}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-secondary">
                {t('s4m.metacognitivejournal.card.trap')}
              </label>
              <input
                type="text"
                className="input w-full text-xs"
                placeholder="e.g. Coding immediately without drawing the recursive state diagram"
                value={actionTakeaway}
                onChange={(e) => setActionTakeaway(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-secondary">
                {t('s4m.metacognitivejournal.card.rule')}
              </label>
              <input
                type="text"
                className="input w-full text-xs"
                placeholder="e.g. Enforce 5-minute pencil-and-paper dry run before typing any code"
                value={actionRule}
                onChange={(e) => setActionRule(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {cardCreatedMsg ? (
              <span className="text-xs text-status-success-text flex items-center gap-1 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" /> {cardCreatedMsg}
              </span>
            ) : (
              <div />
            )}

            <Button
              variant="primary"
              onClick={handleCreateCard}
              disabled={!actionTakeaway.trim() || !actionRule.trim()}
            >
              <Plus className="h-4 w-4 me-1.5" />
              {t('s4m.metacognitivejournal.card.create')}
            </Button>
          </div>
        </div>
      </Panel>

      {/* Formatted Preview & Save Action */}
      <div className="panel flex items-center justify-between p-4">
        <div>
          {saveSuccess && (
            <span className="text-xs text-status-success-text flex items-center gap-1 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" /> {saveSuccess}
            </span>
          )}
          {writeFailure && (
            <span
              className="text-xs text-status-warning-text flex items-center gap-1 font-semibold"
              role="alert"
            >
              {writeFailure}
            </span>
          )}
        </div>

        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          <BookOpen className="h-4 w-4 me-1.5" />
          {isSaving ? 'Saving...' : 'Save Reflection to Journal'}
        </Button>
      </div>
    </MotionSurface>
  )
}
