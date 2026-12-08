/**
 * @file KnowledgeSpaceStudio.tsx
 * @description Knowledge Space Theory (KST) & Adaptive Prerequisite Graph Studio Component
 *
 * Grounded in:
 * - Jean-Paul Doignon & Jean-Claude Falmagne (1985, 1999) Knowledge Spaces & Surmise Relations
 * - Jean-Claude Falmagne & Jean-Paul Doignon (1988, 2011) Learning Spaces & Markovian Adaptive Testing
 * - Free Spaced Repetition Scheduler (FSRS-6) stability and difficulty calibration
 * - Strict adherence to AGENTS.md: zero raw fetch (apiGet/apiSend from @/lib/transport), kit-first, >=44px touch targets.
 */

'use client'

import React, { useEffect, useState, useTransition } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { baseStateCount, closureRows } from '@/components/knowledge-space-closure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { formatPercent } from '@learning-hub/core/i18n/index'
import type {
  AdaptiveAssessmentSession,
  KnowledgeStructure,
  LearnerDiagnosis,
  KSTCalibratedCard,
} from '@learning-hub/core/knowledge-space'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Panel, ProgressBar } from '@/ui'
import { KnowledgeSpaceHUD } from '@/ui/KnowledgeSpaceHUD'
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Download,
  GitBranch,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'

type StudioTab =
  'adaptive_assessment' | 'prerequisite_graph' | 'state_lattice' | 'fsrs_deck' | 'curriculum_audit'

export function KnowledgeSpaceStudio() {
  const { t, locale } = useAppTranslator()
  // A percentage is the formatter's job, not the template's (#6951): the sign follows the reader's
  // numerals setting, and formatPercent keeps the digits and the sign in one isolated run itself, so
  // a template that typed the sign was deciding it for the reader instead.
  const numerals = useStoredSetting<string>('language.numerals')
  const percent = (fraction: number) =>
    formatPercent(fraction, locale, { fractionDigits: 0 }, numerals)
  const [activeTab, setActiveTab] = useState<StudioTab>('adaptive_assessment')
  const [spaces, setSpaces] = useState<KnowledgeStructure[]>([])
  const [selectedDomainId, setSelectedDomainId] = useState<string>('elementary-algebra')
  const [session, setSession] = useState<AdaptiveAssessmentSession | null>(null)
  const [diagnosis, setDiagnosis] = useState<LearnerDiagnosis | null>(null)
  const [deck, setDeck] = useState<KSTCalibratedCard[]>([])
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null)
  const [isLoading, startTransition] = useTransition()
  // The spaces read used to log to the console and leave an empty list, which is what a studio
  // with nothing in it looks like (#5662 census). The failure is kept and drawn.
  const [spacesError, setSpacesError] = useState<unknown>(null)
  const [spacesAttempt, setSpacesAttempt] = useState(0)

  // 1. Fetch canonical spaces on mount
  useEffect(() => {
    // `spacesAttempt` is the retry counter, and reading it here is what makes the list true: the read
    // below is the same one every time, and the counter is the only thing that says to run it again.
    void spacesAttempt
    async function loadSpaces() {
      try {
        const res = await apiGet<{ success: boolean; spaces: KnowledgeStructure[] }>(
          '/api/knowledge-space',
        )
        setSpacesError(null)
        if (res.success && res.spaces.length > 0) {
          setSpaces(res.spaces)
          startSessionForDomain(res.spaces[0]!.domainId)
        }
      } catch (err) {
        setSpacesError(err)
      }
    }
    loadSpaces()
  }, [spacesAttempt])

  // 2. Start a new Markovian session
  const startSessionForDomain = async (domainId: string) => {
    setSelectedDomainId(domainId)
    setSelectedOption(null)
    setFeedback(null)

    try {
      const res = await apiSend<{
        success: boolean
        session: AdaptiveAssessmentSession
      }>('/api/knowledge-space', 'POST', {
        action: 'start_session',
        domainId,
      })

      if (res.success) {
        setSession(res.session)
        // Also fetch initial diagnosis and deck
        const diagRes = await apiSend<{ success: boolean; diagnosis: LearnerDiagnosis }>(
          '/api/knowledge-space',
          'POST',
          {
            action: 'diagnose',
            domainId,
            session: res.session,
          },
        )
        if (diagRes.success) setDiagnosis(diagRes.diagnosis)

        const deckRes = await apiSend<{ success: boolean; deck: KSTCalibratedCard[] }>(
          '/api/knowledge-space',
          'POST',
          {
            action: 'generate_deck',
            domainId,
            session: res.session,
          },
        )
        if (deckRes.success) setDeck(deckRes.deck)
      }
    } catch (err) {
      console.error('Failed to start KST session:', err)
    }
  }

  const activeStructure = spaces.find((s) => s.domainId === selectedDomainId) || spaces[0]
  // What learning one more item actually gives the learner: the closure of their state plus it.
  const nextStepRows = closureRows(activeStructure, session?.mostLikelyStateId)
  const currentItem = activeStructure?.domainItems?.find(
    (i) => i.id === session?.nextSuggestedItemId,
  )

  // 3. Submit learner response to current item
  const handleResponseSubmit = async (isCorrect: boolean) => {
    if (!session || !currentItem) return

    setFeedback({
      isCorrect,
      text: isCorrect
        ? t('s4m.knownspace.48', { slip: currentItem.slipProbability })
        : t('s4m.knownspace.49', { guess: currentItem.guessProbability }),
    })

    startTransition(async () => {
      try {
        const res = await apiSend<{
          success: boolean
          session: AdaptiveAssessmentSession
          diagnosis: LearnerDiagnosis
        }>('/api/knowledge-space', 'POST', {
          action: 'submit_response',
          domainId: selectedDomainId,
          session,
          response: {
            itemId: currentItem.id,
            isCorrect,
            responseTimeMs: 3000,
          },
        })

        if (res.success) {
          setSession(res.session)
          setDiagnosis(res.diagnosis)
          setSelectedOption(null)

          // Refresh deck
          const deckRes = await apiSend<{ success: boolean; deck: KSTCalibratedCard[] }>(
            '/api/knowledge-space',
            'POST',
            {
              action: 'generate_deck',
              domainId: selectedDomainId,
              session: res.session,
            },
          )
          if (deckRes.success) setDeck(deckRes.deck)
        }
      } catch (err) {
        console.error('Failed to submit assessment response:', err)
      }
    })
  }

  // The deck on screen is the export: the cards were generated once and held in state, so the
  // button writes them out as JSON rather than asking the server for them again.
  const exportDeck = () => {
    if (deck.length === 0) return
    const body = JSON.stringify({ domainId: selectedDomainId, cards: deck }, null, 2)
    const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `knowledge-space-deck-${selectedDomainId || 'deck'}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <MotionSurface id="studio.knowledge-space" className="space-y-6">
      {spacesError ? (
        <LocalizedLoadFailure
          error={spacesError}
          what={t('failure.what.knowledgeSpaces')}
          onRetry={() => {
            setSpacesError(null)
            setSpacesAttempt((n) => n + 1)
          }}
        />
      ) : null}
      {/* HUD Telemetry Banner */}
      <KnowledgeSpaceHUD
        session={session}
        diagnosis={diagnosis}
        domainTitle={activeStructure?.title}
        totalDomainItems={activeStructure?.domainItems?.length ?? 6}
      />

      {/* Domain Selection Bar */}
      <div className="panel-inset flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {t('s4m.knownspace.01')}
          </span>
          <div className="flex flex-wrap gap-2">
            {spaces.map((sp) => (
              <button
                key={sp.domainId}
                onClick={() => startSessionForDomain(sp.domainId)}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedDomainId === sp.domainId
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50'
                }`}
              >
                {sp.title}
              </button>
            ))}
          </div>
        </div>

        <Button
          variant="secondary"
          onClick={() => startSessionForDomain(selectedDomainId)}
          className="min-h-[44px] flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('s4m.knownspace.02')}
        </Button>
      </div>

      {/* Main Studio Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/60 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('adaptive_assessment')}
          className={`min-h-[44px] flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'adaptive_assessment'
              ? 'bg-(--glass-bg) text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
          }`}
        >
          <span className="flex items-center justify-center gap-1.5">
            <Activity className="w-4 h-4 text-teal-600" aria-hidden="true" />
            {t('s4m.knownspace.03')}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('prerequisite_graph')}
          className={`min-h-[44px] flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'prerequisite_graph'
              ? 'bg-(--glass-bg) text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
          }`}
        >
          <span className="flex items-center justify-center gap-1.5">
            <GitBranch className="w-4 h-4 text-ac-text" aria-hidden="true" />
            {t('s4m.knownspace.04')}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('state_lattice')}
          className={`min-h-[44px] flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'state_lattice'
              ? 'bg-(--glass-bg) text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
          }`}
        >
          <span className="flex items-center justify-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-600" aria-hidden="true" />
            {t('s4m.knownspace.05')}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('fsrs_deck')}
          className={`min-h-[44px] flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'fsrs_deck'
              ? 'bg-(--glass-bg) text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
          }`}
        >
          <span className="flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            {t('s4m.knownspace.06', { total: deck.length ?? 0 })}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('curriculum_audit')}
          className={`min-h-[44px] flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
            activeTab === 'curriculum_audit'
              ? 'bg-(--glass-bg) text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900'
          }`}
        >
          <span className="flex items-center justify-center gap-1.5">
            <BookOpen className="w-4 h-4 text-rose-600" aria-hidden="true" />
            {t('s4m.knownspace.07')}
          </span>
        </button>
      </div>

      {/* Tab 1: Adaptive Assessment Runner */}
      {activeTab === 'adaptive_assessment' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Assessment Card */}
          <div className="lg:col-span-2 space-y-4">
            <Panel className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-neutral-200/80 dark:border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-mono text-xs font-semibold">
                    {t('s4m.knownspace.08')} {session?.step ? session.step + 1 : 1}
                  </span>
                  <h4 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                    {currentItem?.title ?? t('s4m.knownspace.09')}
                  </h4>
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('s4m.knownspace.10')}
                </div>
              </div>

              {session?.isTerminated ? (
                <div className="p-6 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-3">
                  <div className="flex items-center gap-2 text-teal-800 dark:text-teal-200 font-semibold text-lg">
                    <CheckCircle2 className="w-5 h-5 text-teal-600" />
                    {t('s4m.knownspace.11')}
                  </div>
                  <p className="text-sm text-teal-900 dark:text-teal-300">
                    {t('s4m.knownspace.12')}{' '}
                    <strong>
                      {diagnosis?.diagnosedState.stateId === '∅'
                        ? t('s4m.knownspace.22')
                        : diagnosis?.diagnosedState.stateId}
                    </strong>{' '}
                    {t('s4m.knownspace.13', { percent: percent(session?.confidence ?? 0.85) })}.
                  </p>
                  <div className="pt-2">
                    <Button onClick={() => setActiveTab('fsrs_deck')}>
                      {t('s4m.knownspace.14')}
                    </Button>
                  </div>
                </div>
              ) : currentItem ? (
                <div className="space-y-4">
                  <div className="panel-inset p-4 text-neutral-800 dark:text-neutral-200 text-sm leading-relaxed whitespace-pre-line">
                    {currentItem.prompt}
                  </div>

                  {currentItem.options && currentItem.options.length > 0 ? (
                    <div className="space-y-2">
                      <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                        {t('s4m.knownspace.15')}
                      </span>
                      {currentItem.options.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedOption(idx)}
                          className={`min-h-[44px] w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                            selectedOption === idx
                              ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 font-medium text-teal-900 dark:text-teal-100'
                              : 'border-neutral-200 dark:border-neutral-700 bg-(--glass-bg) dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700/60'
                          }`}
                        >
                          <span className="inline-block w-6 font-mono text-neutral-400">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          {opt}
                        </button>
                      ))}

                      <div className="pt-2">
                        <Button
                          disabled={selectedOption === null || isLoading}
                          onClick={() => {
                            const isCorrect =
                              selectedOption === (currentItem.correctOptionIndex ?? 0)
                            handleResponseSubmit(isCorrect)
                          }}
                          className="min-h-[44px] w-full"
                        >
                          {t('s4m.knownspace.16')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 flex flex-wrap gap-3">
                      <Button
                        variant="primary"
                        disabled={isLoading}
                        onClick={() => handleResponseSubmit(true)}
                        className="min-h-[44px] flex-1 flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {t('s4m.knownspace.17')}
                      </Button>
                      {/* Admitting a miss is not a threat and must not look like one: this is a
                          person telling a spaced-repetition system the truth, and the answer feeds
                          the next interval. Red here teaches people the app is angry with them. */}
                      <Button
                        variant="secondary"
                        disabled={isLoading}
                        onClick={() => handleResponseSubmit(false)}
                        className="min-h-[44px] flex-1 flex items-center justify-center gap-2"
                      >
                        <XCircle className="w-4 h-4" />
                        {t('s4m.knownspace.18')}
                      </Button>
                    </div>
                  )}

                  {feedback && (
                    <div
                      className={`p-3 rounded-lg text-xs leading-relaxed ${
                        feedback.isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                </div>
              ) : null}
            </Panel>
          </div>

          {/* Probability Distribution & History Sidebar */}
          <div className="space-y-4">
            <Panel className="p-4 space-y-3">
              <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-teal-600" />
                {t('s4m.knownspace.19')}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('s4m.knownspace.20')}
              </p>

              <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                {activeStructure?.states?.map((st) => {
                  const prob = session?.stateProbabilities?.[st.stateId] ?? 0
                  const pct = Math.round(prob * 100)
                  const isMostLikely = session?.mostLikelyStateId === st.stateId

                  return (
                    <div
                      key={st.stateId}
                      className={`p-2 rounded-lg border text-xs transition-colors ${
                        isMostLikely
                          ? 'border-teal-400 bg-teal-50/50 dark:bg-teal-950/30 font-medium'
                          : 'border-neutral-200/60 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono truncate max-w-[150px]">
                          {st.stateId === '∅' ? t('s4m.knownspace.21') : st.stateId}
                        </span>
                        <span className="font-semibold text-teal-700 dark:text-teal-300">
                          {pct}%
                        </span>
                      </div>
                      <ProgressBar value={prob} />
                    </div>
                  )
                })}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* Tab 2: Prerequisite Graph */}
      {activeTab === 'prerequisite_graph' && (
        <Panel className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h4 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {t('s4m.knownspace.24')}
              </h4>
              <p className="text-xs text-neutral-500">{t('s4m.knownspace.25')}</p>
            </div>
            <Badge tone="accent">{t('s4m.knownspace.26')}</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeStructure?.domainItems?.map((item) => (
              <div key={item.id} className="panel-inset p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {item.title}
                  </h5>
                  <Badge tone={item.difficulty > 0.6 ? 'warning' : 'neutral'}>
                    {t('s4m.knownspace.27', { value: item.difficulty })}
                  </Badge>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300">{item.description}</p>

                <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700 text-xs space-y-1">
                  <div>
                    <span className="font-medium text-neutral-500">{t('s4m.knownspace.28')} </span>
                    <span className="text-teal-700 dark:text-teal-400">
                      {item.skillsRequired.length > 0
                        ? item.skillsRequired.join(', ')
                        : t('s4m.knownspace.23')}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-neutral-500">{t('s4m.knownspace.29')} </span>
                    <span>
                      β = {item.slipProbability} | η = {item.guessProbability}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Tab 3: State Lattice */}
      {activeTab === 'state_lattice' && (
        <Panel className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h4 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {t('s4m.knownspace.30')}
              </h4>
              <p className="text-xs text-neutral-500">
                {t('s4m.knownspace.31', { total: activeStructure?.states?.length ?? 0 })}
              </p>
              <p className="text-xs text-neutral-500">
                {t('s4m.knownspace.52', { count: baseStateCount(activeStructure) })}
              </p>
            </div>
            <Badge tone="success">{t('s4m.knownspace.32')}</Badge>
          </div>

          <div className="scroll-x">
            <table className="w-full text-start text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-700 text-neutral-500 uppercase font-semibold">
                  <th className="py-2.5 px-3">{t('s4m.knownspace.33')}</th>
                  <th className="py-2.5 px-3">{t('s4m.knownspace.34')}</th>
                  <th className="py-2.5 px-3">{t('s4m.knownspace.35')}</th>
                  <th className="py-2.5 px-3">{t('s4m.knownspace.36')}</th>
                  <th className="py-2.5 px-3">{t('s4m.knownspace.37')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/60 dark:divide-neutral-800">
                {activeStructure?.states?.map((st) => {
                  const isCurrent = session?.mostLikelyStateId === st.stateId
                  return (
                    <tr
                      key={st.stateId}
                      className={isCurrent ? 'bg-teal-50/50 dark:bg-teal-950/30 font-semibold' : ''}
                    >
                      <td className="py-2.5 px-3 font-mono">
                        {st.stateId === '∅' ? t('s4m.knownspace.22') : st.stateId}
                      </td>
                      <td className="py-2.5 px-3">{st.level}</td>
                      <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-400">
                        {st.itemIds.slice(0, 2).join(', ') || '∅'}
                      </td>
                      <td className="py-2.5 px-3 text-teal-700 dark:text-teal-400 font-medium">
                        {(activeStructure?.domainItems ?? [])
                          .filter((i) => !st.itemIds.includes(i.id))
                          .slice(0, 2)
                          .map((i) => i.id)
                          .join(', ') || 'None'}
                      </td>
                      <td className="py-2.5 px-3">
                        {isCurrent ? (
                          <Badge tone="accent">{t('s4m.knownspace.38')}</Badge>
                        ) : (
                          <span className="text-neutral-400">{t('s4m.knownspace.39')}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {nextStepRows.length > 0 && (
            <div className="panel-inset p-4 space-y-2">
              <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                {t('s4m.knownspace.50')}
              </p>
              <ul className="space-y-1.5">
                {nextStepRows.map((row) => (
                  <li key={row.itemId} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-teal-700 dark:text-teal-400">{row.itemId}</span>
                    <span className="text-neutral-500">
                      {t('s4m.knownspace.51', { state: row.stateId })}
                    </span>
                    <span className="text-neutral-400">
                      {t('s4m.knownspace.34')} {row.level}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      )}

      {/* Tab 4: FSRS-6 Deck */}
      {activeTab === 'fsrs_deck' && (
        <Panel className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
            <div>
              <h4 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                {t('s4m.knownspace.40', { total: deck.length ?? 0 })}
              </h4>
              <p className="text-xs text-neutral-500">{t('s4m.knownspace.41')}</p>
            </div>
            <Button
              onClick={exportDeck}
              disabled={deck.length === 0}
              className="min-h-[44px] flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              {t('s4m.knownspace.42')}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deck.map((card) => (
              <div key={card.id} className="panel-inset p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge
                    tone={
                      card.cardType === 'inner_fringe_retention'
                        ? 'success'
                        : card.cardType === 'outer_fringe_acquisition'
                          ? 'accent'
                          : card.cardType === 'surmise_invariant'
                            ? 'neutral'
                            : 'warning'
                    }
                  >
                    {card.cardType.replace(/_/g, ' ').toUpperCase()}
                  </Badge>
                  <div className="text-xs font-mono text-neutral-500">
                    S₀: {card.stability}d • D₀: {card.difficulty}
                  </div>
                </div>

                <div className="text-xs font-medium text-neutral-800 dark:text-neutral-200 whitespace-pre-line">
                  <MathText text={card.front} />
                </div>

                <div className="p-2.5 rounded bg-neutral-50 dark:bg-neutral-900/40 text-xs text-neutral-600 dark:text-neutral-300 whitespace-pre-line border-t border-neutral-100 dark:border-neutral-700">
                  <MathText text={card.back} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Tab 5: Curriculum Audit */}
      {activeTab === 'curriculum_audit' && (
        <Panel className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h4 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {t('s4m.knownspace.43')}
              </h4>
              <p className="text-xs text-neutral-500">{t('s4m.knownspace.44')}</p>
            </div>
            <Badge tone="accent">{t('s4m.knownspace.45')}</Badge>
          </div>

          <div className="p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800 space-y-2 text-xs">
            <div className="font-semibold text-teal-900 dark:text-teal-200 text-sm">
              {t('s4m.knownspace.46', { percent: percent(1) })}
            </div>
            <p className="text-teal-800 dark:text-teal-300">{t('s4m.knownspace.47')}</p>
          </div>
        </Panel>
      )}
    </MotionSurface>
  )
}
