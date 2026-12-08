'use client'

// The lanes this studio paints, one subset module per lane rather than the shared registry:
// `@/components/shared-lane-catalogs` registers ninety lanes at module scope. `studios.cscri.*` lives
// in `l10c-studios` and the `s4m.collaborative.*` keys in `s4-ar-studios`, so the file carries both -
// the shape CognitiveLoadStudio and DualCodingStudio already use.
import '@/ui/lane-catalogs/subsets/src-components--l10c-studios'
import '@/ui/lane-catalogs/subsets/src-components--s4-ar-studios'
import { useAppTranslator } from '@/lib/use-app-translator'
import React, { useState } from 'react'
import { CANONICAL_COLLABORATIVE_SCENARIOS } from '@learning-hub/core/collaborative/content'
import {
  evaluateCollaborativeDiscourse,
  generateCollaborativePeerTurn,
  generateCollaborativeFSRSDeck,
  type CollaborativeScenario,
  type CollaborativeTurn,
  type CollaborativeEvaluation,
  type CalibratedCollaborativeDeck,
  type TransactiveAct,
  type KingQuestionStem,
} from '@learning-hub/core/collaborative/collaborative-engine'
import { apiSend } from '@/lib/transport'
import { Panel } from '../ui/Panel'
import { Button } from '../ui/Button'
import { CollaborativeScriptsHUD } from '../ui/CollaborativeScriptsHUD'
import { TextArea } from '../ui/Field'
import {
  Users,
  MessageSquare,
  Sparkles,
  GitMerge,
  Send,
  HelpCircle,
  FileCheck,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'

export function CollaborativeScriptsStudio() {
  const { t } = useAppTranslator()
  const diffLabel: Record<string, string> = {
    introductory: t('s4m.chrome.difficulty.introductory'),
    intermediate: t('s4m.chrome.difficulty.intermediate'),
    advanced: t('s4m.chrome.difficulty.advanced'),
  }
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    CANONICAL_COLLABORATIVE_SCENARIOS[0]!.id,
  )

  const activeScenario: CollaborativeScenario =
    CANONICAL_COLLABORATIVE_SCENARIOS.find((s) => s.id === selectedScenarioId) ??
    CANONICAL_COLLABORATIVE_SCENARIOS[0]!

  const [activeTab, setActiveTab] = useState<'framing' | 'dialogue' | 'synthesis' | 'transfer'>(
    'framing',
  )

  // Phase 1: Learner Initial Position
  const [initialPosition, setInitialPosition] = useState<string>(
    'Late-LTP provides the primary protein synthesis substrate for synaptic efficacy, but requires spatial regulation to prevent saturation.',
  )

  // Phase 2: Dialogue Turns
  const [dialogueTurns, setDialogueTurns] = useState<CollaborativeTurn[]>([
    {
      id: 'turn-peer-0',
      speaker: 'peer_partner',
      role: activeScenario.simulatedPeer.role,
      text: activeScenario.simulatedPeer.initialArgument,
      speechAct: 'transactive_critique',
      epistemicKeywords: ['late-ltp', 'protein_synthesis', 'retention'],
    },
  ])
  const [currentLearnerMessage, setCurrentLearnerMessage] = useState<string>('')
  const [selectedSpeechAct, setSelectedSpeechAct] = useState<TransactiveAct>('transactive_critique')
  const [selectedKingStem, setSelectedKingStem] = useState<string>('')

  // Phase 3: Joint Synthesis
  const [jointSynthesis, setJointSynthesis] = useState<string>(
    'We conclude that memory persistence depends on Frey-Morris Synaptic Tagging & Capture Coordination combined with a BCM sliding threshold: local tags capture global PRPs while homeostatic LTD depotentiates untagged inputs to maintain contrast.',
  )

  // Phase 4: Individual Transfer
  const [transferAnswer, setTransferAnswer] = useState<string>(
    'When applying this to artificial neural networks, local gradient updates serve as synaptic tags while global weight decay acts as homeostatic LTD, preventing catastrophic gradient explosion.',
  )
  const [transferSubmitted, setTransferSubmitted] = useState<boolean>(false)

  // Evaluation & Deck State
  const [evaluation, setEvaluation] = useState<CollaborativeEvaluation | null>(null)
  const [fsrsDeck, setFsrsDeck] = useState<CalibratedCollaborativeDeck | null>(null)
  const [evaluating, setEvaluating] = useState<boolean>(false)

  // Change Scenario
  const handleSelectScenario = (scenario: CollaborativeScenario) => {
    setSelectedScenarioId(scenario.id)
    setActiveTab('framing')
    setInitialPosition('')
    setDialogueTurns([
      {
        id: `turn-peer-${scenario.id}-0`,
        speaker: 'peer_partner',
        role: scenario.simulatedPeer.role,
        text: scenario.simulatedPeer.initialArgument,
        speechAct: 'transactive_critique',
        epistemicKeywords: ['initial_challenge'],
      },
    ])
    setCurrentLearnerMessage('')
    setJointSynthesis('')
    setTransferAnswer('')
    setTransferSubmitted(false)
    setEvaluation(null)
    setFsrsDeck(null)
  }

  // Handle applying a King Question Stem
  const handleApplyStem = (stem: KingQuestionStem) => {
    setSelectedKingStem(stem.id)
    setCurrentLearnerMessage((prev) => (prev ? `${stem.stem} ${prev}` : stem.stem))
  }

  // Handle sending a learner dialogue turn + automated peer reply
  const handleSendTurn = () => {
    if (!currentLearnerMessage.trim()) return

    const newLearnerTurn: CollaborativeTurn = {
      id: `turn-learner-${Date.now()}`,
      speaker: 'learner',
      role: 'synthesizer',
      text: currentLearnerMessage.trim(),
      speechAct: selectedSpeechAct,
      epistemicKeywords: [],
    }

    const updatedTurns = [...dialogueTurns, newLearnerTurn]
    const learnerTurnCount = updatedTurns.filter((t) => t.speaker === 'learner').length

    // Generate automated peer turn
    const automatedPeerTurn = generateCollaborativePeerTurn(
      activeScenario,
      currentLearnerMessage,
      learnerTurnCount,
    )

    setDialogueTurns([...updatedTurns, automatedPeerTurn])
    setCurrentLearnerMessage('')
  }

  // Evaluate Discourse via Transport or local fallback
  const handleEvaluateDiscourse = async () => {
    setEvaluating(true)
    const submission = {
      scenarioId: activeScenario.id,
      learnerInitialPosition: initialPosition,
      dialogueTurns,
      jointSynthesis,
      individualTransferAnswer: transferAnswer,
    }

    try {
      const response = await apiSend<{ ok: boolean; evaluation: CollaborativeEvaluation }>(
        '/api/collaborative',
        'POST',
        {
          action: 'evaluate',
          submission,
        },
      )
      if (response && response.evaluation) {
        setEvaluation(response.evaluation)
      } else {
        const localEval = evaluateCollaborativeDiscourse(activeScenario, submission)
        setEvaluation(localEval)
      }
    } catch {
      const localEval = evaluateCollaborativeDiscourse(activeScenario, submission)
      setEvaluation(localEval)
    } finally {
      setEvaluating(false)
    }
  }

  // Generate Calibrated FSRS Deck
  const handleGenerateDeck = async () => {
    const currentEval =
      evaluation ??
      evaluateCollaborativeDiscourse(activeScenario, {
        scenarioId: activeScenario.id,
        learnerInitialPosition: initialPosition,
        dialogueTurns,
        jointSynthesis,
        individualTransferAnswer: transferAnswer,
      })

    try {
      const response = await apiSend<{ ok: boolean; deck: CalibratedCollaborativeDeck }>(
        '/api/collaborative',
        'POST',
        {
          action: 'deck',
          scenarioId: activeScenario.id,
          ceiBaseline: currentEval.cei,
        },
      )
      if (response && response.deck) {
        setFsrsDeck(response.deck)
      } else {
        setFsrsDeck(generateCollaborativeFSRSDeck(activeScenario, currentEval))
      }
    } catch {
      setFsrsDeck(generateCollaborativeFSRSDeck(activeScenario, currentEval))
    }
  }

  return (
    <MotionSurface id="studio.collaborative-scripts" className="space-y-6">
      {/* Header Info Panel */}
      <Panel className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-11 font-semibold bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border border-indigo-500/30">
                {t('s4m.collaborative.provenance')}
              </span>
              <span className="text-xs text-tertiary">{t('s4m.collaborative.02')}</span>
            </div>
            <h1 className="text-xl font-bold text-strong mt-1">{t('s4m.collaborative.01')}</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handleEvaluateDiscourse} disabled={evaluating} variant="secondary">
              {evaluating ? t('s4m.collaborative.04') : t('s4m.collaborative.03')}
            </Button>
          </div>
        </div>

        <p dir="auto" className="text-xs text-secondary leading-relaxed">
          {t('studios.cscri.intro')}
        </p>
      </Panel>

      {/* Scenario Selector Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {CANONICAL_COLLABORATIVE_SCENARIOS.map((scenario) => {
          const isSelected = scenario.id === activeScenario.id
          return (
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.currentTarget.click()
                }
              }}
              key={scenario.id}
              onClick={() => handleSelectScenario(scenario)}
              className={`cursor-pointer rounded-lg border p-3 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs'
                  : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-surface-elevated'
              }`}
            >
              <div className="flex items-center justify-between text-11 font-medium text-tertiary">
                <span className="uppercase">
                  {diffLabel[scenario.difficulty] ?? scenario.difficulty}
                </span>
                <span>{scenario.invariantsForSynthesis.length} Invariants</span>
              </div>
              <h3 className="text-xs font-bold text-strong mt-1 line-clamp-2">{scenario.title}</h3>
            </div>
          )
        })}
      </div>

      {/* Real-time Telemetry HUD */}
      {evaluation && (
        <CollaborativeScriptsHUD evaluation={evaluation} scenarioTitle={activeScenario.title} />
      )}

      {/* 4-Phase Navigation Tabs */}
      <div className="flex border-b border-neutral-200 dark:border-(--hub-border) text-xs font-medium overflow-x-auto [&>button]:shrink-0 [&>button]:whitespace-nowrap">
        <button
          onClick={() => setActiveTab('framing')}
          className={`px-4 py-2.5 border-b-2 flex items-center gap-1.5 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'framing'
              ? 'border-indigo-500 text-strong font-semibold'
              : 'border-transparent text-secondary hover:text-strong'
          }`}
        >
          <Users className="h-3.5 w-3.5 text-ac-text" />
          {t('s4m.collaborative.05')}
        </button>

        <button
          onClick={() => setActiveTab('dialogue')}
          className={`px-4 py-2.5 border-b-2 flex items-center gap-1.5 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'dialogue'
              ? 'border-indigo-500 text-strong font-semibold'
              : 'border-transparent text-secondary hover:text-strong'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5 text-ac-text" />
          {t('s4m.collaborative.06')}
        </button>

        <button
          onClick={() => setActiveTab('synthesis')}
          className={`px-4 py-2.5 border-b-2 flex items-center gap-1.5 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'synthesis'
              ? 'border-indigo-500 text-strong font-semibold'
              : 'border-transparent text-secondary hover:text-strong'
          }`}
        >
          <GitMerge className="h-3.5 w-3.5 text-ac-text" />
          {t('s4m.collaborative.07')}
        </button>

        <button
          onClick={() => setActiveTab('transfer')}
          className={`px-4 py-2.5 border-b-2 flex items-center gap-1.5 transition-colors [@media(pointer:coarse)]:min-h-11 ${
            activeTab === 'transfer'
              ? 'border-indigo-500 text-strong font-semibold'
              : 'border-transparent text-secondary hover:text-strong'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-ac-text" />
          {t('s4m.collaborative.08')}
        </button>
      </div>

      {/* TAB 1: Individual Framing */}
      {activeTab === 'framing' && (
        <div className="space-y-4">
          <Panel className="space-y-3">
            <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
              <Users className="h-4 w-4 text-ac-text" />
              {t('s4m.collaborative.dilemma.title')}
            </h3>
            <p className="text-xs text-secondary leading-relaxed">
              {activeScenario.centralDilemma}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {activeScenario.competingPerspectives.map((persp) => (
                <div
                  key={persp.id}
                  className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-strong">{persp.label}</span>
                    <span className="text-11 text-tertiary">{persp.advocate}</span>
                  </div>
                  <p className="text-xs text-secondary">{persp.corePremise}</p>
                  <div className="text-11 space-y-1 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                    <div className="text-status-success-text dark:text-status-success-text">
                      <strong>{t('s4m.collaborative.dilemma.evidence')}</strong>{' '}
                      {persp.primaryEvidence}
                    </div>
                    <div className="text-status-warning-text dark:text-status-warning-text">
                      <strong>{t('s4m.collaborative.dilemma.vulnerability')}</strong>{' '}
                      {persp.vulnerability}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-tertiary">
              {t('s4m.collaborative.anchor.title')}
            </h3>
            <p dir="auto" className="text-xs text-secondary">
              {t('studios.cscri.formulateHint')}
            </p>

            <TextArea
              label={t('studios.cscri.initialLabel')}
              value={initialPosition}
              onChange={(e) => setInitialPosition(e.target.value)}
              placeholder={t('studios.cscri.initialPlaceholder')}
              rows={3}
            />

            <div className="flex justify-end pt-2">
              <Button onClick={() => setActiveTab('dialogue')} variant="primary">
                {t('s4m.collaborative.09')}{' '}
                <ChevronRight className="h-3.5 w-3.5 ms-1 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 2: Transactive Dialogue */}
      {activeTab === 'dialogue' && (
        <div className="space-y-4">
          <Panel className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4 text-ac-text" />
                  {t('s4m.collaborative.peer.title', { name: activeScenario.simulatedPeer.name })}
                </h3>
                <span className="text-xs text-tertiary">
                  {t('s4m.collaborative.peer.style', {
                    style: activeScenario.simulatedPeer.epistemicStyle,
                    role: activeScenario.simulatedPeer.role,
                  })}
                </span>
              </div>
            </div>

            {/* King Stems Toolbar */}
            <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-2.5 space-y-2">
              <span className="text-11 font-semibold uppercase tracking-wider text-tertiary flex items-center gap-1">
                <HelpCircle className="h-3 w-3 text-ac-text" />
                {t('s4m.collaborative.stems.title')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeScenario.guidedKingStems.map((stem) => (
                  <button
                    key={stem.id}
                    onClick={() => handleApplyStem(stem)}
                    className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                      selectedKingStem === stem.id
                        ? 'border-indigo-500 bg-indigo-500/15 text-strong font-medium'
                        : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-surface-elevated text-secondary'
                    }`}
                  >
                    [{stem.category}] &quot;{stem.stem}&quot;
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Transcript */}
            <div className="space-y-3 max-h-[360px] overflow-y-auto p-1">
              {dialogueTurns.map((turn, idx) => {
                const isLearner = turn.speaker === 'learner'
                return (
                  <div
                    key={turn.id || idx}
                    className={`flex flex-col ${isLearner ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 text-11 text-tertiary mb-1 px-1">
                      <span className="font-semibold text-strong">
                        {isLearner ? 'You (Learner)' : activeScenario.simulatedPeer.name}
                      </span>
                      <span>·</span>
                      <span className="uppercase text-10 px-1 rounded bg-neutral-100 dark:bg-neutral-800">
                        {turn.speechAct.replace('_', ' ')}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-lg p-3 text-xs leading-relaxed ${
                        isLearner
                          ? 'border border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 text-strong'
                          : 'border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) text-secondary'
                      }`}
                    >
                      {turn.text}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Message Input & Speech Act Selector */}
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <span className="text-11 font-medium text-tertiary">
                  {t('s4m.chrome.tagTransactiveAct')}
                </span>
                <select
                  value={selectedSpeechAct}
                  onChange={(e) => setSelectedSpeechAct(e.target.value as TransactiveAct)}
                  className="rounded border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) px-2 py-1 text-xs text-strong"
                >
                  <option value="transactive_critique">
                    {t('s4m.chrome.transactiveCritique')}
                  </option>
                  <option value="transactive_extension">
                    {t('s4m.chrome.transactiveExtension')}
                  </option>
                  <option value="transactive_synthesis">
                    {t('s4m.chrome.transactiveSynthesis')}
                  </option>
                  <option value="transactive_justification">
                    {t('s4m.chrome.transactiveJustification')}
                  </option>
                  <option value="non_transactive">{t('s4m.chrome.nonTransactiveParallel')}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={currentLearnerMessage}
                  onChange={(e) => setCurrentLearnerMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendTurn()}
                  placeholder={t('studios.cscri.partnerPlaceholder')}
                  className="flex-1 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) px-3 py-2 text-xs text-strong focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
                <Button onClick={handleSendTurn} variant="primary">
                  <Send className="h-3.5 w-3.5 me-1" /> {t('s4m.collaborative.send')}
                </Button>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <Button onClick={handleEvaluateDiscourse} variant="secondary">
                {t('s4m.collaborative.recalculate')}
              </Button>

              <Button onClick={() => setActiveTab('synthesis')} variant="primary">
                {t('s4m.collaborative.next.synthesis')}{' '}
                <ChevronRight className="h-3.5 w-3.5 ms-1 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: Joint Synthesis */}
      {activeTab === 'synthesis' && (
        <div className="space-y-4">
          <Panel className="space-y-3">
            <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
              <GitMerge className="h-4 w-4 text-ac-text" />
              {t('s4m.collaborative.synthesis.title')}
            </h3>
            <p dir="auto" className="text-xs text-secondary leading-relaxed">
              {t('studios.cscri.synthesizeHint')}
            </p>

            <div className="space-y-2 pt-1">
              {activeScenario.invariantsForSynthesis.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 text-xs space-y-1"
                >
                  <span className="font-semibold text-strong flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-ac-text" />
                    {t('s4m.collaborative.synthesis.invariant', { name: inv.name })}
                  </span>
                  <p className="text-secondary leading-relaxed">{inv.reconciliation}</p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <TextArea
                label={t('studios.cscri.jointLabel')}
                value={jointSynthesis}
                onChange={(e) => setJointSynthesis(e.target.value)}
                placeholder={t('studios.cscri.jointPlaceholder')}
                rows={4}
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <Button onClick={handleEvaluateDiscourse} variant="secondary">
                {t('s4m.collaborative.synthesis.update')}
              </Button>

              <Button onClick={() => setActiveTab('transfer')} variant="primary">
                {t('s4m.collaborative.next.transfer')}{' '}
                <ChevronRight className="h-3.5 w-3.5 ms-1 rtl:-scale-x-100" />
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: Far Transfer & FSRS Deck */}
      {activeTab === 'transfer' && (
        <div className="space-y-4">
          <Panel className="space-y-3">
            <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-ac-text" />
              {t('s4m.collaborative.transfer.title')}
            </h3>
            <p dir="auto" className="text-xs text-secondary leading-relaxed">
              {t('studios.cscri.internalizationHint')}
            </p>

            <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 space-y-2 text-xs">
              <span className="font-semibold text-strong">
                {t('s4m.collaborative.transfer.promptTitle')}
              </span>
              <p dir="auto" className="text-secondary">
                {t('s4m.collaborative.transfer.question', { title: activeScenario.title })}
              </p>

              <TextArea
                label={t('studios.cscri.transferLabel')}
                value={transferAnswer}
                onChange={(e) => setTransferAnswer(e.target.value)}
                placeholder={t('studios.cscri.transferPlaceholder')}
                rows={3}
              />

              {!transferSubmitted ? (
                <div className="flex justify-end pt-1">
                  <Button
                    onClick={() => {
                      setTransferSubmitted(true)
                      handleEvaluateDiscourse()
                    }}
                    variant="primary"
                  >
                    {t('s4m.collaborative.transfer.submit')}
                  </Button>
                </div>
              ) : (
                <div className="rounded border border-emerald-500/20 bg-emerald-500/10 p-2.5 text-xs text-emerald-800 dark:text-status-success-text flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-status-success-text shrink-0" />
                  <span>{t('studios.cscri.transferSubmitted')}</span>
                </div>
              )}
            </div>
          </Panel>

          {/* FSRS Deck Generator */}
          <Panel className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-semibold text-strong flex items-center gap-1.5">
                  <FileCheck className="h-4 w-4 text-ac-text" />
                  {t('s4m.collaborative.deck.title')}
                </h4>
                <p dir="auto" className="text-xs text-secondary">
                  {t('studios.cscri.deckNote')}
                </p>
              </div>

              <Button onClick={handleGenerateDeck} variant="primary">
                {t('s4m.collaborative.deck.generate')}
              </Button>
            </div>

            {fsrsDeck && (
              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
                <div className="flex items-center justify-between text-xs text-secondary">
                  <span>{t('s4m.collaborative.deck.name', { title: fsrsDeck.scenarioTitle })}</span>
                  <span>{t('s4m.collaborative.deck.count', { count: fsrsDeck.cards.length })}</span>
                </div>

                <div className="space-y-2">
                  {fsrsDeck.cards.map((card) => (
                    <div
                      key={card.id}
                      className="rounded border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-11 font-medium text-tertiary">
                        <span className="uppercase text-ac-text">
                          {card.cardType.replace('_', ' ')}
                        </span>
                        <span>
                          S: {card.fsrsParameters.stability}d · D: {card.fsrsParameters.difficulty}
                        </span>
                      </div>
                      <p className="text-strong font-medium whitespace-pre-line">
                        <MathText text={card.front} />
                      </p>
                      <p className="text-secondary whitespace-pre-line pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
                        <MathText text={card.back} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
