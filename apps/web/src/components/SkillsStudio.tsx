'use client'

/**
 * @file apps/web/src/components/SkillsStudio.tsx
 * @description Matt Pocock Agent Skills & Autonomous Engineering Studio.
 *
 * Implements:
 * - Matt Pocock idea-to-ship engineering flow: /grill-me -> /to-spec -> /to-tickets -> /code-review -> /handoff.
 * - Socratic Interviewer with clarity tracking and decision tree resolution.
 * - Atomic Ticket Decomposer with TDD command generation.
 * - AGENTS.md Architectural Linter & Invariant Gatekeeper.
 * - Deliberate Practice Drill & FSRS Flashcard synthesis.
 */

import { useId, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { writeClipboardText } from '@/lib/clipboard'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'
import {
  CANONICAL_SKILLS,
  auditCodeAgainstAgentsRules,
  executeSkillSimulation,
  renderSkillMarkdown,
  type SkillCategory,
  type SkillDefinition,
  type SkillExecutionResult,
} from '@learning-hub/core/skills'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, IconButton, Panel } from '@/ui'
import { SkillsHUD } from '@/ui/SkillsHUD'
import { Markdown } from '@/ui/Markdown'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { MathText } from '@/ui/MathText'
import { useAppTranslator } from '@/lib/use-app-translator'

const CATEGORIES: Array<{ id: 'all' | SkillCategory; labelKey: string }> = [
  { id: 'all', labelKey: 's4m.skills.41' },
  { id: 'engineering', labelKey: 's4m.skills.42' },
  { id: 'pedagogy', labelKey: 's4m.skills.43' },
  { id: 'metacognition', labelKey: 's4m.skills.44' },
  { id: 'architecture', labelKey: 's4m.skills.45' },
]

export function SkillsStudio() {
  const { t } = useAppTranslator()
  const [activeSkillId, setActiveSkillId] = useState<string>('grill-me')
  const [selectedCategory, setSelectedCategory] = useState<'all' | SkillCategory>('all')
  const [topic, setTopic] = useState<string>('Distributed Spaced Repetition Workload Balancer')
  const [context, setContext] = useState<string>(
    'Need to smooth out spike review loads across a 90-day forecast while strictly preserving Rule 7 FSRS stability invariants. Designated easy rest days on weekends.',
  )
  const [filepath, setFilepath] = useState<string>('apps/web/src/server/handlers/workload/route.ts')
  const [activeTab, setActiveTab] = useState<'output' | 'tickets' | 'audit' | 'cards' | 'skillmd'>(
    'output',
  )
  const [copied, setCopied] = useState<boolean>(false)
  const [copyFailed, setCopyFailed] = useState<boolean>(false)
  const [cardSaveStatus, setCardSaveStatus] = useState<string | null>(null)

  const topicInputId = useId()
  const contextInputId = useId()
  const filepathInputId = useId()

  const activeSkill: SkillDefinition =
    CANONICAL_SKILLS[activeSkillId] ?? CANONICAL_SKILLS['grill-me']!

  // Fetch registered skills from backend handler (verifies API connection)
  const skillsQuery = useQuery<{ ok: boolean; skills: SkillDefinition[] }>({
    queryKey: ['skills-catalog'],
    queryFn: () => apiGet<{ ok: boolean; skills: SkillDefinition[] }>('/api/skills'),
  })

  // Skill Execution Mutation
  const executeMutation = useMutation<
    SkillExecutionResult,
    Error,
    { skillId: string; topic: string; context: string; filepath?: string }
  >({
    onError: (err) => reportWriteFailure(err, 'failure.what.skill'),
    mutationFn: async (payload) => {
      try {
        const res = await apiSend<{ ok: boolean; result: SkillExecutionResult }>(
          '/api/skills',
          'POST',
          {
            action: 'execute',
            skillId: payload.skillId,
            topic: payload.topic,
            context: payload.context,
            parameters: { filepath: payload.filepath },
          },
        )
        if (res.ok && res.result) return res.result
      } catch (err) {
        // Say the server refused before falling back: an empty catch here made a 401, a
        // 500 and a network failure look exactly like a successful run.
        reportWriteFailure(err, 'failure.what.skill')
      }
      return executeSkillSimulation(payload.skillId, {
        topic: payload.topic,
        context: payload.context,
        parameters: { filepath: payload.filepath },
      })
    },
    onSuccess: (data) => {
      if (data.tickets && data.tickets.length > 0) setActiveTab('tickets')
      else if (data.ruleViolations && data.ruleViolations.length > 0) setActiveTab('audit')
      else if (data.generatedCards && data.generatedCards.length > 0) setActiveTab('cards')
      else setActiveTab('output')
    },
  })

  // Card Creation Mutation (bridge to review decks)
  const saveCardsMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.skill'),
    mutationFn: async (cards: Array<{ front: string; back: string; tags: string[] }>) => {
      // Fetch default deck or first available deck
      const decksRes = await apiGet<{ decks: Array<{ id: number; name: string }> }>('/api/decks')
      const targetDeckId = decksRes.decks[0]?.id
      if (targetDeckId === undefined) {
        throw new Error('No deck to save into: create a deck first, then save these cards.')
      }

      for (const card of cards) {
        await apiSend('/api/cards', 'POST', {
          deckId: targetDeckId,
          type: 'basic',
          content: { basic: { front: card.front, back: card.back } },
          tags: card.tags,
        })
      }
      return cards.length
    },
    onSuccess: (count) => {
      setCardSaveStatus(t('s4m.skills.40', { n: count }))
      setTimeout(() => setCardSaveStatus(null), 4000)
    },
  })

  const currentResult: SkillExecutionResult =
    executeMutation.data ??
    executeSkillSimulation(activeSkillId, {
      topic,
      context,
      parameters: { filepath },
    })

  const skillCatalog = skillsQuery.data?.skills ?? Object.values(CANONICAL_SKILLS)
  const filteredSkills = skillCatalog.filter(
    (s) => selectedCategory === 'all' || s.meta.category === selectedCategory,
  )

  async function handleCopy(text: string) {
    const ok = await writeClipboardText(text)
    setCopied(ok)
    setCopyFailed(!ok)
    setTimeout(() => {
      setCopied(false)
      setCopyFailed(false)
    }, 2000)
  }

  function handleDownloadSkillMd() {
    const markdown = renderSkillMarkdown(activeSkill)
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `SKILL-${activeSkill.meta.name}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <MotionSurface id="studio.skills" className="space-y-6">
      {/* Real-time Telemetry HUD */}
      <SkillsHUD
        skill={activeSkill}
        lastResult={currentResult}
        onSelectNextSkill={(nextId) => {
          if (CANONICAL_SKILLS[nextId]) {
            setActiveSkillId(nextId)
            executeMutation.mutate({ skillId: nextId, topic, context, filepath })
          }
        }}
      />

      {/* Category Filter Pills & Skill Selector */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedCategory === c.id
                    ? 'bg-ac-fill text-white shadow-sm'
                    : 'bg-neutral-100 dark:bg-white/5 text-tertiary hover:bg-neutral-200 dark:hover:bg-white/10 hover:text-strong'
                }`}
              >
                {t(c.labelKey)}
              </button>
            ))}
          </div>

          <span className="text-11 font-mono text-tertiary">
            {filteredSkills.length} Autonomous Skills Loaded
          </span>
        </div>

        {/* Skill Cards Horizontal Carousel / Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredSkills.map((s) => {
            const isSelected = s.meta.name === activeSkillId
            return (
              <button
                key={s.meta.name}
                type="button"
                onClick={() => {
                  setActiveSkillId(s.meta.name)
                  executeMutation.mutate({ skillId: s.meta.name, topic, context, filepath })
                }}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/15 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                    : 'border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 hover:border-neutral-300 dark:hover:border-white/20 hover:bg-neutral-200 dark:hover:bg-white/10'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-strong flex items-center gap-1">
                      /{s.meta.name}
                    </span>
                    <Badge tone={isSelected ? 'accent' : 'neutral'}>{s.meta.category}</Badge>
                  </div>
                  <h4 className="text-xs font-semibold text-secondary line-clamp-1">
                    {s.meta.title}
                  </h4>
                  <p className="text-11 text-tertiary line-clamp-2 leading-relaxed">
                    {s.meta.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-neutral-200 dark:border-white/5 pt-2 text-10 text-tertiary">
                  <span>v{s.meta.version}</span>
                  <span className="flex items-center gap-1 font-semibold text-indigo-400">
                    {isSelected ? t('s4m.skills.20') : t('s4m.skills.21')}{' '}
                    <ArrowRight className="h-2.5 w-2.5 rtl:-scale-x-100" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Execution Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters Panel */}
        <div className="lg:col-span-5 space-y-4">
          <Panel
            title={
              <div className="flex items-center justify-between w-full">
                <span className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-indigo-400" />
                  <span>{t('s4m.skills.01')}</span>
                </span>
                <span className="font-mono text-xs text-tertiary">/{activeSkill.meta.name}</span>
              </div>
            }
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                executeMutation.mutate({ skillId: activeSkillId, topic, context, filepath })
              }}
              className="space-y-4"
            >
              {/* Topic / Target Name */}
              <div className="space-y-1">
                <label
                  htmlFor={topicInputId}
                  className="text-xs font-semibold text-secondary block"
                >
                  {t('s4m.skills.02')}
                </label>
                <input
                  id={topicInputId}
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={t('s4m.skills.22')}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 px-3 py-2 text-xs text-strong placeholder-neutral-500 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                  required
                />
              </div>

              {/* Optional Filepath (for code-review) */}
              {activeSkillId === 'code-review' && (
                <div className="space-y-1">
                  <label
                    htmlFor={filepathInputId}
                    className="text-xs font-semibold text-secondary block"
                  >
                    {t('s4m.skills.03')}
                  </label>
                  <input
                    id={filepathInputId}
                    type="text"
                    value={filepath}
                    onChange={(e) => setFilepath(e.target.value)}
                    placeholder="apps/web/src/server/handlers/workload/route.ts"
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 px-3 py-2 text-xs text-strong placeholder-neutral-500 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                  />
                </div>
              )}

              {/* Context / Code / Notes */}
              <div className="space-y-1">
                <label
                  htmlFor={contextInputId}
                  className="text-xs font-semibold text-secondary block"
                >
                  {activeSkillId === 'code-review'
                    ? t('s4m.skills.23')
                    : activeSkillId === 'concept-refactor'
                      ? t('s4m.skills.24')
                      : t('s4m.skills.25')}
                </label>
                <textarea
                  id={contextInputId}
                  rows={6}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder={t('s4m.skills.04')}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 p-3 text-xs text-strong font-mono placeholder-neutral-500 focus:border-indigo-500 focus:outline-none resize-none leading-relaxed focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setTopic('')
                    setContext('')
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5 me-1 text-tertiary" />
                  {t('s4m.skills.05')}
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={executeMutation.isPending || !topic.trim()}
                >
                  <Play className="h-3.5 w-3.5 me-1.5 text-status-warning-text" />
                  {executeMutation.isPending
                    ? t('s4m.skills.26')
                    : t('s4m.skills.27', { name: activeSkill.meta.name })}
                </Button>
              </div>
            </form>
          </Panel>

          {/* Prompt Template Inspector */}
          <Panel
            title={
              <span className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-status-success-text" />
                <span>{t('s4m.skills.06')}</span>
              </span>
            }
          >
            <div className="space-y-2 text-xs text-secondary">
              <p className="text-11 text-tertiary leading-relaxed">{t('s4m.skills.07')}</p>
              <pre className="max-h-48 overflow-y-auto rounded-lg bg-neutral-100 dark:bg-black/40 p-3 font-mono text-10 text-status-success-text/90 whitespace-pre-wrap leading-relaxed border border-neutral-200 dark:border-white/5">
                {activeSkill.systemPrompt}
              </pre>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleDownloadSkillMd}
                  className="flex items-center gap-1.5 text-11 font-semibold text-indigo-400 hover:text-strong"
                >
                  <Download className="h-3 w-3" />
                  {t('s4m.skills.08')}
                </button>
              </div>
            </div>
          </Panel>
        </div>

        {/* Output & Artifacts Panel */}
        <div className="lg:col-span-7 space-y-4">
          <Panel
            title={
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-status-warning-text" />
                  <span>{t('s4m.skills.09')}</span>
                </div>

                {/* Artifact View Tabs */}
                <div className="flex rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('output')}
                    className={`px-2.5 py-1 text-11 font-semibold rounded-md transition ${
                      activeTab === 'output'
                        ? 'bg-ac-fill text-white'
                        : 'text-tertiary hover:text-strong'
                    }`}
                  >
                    {t('s4m.skills.10')}
                  </button>
                  {currentResult.tickets && currentResult.tickets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('tickets')}
                      className={`px-2.5 py-1 text-11 font-semibold rounded-md transition ${
                        activeTab === 'tickets'
                          ? 'bg-ac-fill text-white'
                          : 'text-tertiary hover:text-strong'
                      }`}
                    >
                      {t('s4m.skills.28', { n: currentResult.tickets.length ?? 0 })}
                    </button>
                  )}
                  {activeSkillId === 'code-review' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('audit')}
                      className={`px-2.5 py-1 text-11 font-semibold rounded-md transition ${
                        activeTab === 'audit'
                          ? 'bg-ac-fill text-white'
                          : 'text-tertiary hover:text-strong'
                      }`}
                    >
                      {t('s4m.skills.11')}
                    </button>
                  )}
                  {currentResult.generatedCards && currentResult.generatedCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('cards')}
                      className={`px-2.5 py-1 text-11 font-semibold rounded-md transition ${
                        activeTab === 'cards'
                          ? 'bg-ac-fill text-white'
                          : 'text-tertiary hover:text-strong'
                      }`}
                    >
                      {t('s4m.skills.29', { n: currentResult.generatedCards.length ?? 0 })}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('skillmd')}
                    className={`px-2.5 py-1 text-11 font-semibold rounded-md transition ${
                      activeTab === 'skillmd'
                        ? 'bg-ac-fill text-white'
                        : 'text-tertiary hover:text-strong'
                    }`}
                  >
                    {t('s4m.skills.12')}
                  </button>
                </div>
              </div>
            }
          >
            <div className="space-y-4">
              {/* Feedback Alert for Card Saving */}
              {cardSaveStatus && (
                <Callout tone="success">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success-text" />
                    <span>{cardSaveStatus}</span>
                  </div>
                </Callout>
              )}

              {/* Tab 1: Rendered Markdown Output */}
              {activeTab === 'output' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-neutral-200 dark:border-white/5 bg-neutral-100 dark:bg-black/30 p-4 min-h-[300px]">
                    <Markdown>{currentResult.rawOutput}</Markdown>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-11 text-tertiary">
                      {executeMutation.data
                        ? t('s4m.skills.31', {
                            time:
                              formatMoment(
                                new Date(currentResult.timestamp),
                                currentAppLocale(),
                                'time',
                              ) ?? '',
                          })
                        : t('s4m.skills.30')}
                    </span>
                    <Button
                      variant="ghost"
                      onClick={() => void handleCopy(currentResult.rawOutput)}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-status-success-text me-1" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 me-1" />
                      )}
                      {copied
                        ? t('s4m.skills.32')
                        : copyFailed
                          ? t('s4m.skills.33')
                          : t('s4m.skills.34')}
                    </Button>
                  </div>
                </div>
              )}

              {/* Tab 2: Tickets Decomposed */}
              {activeTab === 'tickets' && currentResult.tickets && (
                <div className="space-y-3">
                  {currentResult.tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono text-xs font-bold text-indigo-300">
                            {ticket.id}
                          </span>
                          <h4 className="text-xs font-bold text-strong">{ticket.title}</h4>
                        </div>
                        <Badge tone={ticket.priority === 'P0' ? 'danger' : 'warning'}>
                          {ticket.priority}
                        </Badge>
                      </div>

                      <p className="text-xs text-secondary leading-relaxed">{ticket.description}</p>

                      <div className="space-y-1 text-11 text-tertiary">
                        <div className="font-semibold text-secondary">{t('s4m.skills.13')}</div>
                        <ul className="list-disc ps-4 space-y-0.5 font-mono text-10 text-status-info-text">
                          {ticket.filesAffected.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg bg-neutral-100 dark:bg-black/40 p-2 text-10 font-mono text-status-success-text border border-neutral-200 dark:border-white/5 flex items-center justify-between">
                        <span>{t('s4m.skills.35', { recipe: ticket.testRecipe })}</span>
                        <IconButton
                          label={t('s4m.skills.14')}
                          size="sm"
                          variant="bare"
                          onClick={() => void handleCopy(ticket.testRecipe)}
                          className="hover:text-strong"
                        >
                          <Copy className="h-3 w-3" />
                        </IconButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 3: Code Review Audit */}
              {activeTab === 'audit' && (
                <div className="space-y-3">
                  {(() => {
                    const violations =
                      currentResult.ruleViolations ?? auditCodeAgainstAgentsRules(context, filepath)
                    // A violation carries the engine's English words. Word it here from its rule id,
                    // in the reader's language, and keep the engine's text as the fallback for a
                    // rule this build does not know - the same shape the import refusals use.
                    const ruleCopy = (id: number) => {
                      switch (id) {
                        case 1:
                          return {
                            name: t('s4m.skills.rule1.name'),
                            message: t('s4m.skills.rule1.message'),
                            remedy: t('s4m.skills.rule1.remedy'),
                          }
                        case 2:
                          return {
                            name: t('s4m.skills.rule2.name'),
                            message: t('s4m.skills.rule2.message'),
                            remedy: t('s4m.skills.rule2.remedy'),
                          }
                        case 7:
                          return {
                            name: t('s4m.skills.rule7.name'),
                            message: t('s4m.skills.rule7.message'),
                            remedy: t('s4m.skills.rule7.remedy'),
                          }
                        case 11:
                          return {
                            name: t('s4m.skills.rule11.name'),
                            message: t('s4m.skills.rule11.message'),
                            remedy: t('s4m.skills.rule11.remedy'),
                          }
                        default:
                          return null
                      }
                    }
                    return violations.length === 0 ? (
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-2">
                        <ShieldCheck className="h-8 w-8 text-status-success-text mx-auto" />
                        <h4 className="text-sm font-bold text-strong">{t('s4m.skills.15')}</h4>
                        <p className="text-xs text-secondary max-w-md mx-auto">
                          {t('s4m.skills.47')}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-danger-text text-xs font-bold">
                          <AlertTriangle className="h-4 w-4" />
                          <span>{t('s4m.skills.48', { n: violations.length ?? 0 })}</span>
                        </div>
                        {violations.map((v, i) => {
                          const copy = ruleCopy(v.ruleId)
                          return (
                            <div
                              key={i}
                              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 space-y-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-danger-text">
                                  {t('s4m.skills.rule.header', {
                                    id: v.ruleId,
                                    name: copy ? copy.name : v.ruleName,
                                  })}
                                </span>
                                <Badge tone="danger">
                                  {t('s4m.skills.rule.line', { line: v.line ?? '?' })}
                                </Badge>
                              </div>
                              <p className="text-secondary">{copy ? copy.message : v.message}</p>
                              <div className="rounded bg-neutral-100 dark:bg-black/40 p-2 text-11 font-mono text-status-success-text border border-neutral-200 dark:border-white/5">
                                <strong>{t('s4m.skills.16')}</strong>{' '}
                                {copy ? copy.remedy : v.remedy}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* Tab 4: FSRS Deliberate Practice Cards */}
              {activeTab === 'cards' && currentResult.generatedCards && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-xs text-secondary font-semibold">
                      {t('s4m.skills.46', { n: currentResult.generatedCards.length ?? 0 })}
                    </span>
                    <Button
                      variant="primary"
                      onClick={() => saveCardsMutation.mutate(currentResult.generatedCards!)}
                      disabled={saveCardsMutation.isPending}
                    >
                      <BookOpen className="h-3.5 w-3.5 me-1.5" />
                      {saveCardsMutation.isPending ? t('s4m.skills.36') : t('s4m.skills.37')}
                    </Button>
                  </div>

                  {currentResult.generatedCards.map((card, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/30 p-4 space-y-2"
                    >
                      <div className="text-xs font-semibold text-secondary">
                        <span className="text-10 text-indigo-400 font-mono uppercase block">
                          {t('s4m.skills.17')}
                        </span>
                        <MathText text={card.front} />
                      </div>
                      <div className="text-xs text-secondary border-t border-neutral-200 dark:border-white/5 pt-2">
                        <span className="text-10 text-status-success-text font-mono uppercase block">
                          {t('s4m.skills.18')}
                        </span>
                        <MathText text={card.back} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 5: Raw SKILL.md Specification */}
              {activeTab === 'skillmd' && (
                <div className="space-y-3">
                  <pre className="max-h-[400px] overflow-y-auto rounded-xl bg-neutral-100 dark:bg-black/40 p-4 font-mono text-11 text-secondary whitespace-pre-wrap leading-relaxed border border-neutral-200 dark:border-white/5">
                    {renderSkillMarkdown(activeSkill)}
                  </pre>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => void handleCopy(renderSkillMarkdown(activeSkill))}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-status-success-text me-1" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 me-1" />
                      )}
                      {copied
                        ? t('s4m.skills.32')
                        : copyFailed
                          ? t('s4m.skills.33')
                          : t('s4m.skills.38')}
                    </Button>
                    <Button variant="primary" onClick={handleDownloadSkillMd}>
                      <Download className="h-3.5 w-3.5 me-1" />
                      {t('s4m.skills.19')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </MotionSurface>
  )
}
