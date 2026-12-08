/**
 * @file apps/web/src/components/ArgumentationStudio.tsx
 * @description Claim-Evidence-Reasoning (CER) & Epistemic Argumentation Studio.
 *
 * Implements:
 * - Katherine L. McNeill & Joseph Krajcik (2012) CER Framework
 * - Jonathan Osborne, Sibel Erduran, & Shirley Simon (2004) TAP 5-Level Rubric
 * - Deanna Kuhn (1991, 2010) Epistemic Argumentation & Rebuttal Skills
 * - Calibrated FSRS-6 Spaced Repetition Deck Synthesis
 *
 * Strictly follows UI Design Signature: zero ghost classes, mode-aware tokens.
 */

'use client'

import React, { useMemo, useState } from 'react'
import {
  CANONICAL_SCIENTIFIC_DEBATES,
  type CERArgumentSubmission,
  type CEREvaluation,
  type CalibratedCERDeck,
  type ScientificDebateCase,
  evaluateCERArgument,
  generateAdversarialCounterArgument,
  generateCERFSRSDeck,
} from '@learning-hub/core/argumentation'
import { apiSend } from '@/lib/transport'
import { Badge, Button, Panel } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { ArgumentationHUD } from '@/ui/ArgumentationHUD'
import { FileCheck, Flame, Layers, RotateCcw, Scale, Sparkles, Swords, Target } from 'lucide-react'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MathText } from '@/ui/MathText'

/**
 * Every case opens the same way (DIA-920): its first claim selected with the
 * claim text in the box, its first evidence item and first principle ticked, and
 * the three free-text answers empty. The first case used to open pre-filled with
 * AMOC sentences, so it scored high before the learner typed while every other
 * case started empty. Reset uses this same state.
 */
function startStateFor(debate: ScientificDebateCase) {
  return {
    selectedClaimId: debate.competingClaims[0]!.id,
    claimStatement: debate.competingClaims[0]!.claim,
    selectedEvidenceIds: [debate.evidencePool[0]!.id],
    userEvidenceSynthesis: '',
    selectedPrincipleIds: [debate.scientificPrinciples[0]!.id],
    userReasoningStatement: '',
    userRebuttalStatement: '',
  }
}

export function ArgumentationStudio() {
  const { t } = useAppTranslator()
  const debates = CANONICAL_SCIENTIFIC_DEBATES
  const initial = startStateFor(debates[0]!)
  const [selectedDebateId, setSelectedDebateId] = useState<string>(debates[0]!.id)
  const currentDebate: ScientificDebateCase =
    debates.find((d) => d.id === selectedDebateId) ?? debates[0]!

  // Active Tab
  const [activeTab, setActiveTab] = useState<'phenomenon' | 'evidence' | 'reasoning' | 'synthesis'>(
    'phenomenon',
  )

  // User Argumentation State
  const [selectedClaimId, setSelectedClaimId] = useState<string>(initial.selectedClaimId)
  const [claimStatement, setClaimStatement] = useState<string>(initial.claimStatement)
  const [selectedEvidenceIds, setSelectedEvidenceIds] = useState<string[]>(
    initial.selectedEvidenceIds,
  )
  const [userEvidenceSynthesis, setUserEvidenceSynthesis] = useState<string>(
    initial.userEvidenceSynthesis,
  )
  const [selectedPrincipleIds, setSelectedPrincipleIds] = useState<string[]>(
    initial.selectedPrincipleIds,
  )
  const [userReasoningStatement, setUserReasoningStatement] = useState<string>(
    initial.userReasoningStatement,
  )
  const [userRebuttalStatement, setUserRebuttalStatement] = useState<string>(
    initial.userRebuttalStatement,
  )

  // Calibrated Deck State
  const [calibratedDeck, setCalibratedDeck] = useState<CalibratedCERDeck | null>(null)
  const [deckBuiltLocally, setDeckBuiltLocally] = useState(false)
  const [isGeneratingDeck, setIsGeneratingDeck] = useState(false)

  // Current Submission Object
  const currentSubmission: CERArgumentSubmission = useMemo(
    () => ({
      debateId: currentDebate.id,
      selectedClaimId,
      claimStatement,
      selectedEvidenceIds,
      userEvidenceSynthesis,
      selectedPrincipleIds,
      userReasoningStatement,
      userRebuttalStatement,
      targetedCounterArgumentId: currentDebate.counterArguments[0]?.id,
    }),
    [
      currentDebate,
      selectedClaimId,
      claimStatement,
      selectedEvidenceIds,
      userEvidenceSynthesis,
      selectedPrincipleIds,
      userReasoningStatement,
      userRebuttalStatement,
    ],
  )

  // Real-time Evaluation
  const evaluation: CEREvaluation = useMemo(() => {
    return evaluateCERArgument(currentDebate, currentSubmission)
  }, [currentDebate, currentSubmission])

  // Adversarial Counter-Argument
  const counterArg = useMemo(() => {
    return generateAdversarialCounterArgument(currentDebate, selectedClaimId)
  }, [currentDebate, selectedClaimId])

  // Handle Debate Switch
  // Resolve before moving state: a picker only offers ids from this list, but a stale or
  // hand-edited one must not leave the selection naming one item while the panel shows the
  // first. An id that names nothing leaves the selection where it was.
  const handleDebateChange = (newDebateId: string) => {
    const newDebate = debates.find((d) => d.id === newDebateId)
    if (!newDebate) return
    setSelectedDebateId(newDebateId)
    const next = startStateFor(newDebate)
    setSelectedClaimId(next.selectedClaimId)
    setClaimStatement(next.claimStatement)
    setSelectedEvidenceIds(next.selectedEvidenceIds)
    setUserEvidenceSynthesis(next.userEvidenceSynthesis)
    setSelectedPrincipleIds(next.selectedPrincipleIds)
    setUserReasoningStatement(next.userReasoningStatement)
    setUserRebuttalStatement(next.userRebuttalStatement)
    setCalibratedDeck(null)
  }

  // Toggle Evidence Selection
  const toggleEvidence = (evId: string) => {
    setSelectedEvidenceIds((prev) =>
      prev.includes(evId) ? prev.filter((id) => id !== evId) : [...prev, evId],
    )
  }

  // Toggle Principle Selection
  const togglePrinciple = (prId: string) => {
    setSelectedPrincipleIds((prev) =>
      prev.includes(prId) ? prev.filter((id) => id !== prId) : [...prev, prId],
    )
  }

  // Insert Causal Connector
  const insertConnector = (connector: string) => {
    setUserReasoningStatement((prev) => `${prev} ${connector} `)
  }

  // Generate Deck Action
  const handleGenerateDeck = async () => {
    setIsGeneratingDeck(true)
    try {
      const res = await apiSend<CalibratedCERDeck>('/api/argumentation', 'POST', {
        action: 'generate_deck',
        debateId: currentDebate.id,
        submission: currentSubmission,
      })

      if (res && res.cards) {
        setCalibratedDeck(res)
        setDeckBuiltLocally(false)
      } else {
        // No deck came back: the local generator stands in, and the reader is told so.
        const localDeck = generateCERFSRSDeck(currentDebate, currentSubmission, evaluation)
        setCalibratedDeck(localDeck)
        setDeckBuiltLocally(true)
      }
      setActiveTab('synthesis')
    } catch {
      const localDeck = generateCERFSRSDeck(currentDebate, currentSubmission, evaluation)
      setCalibratedDeck(localDeck)
      setDeckBuiltLocally(true)
      setActiveTab('synthesis')
    } finally {
      setIsGeneratingDeck(false)
    }
  }

  return (
    <MotionSurface id="studio.argumentation" className="space-y-6">
      {/* Telemetry HUD */}
      <ArgumentationHUD evaluation={evaluation} activeDebateTitle={currentDebate.title} />

      {/* Studio Navigation Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          label={t('s4m.argumentation.27')}
          value={activeTab}
          onChange={(val) =>
            setActiveTab(val as 'phenomenon' | 'evidence' | 'reasoning' | 'synthesis')
          }
          items={[
            {
              key: 'phenomenon',
              label: '1. Phenomenon & Claims',
            },
            {
              key: 'evidence',
              label: `2. Evidence Pool (${selectedEvidenceIds.length})`,
            },
            {
              key: 'reasoning',
              label: '3. Reasoning & Rebuttal',
            },
            {
              key: 'synthesis',
              label: '4. Dialectic Synthesis',
            },
          ]}
        />

        {/* Global Action Bar */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => handleDebateChange(currentDebate.id)}
            className="flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <RotateCcw className="h-3.5 w-3.5" /> {t('s4m.argumentation.01')}
          </Button>
          <Button
            variant="primary"
            onClick={handleGenerateDeck}
            disabled={isGeneratingDeck}
            className="flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isGeneratingDeck ? 'Calibrating...' : 'Generate FSRS Deck'}
          </Button>
        </div>
      </div>

      {/* TAB 1: Phenomenon & Competing Claims */}
      {activeTab === 'phenomenon' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 Cols: Debate Case Overview */}
          <div className="space-y-4 lg:col-span-2">
            <Panel className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <div className="min-w-0 sm:flex-1 sm:basis-2/3">
                  <h3 className="text-base font-semibold text-strong">{currentDebate.title}</h3>
                  <p className="text-xs text-secondary capitalize">
                    {t('s4m.argumentation.domain')} {currentDebate.domain.replace('_', ' ')} •{' '}
                    {t('s4m.argumentation.difficulty')} {currentDebate.difficulty}
                  </p>
                </div>

                {/* Case Switcher */}
                <select
                  aria-label={t('s4m.argumentation.28')}
                  value={selectedDebateId}
                  onChange={(e) => handleDebateChange(e.target.value)}
                  className="w-full min-w-0 sm:w-auto sm:max-w-[14rem] sm:shrink-0 truncate rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) px-3 py-1.5 text-xs text-strong focus:outline-none focus:ring-2 focus:ring-(--hub-primary)"
                >
                  {debates.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Focal Question Banner */}
              <div className="rounded-lg border border-(--hub-primary-soft,rgba(59,130,246,0.3)) bg-(--hub-primary-soft,rgba(59,130,246,0.06)) p-3.5 space-y-1">
                <div className="text-xs font-semibold text-strong flex items-center gap-1.5">
                  <Scale className="h-4 w-4 text-(--hub-primary,#2563eb)" />
                  {t('s4m.argumentation.02')}
                </div>
                <p className="text-xs sm:text-sm font-medium text-strong">
                  "{currentDebate.focalQuestion}"
                </p>
              </div>

              {/* Empirical Context */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-medium text-strong">{t('s4m.argumentation.03')}</h4>
                <p className="text-xs sm:text-sm text-secondary leading-relaxed whitespace-pre-line">
                  {currentDebate.phenomenonContext}
                </p>
              </div>

              {/* Competing Claims Selector */}
              <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
                <h4 className="text-xs font-semibold text-strong">{t('s4m.argumentation.04')}</h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {currentDebate.competingClaims.map((claim) => {
                    const isSelected = selectedClaimId === claim.id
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
                        key={claim.id}
                        onClick={() => {
                          setSelectedClaimId(claim.id)
                          setClaimStatement(claim.claim)
                        }}
                        className={`cursor-pointer rounded-lg border p-3.5 space-y-2 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                          isSelected
                            ? 'border-(--hub-primary,#2563eb) bg-(--hub-primary-soft,rgba(59,130,246,0.06)) ring-1 ring-(--hub-primary)'
                            : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-surface-elevated'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-strong">{claim.theorist}</span>
                          {isSelected && (
                            <Badge tone="accent">{t('s4m.argumentation.selected')}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-strong leading-snug">"{claim.claim}"</p>
                        <p className="text-11 text-secondary">{claim.summary}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Panel>
          </div>

          {/* Right Col: Claim Workbench */}
          <div className="space-y-4">
            <Panel className="space-y-4">
              <div className="border-b border-neutral-200 dark:border-(--hub-border) pb-3">
                <h4 className="text-sm font-semibold text-strong flex items-center gap-1.5">
                  <FileCheck className="h-4 w-4 text-(--hub-primary,#2563eb)" />
                  {t('s4m.argumentation.05')}
                </h4>
                <p className="text-xs text-secondary mt-1">{t('s4m.argumentation.06')}</p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-strong">
                  {t('s4m.argumentation.07')}
                </label>
                <textarea
                  rows={4}
                  value={claimStatement}
                  onChange={(e) => setClaimStatement(e.target.value)}
                  placeholder={t('s4m.argumentation.29')}
                  className="w-full rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 text-xs sm:text-sm text-strong focus:outline-none focus:ring-2 focus:ring-(--hub-primary)"
                />
              </div>

              <Button
                variant="primary"
                className="w-full text-xs py-2"
                onClick={() => setActiveTab('evidence')}
              >
                {t('s4m.argumentation.08')}
              </Button>
            </Panel>
          </div>
        </div>
      )}

      {/* TAB 2: Evidence Pool & Discrimination Workbench */}
      {activeTab === 'evidence' && (
        <div className="space-y-4">
          <Panel className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
                  <Target className="h-4 w-4 text-(--hub-primary,#2563eb)" />
                  {t('s4m.argumentation.09')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">{t('s4m.argumentation.10')}</p>
              </div>
              <Badge tone={selectedEvidenceIds.length > 0 ? 'success' : 'warning'}>
                {selectedEvidenceIds.length} Selected
              </Badge>
            </div>

            {/* Evidence Cards Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentDebate.evidencePool.map((ev) => {
                const isSelected = selectedEvidenceIds.includes(ev.id)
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
                    key={ev.id}
                    onClick={() => toggleEvidence(ev.id)}
                    className={`cursor-pointer rounded-lg border p-3.5 space-y-2.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] flex flex-col justify-between ${
                      isSelected
                        ? 'border-(--hub-primary,#2563eb) bg-(--hub-primary-soft,rgba(59,130,246,0.06)) ring-1 ring-(--hub-primary)'
                        : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <Badge
                          tone={
                            ev.isGenuine
                              ? ev.type === 'experimental_measurement'
                                ? 'success'
                                : 'accent'
                              : 'danger'
                          }
                          className="capitalize"
                        >
                          {ev.type.replace('_', ' ')}
                        </Badge>
                        <span className="font-mono text-11 text-secondary">
                          {t('s4m.argumentation.reliability')} {ev.reliabilityScore}%
                        </span>
                      </div>
                      <p className="text-xs text-strong leading-snug">{ev.description}</p>
                      <p className="text-11 text-secondary italic">
                        {t('s4m.argumentation.methodology')} {ev.methodologicalNote}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-(--hub-border) text-11">
                      <span
                        className={
                          ev.isGenuine
                            ? 'text-status-success-text dark:text-status-success-text'
                            : 'text-danger-text font-medium'
                        }
                      >
                        {ev.isGenuine
                          ? '✓ Genuine Empirical Data'
                          : '⚠ Pseudo-Evidence / Anecdotal'}
                      </span>
                      <span className="font-medium text-(--hub-primary,#2563eb)">
                        {isSelected ? 'Deselect' : 'Select'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Evidence Synthesis Textarea */}
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
              <label className="text-xs font-medium text-strong">{t('s4m.argumentation.11')}</label>
              <textarea
                rows={3}
                value={userEvidenceSynthesis}
                onChange={(e) => setUserEvidenceSynthesis(e.target.value)}
                placeholder={t('s4m.argumentation.30')}
                className="w-full rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 text-xs sm:text-sm text-strong focus:outline-none focus:ring-2 focus:ring-(--hub-primary)"
              />
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                className="text-xs py-1.5 px-4"
                onClick={() => setActiveTab('reasoning')}
              >
                {t('s4m.argumentation.12')}
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: Mechanistic Reasoning & Rebuttal */}
      {activeTab === 'reasoning' && (
        <div className="space-y-4">
          <Panel className="space-y-4">
            <div className="border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-(--hub-warning,#f59e0b)" />
                {t('s4m.argumentation.13')}
              </h3>
              <p className="text-xs text-secondary mt-0.5">{t('s4m.argumentation.14')}</p>
            </div>

            {/* Scientific Principles Selector */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-strong">{t('s4m.argumentation.15')}</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentDebate.scientificPrinciples.map((pr) => {
                  const isSelected = selectedPrincipleIds.includes(pr.id)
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
                      key={pr.id}
                      onClick={() => togglePrinciple(pr.id)}
                      className={`cursor-pointer rounded-lg border p-3.5 space-y-1.5 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                        isSelected
                          ? 'border-(--hub-primary,#2563eb) bg-(--hub-primary-soft,rgba(59,130,246,0.06)) ring-1 ring-(--hub-primary)'
                          : 'border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) hover:bg-surface-elevated'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-strong">
                        <span>{pr.principle}</span>
                        {isSelected && <Badge tone="accent">{t('s4m.argumentation.16')}</Badge>}
                      </div>
                      <p className="text-xs text-secondary font-mono">{pr.domainAxiom}</p>
                      <p className="text-11 text-secondary">
                        <span className="font-medium text-strong">
                          {t('s4m.argumentation.mechanism')}{' '}
                        </span>
                        {pr.connectsMechanism}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Causal Connector Toolbar */}
            <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-(--hub-border)">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-strong">{t('s4m.argumentation.17')}</span>
                <span className="text-secondary text-11">{t('s4m.argumentation.18')}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'because',
                  'consequently',
                  'therefore',
                  'mechanistically',
                  'furthermore',
                  'whereas',
                  'leads to',
                ].map((conn) => (
                  <button
                    key={conn}
                    type="button"
                    onClick={() => insertConnector(conn)}
                    className="rounded bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 text-xs text-secondary hover:text-strong hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] font-mono"
                  >
                    +{conn}
                  </button>
                ))}
              </div>
            </div>

            {/* Reasoning Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-strong">{t('s4m.argumentation.19')}</label>
              <textarea
                rows={3}
                value={userReasoningStatement}
                onChange={(e) => setUserReasoningStatement(e.target.value)}
                placeholder={t('s4m.argumentation.31')}
                className="w-full rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 text-xs sm:text-sm text-strong focus:outline-none focus:ring-2 focus:ring-(--hub-primary)"
              />
            </div>

            {/* Socratic Counter-Argument Crucible (TAP Level 4/5) */}
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/40 bg-amber-50/30 dark:bg-amber-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-status-warning-text dark:text-status-warning-text" />
                <h4 className="text-xs sm:text-sm font-semibold text-strong">
                  {t('s4m.argumentation.20')}
                </h4>
              </div>

              <div className="text-xs text-secondary space-y-1">
                <p className="font-medium text-strong">
                  {t('s4m.argumentation.opposingPosition')} ({counterArg.counterTheorist}):
                </p>
                <p className="italic bg-white/80 dark:bg-(--hub-panel)/80 p-2.5 rounded border border-neutral-200 dark:border-(--hub-border)">
                  "{counterArg.rebuttalChallenge}"
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-strong">
                  {t('s4m.argumentation.21')}
                </label>
                <textarea
                  rows={3}
                  value={userRebuttalStatement}
                  onChange={(e) => setUserRebuttalStatement(e.target.value)}
                  placeholder={t('s4m.argumentation.32')}
                  className="w-full rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3 text-xs sm:text-sm text-strong focus:outline-none focus:ring-2 focus:ring-(--hub-primary)"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="primary"
                className="text-xs py-1.5 px-4"
                onClick={handleGenerateDeck}
              >
                {t('s4m.argumentation.22')}
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: Dialectic Synthesis & FSRS Deck */}
      {activeTab === 'synthesis' && (
        <div className="space-y-4">
          <Panel className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
              <div>
                <h3 className="text-sm font-semibold text-strong flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-(--hub-primary,#2563eb)" />
                  {t('s4m.argumentation.23')}
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Synthesized directly from your epistemic argument submission. Card retrieval
                  stability and difficulty are calibrated against your Epistemic Rigor Score (ERS{' '}
                  {evaluation.ers}/100 • TAP Level {evaluation.tapLevel}/5).
                </p>
              </div>

              <Button
                variant="primary"
                onClick={handleGenerateDeck}
                disabled={isGeneratingDeck}
                className="text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {calibratedDeck ? 'Regenerate Deck' : 'Generate Cards'}
              </Button>
            </div>

            {deckBuiltLocally && (
              <p className="text-11 text-status-warning-text">
                {t('s4m.argumentation.deck.builtLocally')}
              </p>
            )}

            {calibratedDeck ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {calibratedDeck.cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <Badge tone="accent" className="capitalize">
                          {card.cardType.replace('_', ' ')}
                        </Badge>
                        <span className="font-mono text-10 text-secondary">
                          S: {card.fsrsParameters.stability}d • D: {card.fsrsParameters.difficulty}
                        </span>
                      </div>

                      <div className="rounded bg-neutral-100 dark:bg-neutral-800/50 p-2.5 text-xs text-strong font-medium whitespace-pre-line">
                        <MathText text={card.front} />
                      </div>

                      <div className="rounded bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 p-2.5 text-xs text-secondary whitespace-pre-line">
                        <MathText text={card.back} />
                      </div>
                    </div>

                    <div className="text-11 text-secondary italic">{card.rationale}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center space-y-3">
                <Layers className="h-8 w-8 text-secondary mx-auto" />
                <div className="text-sm font-semibold text-strong">{t('s4m.argumentation.24')}</div>
                <p className="text-xs text-secondary max-w-md mx-auto">
                  {t('s4m.argumentation.25')}
                </p>
                <Button
                  variant="primary"
                  onClick={handleGenerateDeck}
                  disabled={isGeneratingDeck}
                  className="text-xs py-1.5 px-3 mx-auto"
                >
                  {t('s4m.argumentation.26')}
                </Button>
              </div>
            )}
          </Panel>
        </div>
      )}
    </MotionSurface>
  )
}
