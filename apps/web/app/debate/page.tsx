'use client'

import React from 'react'

/**
 * Dialectic Debate Arena & Protégé Peer.
 *
 * - Pick a case from the built-in library (works offline, no AI provider needed).
 * - Flag the fallacy planted in a chosen turn — graded on the server against that
 *   turn's own answer key (Bloom level 6: evaluation).
 * - Write a closing ruling: a rule-based check scores it and the ruling is stored;
 *   the first substantive ruling per debate earns XP.
 * - Teach Alex (Protégé effect, Chase et al. 2009): Alex reacts to what your
 *   explanation actually covers instead of pretending to understand.
 * - No raw fetch: uses apiGet/apiSend from @/lib/transport.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { Award, CheckCircle2, Gavel, Scale, Sparkles, User, XCircle } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { canSubmitVerdict, verdictBody } from '@/lib/debate-verdict'
import {
  SocraticDialecticStudio,
  protegeReplyText,
  verdictFeedback,
} from '@/components/SocraticDialecticStudio'
import type { ProtegeReplyCode, VerdictFeedbackCode } from '@learning-hub/core/dialectic'
import {
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  SelectField,
  Skeleton,
  TextArea,
  TextField,
} from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './debate-lane-catalogs'

type FallacyKey =
  | 'straw_man'
  | 'ad_hominem'
  | 'false_dichotomy'
  | 'circular_reasoning'
  | 'appeal_to_authority'
  | 'slippery_slope'

interface Turn {
  id: string
  speaker: 'thesis_agent' | 'antithesis_agent' | 'human_judge'
  speakerName: string
  argumentText: string
}

interface Debate {
  id: number
  topic: string
  thesisAgentRole: string
  antithesisAgentRole: string
  transcript: Turn[]
  learnerVerdict: string | null
  learnerScore: number | null
}

interface CaseMeta {
  slug: string
  coreConcepts: string[]
  protegeConcept: string
  protegeQuestion: string
}

interface ListResponse {
  debates: Debate[]
  cases: Array<{ slug: string; topic: string; domain: string }>
  fallacyCatalog: Record<FallacyKey, { label: string; description: string }>
}

interface DetailResponse {
  debate: Debate
  case: CaseMeta | null
  fallacyCatalog: Record<FallacyKey, { label: string; description: string }>
}

interface VerdictResponse {
  debate: Debate
  assessment: {
    score: number
    feedback: string
    // Added by the server with the prose, so the reader's language can phrase it.
    feedbackCodes?: VerdictFeedbackCode[]
    missingConcepts?: string[]
  }
  xpAwarded: number
}

interface ProtegeReply {
  reply: string
  understood: boolean
  missingConcepts: string[]
  replyCode?: ProtegeReplyCode
  replyConcept?: string
}

const FALLACIES: FallacyKey[] = [
  'false_dichotomy',
  'ad_hominem',
  'straw_man',
  'circular_reasoning',
  'slippery_slope',
  'appeal_to_authority',
]

const errorText = (e: unknown) => writeFailureText(e, 'failure.what.change')

export default function DebateArenaPage() {
  const queryClient = useQueryClient()
  const tr = useAppTranslator().t
  const [viewMode, setViewMode] = useState<'studio' | 'classic'>('studio')
  const [tab, setTab] = useState<'arena' | 'protege'>('arena')
  const [debateId, setDebateId] = useState<number | null>(null)
  const [caseSlug, setCaseSlug] = useState('')
  const [turnId, setTurnId] = useState<string>('')
  const [flagResult, setFlagResult] = useState<{ correct: boolean; explanation: string } | null>(
    null,
  )
  const [verdict, setVerdict] = useState('')
  const [explanation, setExplanation] = useState('')
  const [newSpeaker, setNewSpeaker] = useState<Turn['speaker']>('human_judge')
  const [newSpeakerName, setNewSpeakerName] = useState('')
  const [newTurnText, setNewTurnText] = useState('')

  const list = useQuery<ListResponse>({
    queryKey: ['dialectic-debates'],
    queryFn: () => apiGet<ListResponse>('/api/dialectic/arena'),
  })

  // Resume the most recent debate on first load.
  useEffect(() => {
    if (debateId === null && list.data?.debates[0]) setDebateId(list.data.debates[0].id)
    if (!caseSlug && list.data?.cases[0]) setCaseSlug(list.data.cases[0].slug)
  }, [list.data, debateId, caseSlug])

  const detail = useQuery<DetailResponse>({
    queryKey: ['dialectic-debate', debateId],
    queryFn: () => apiGet<DetailResponse>('/api/dialectic/arena', { id: debateId ?? undefined }),
    enabled: debateId !== null,
  })
  const debate = detail.data?.debate
  const caseMeta = detail.data?.case ?? null
  const catalog = detail.data?.fallacyCatalog ?? list.data?.fallacyCatalog
  // The server catalog speaks English only; the reader's language wins, the server label is the
  // fallback for a key the lane does not carry, and the raw key is the last resort (DBA-104 rule 2).
  const fallacyLabel = (f: FallacyKey): string => {
    const local = {
      false_dichotomy: tr('debate.fallacy.false_dichotomy'),
      ad_hominem: tr('debate.fallacy.ad_hominem'),
      straw_man: tr('debate.fallacy.straw_man'),
      circular_reasoning: tr('debate.fallacy.circular_reasoning'),
      slippery_slope: tr('debate.fallacy.slippery_slope'),
      appeal_to_authority: tr('debate.fallacy.appeal_to_authority'),
    }[f]
    return local.startsWith('debate.fallacy.') ? (catalog?.[f]?.label ?? f) : local
  }

  const startCase = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.debate'),
    mutationFn: (slug: string) =>
      apiSend<{ debate: Debate }>('/api/dialectic/arena', 'POST', { action: 'start_case', slug }),
    onSuccess: (res) => {
      setDebateId(res.debate.id)
      void queryClient.invalidateQueries({ queryKey: ['dialectic-debates'] })
    },
  })

  const flag = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.debate'),
    mutationFn: (fallacy: FallacyKey) =>
      apiSend<{ correct: boolean; explanation: string }>('/api/dialectic/arena', 'POST', {
        action: 'evaluate_fallacy',
        id: debateId,
        turnId,
        fallacy,
      }),
    onSuccess: (res) => setFlagResult(res),
  })

  const submitVerdict = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.debate'),
    mutationFn: (text: string) =>
      apiSend<VerdictResponse>('/api/dialectic/arena', 'POST', verdictBody(debateId, text)),
    onSuccess: (res) => {
      queryClient.setQueryData<DetailResponse>(['dialectic-debate', debateId], (old) =>
        old ? { ...old, debate: res.debate } : old,
      )
    },
  })

  // Grow a stored debate by one validated turn (DIA-106 / DIA-504). The turn is
  // trimmed, its id is unique in the transcript, and the ruling survives.
  const appendTurn = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.debate'),
    mutationFn: () =>
      apiSend<{ debate: Debate }>('/api/dialectic/arena', 'POST', {
        action: 'append_turn',
        id: debateId,
        turn: {
          id: `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker: newSpeaker,
          speakerName: newSpeakerName.trim() || tr('debate.extend.learner'),
          argumentText: newTurnText.trim(),
          fallaciesFlagged: [],
          timestamp: new Date().toISOString(),
        },
      }),
    onSuccess: (res) => {
      queryClient.setQueryData<DetailResponse>(['dialectic-debate', debateId], (old) =>
        old ? { ...old, debate: res.debate } : old,
      )
      setNewTurnText('')
    },
  })

  const protege = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.debate'),
    mutationFn: () =>
      apiSend<ProtegeReply>('/api/dialectic/arena', 'POST', {
        action: 'protege_explain',
        slug: caseMeta?.slug,
        explanation: explanation.trim(),
      }),
  })

  // GSAP moment: the page's two top-level blocks (header + active view) rise
  // in with a capped stagger (SSR-safe; reduced-motion keeps the static page).
  const pageRef = useGsapReveal()

  // A different debate opened → reset the per-debate UI (only on id change).
  const openedId = debate?.id
  const firstTurnId = debate?.transcript[0]?.id ?? ''
  const resetProtege = protege.reset
  const resetVerdict = submitVerdict.reset
  useEffect(() => {
    setTurnId(firstTurnId)
    setFlagResult(null)
    setVerdict('')
    setExplanation('')
    setNewTurnText('')
    appendTurn.reset()
    resetProtege()
    resetVerdict()
  }, [openedId, firstTurnId, resetProtege, resetVerdict])

  const casePicker = (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <SelectField
        label={tr('debate.case.label')}
        className="flex-1"
        value={caseSlug}
        onChange={(e) => setCaseSlug(e.target.value)}
      >
        {(list.data?.cases ?? []).map((c) => (
          <option key={c.slug} value={c.slug}>
            {tr('debate.case.option', { topic: c.topic, domain: c.domain })}
          </option>
        ))}
      </SelectField>
      <Button
        variant={debate ? 'ghost' : 'primary'}
        loading={startCase.isPending}
        disabled={!caseSlug}
        onClick={() => startCase.mutate(caseSlug)}
      >
        {debate ? tr('debate.case.startNew') : tr('debate.case.open')}
      </Button>
    </div>
  )

  return (
    <div ref={pageRef} className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={tr('debate.page.title')}
        subtitle={tr('debate.page.subtitle')}
        icon={<Gavel className="h-5 w-5" />}
        actions={
          <Button
            variant="ghost"
            onClick={() => setViewMode((m) => (m === 'studio' ? 'classic' : 'studio'))}
          >
            <Sparkles className="h-4 w-4 me-1 text-indigo-400" />
            {viewMode === 'studio' ? tr('debate.mode.classic') : tr('debate.mode.studio')}
          </Button>
        }
      />

      {viewMode === 'studio' ? (
        <SocraticDialecticStudio
          initialCaseSlug={caseSlug || 'ai-alignment-orthogonality'}
          onSaveVerdict={(_slug, verdictText) => {
            setVerdict(verdictText)
            if (debateId) {
              submitVerdict.mutate(verdictText)
            }
          }}
        />
      ) : list.isLoading ? (
        <Skeleton className="h-64" />
      ) : list.isError ? (
        <Callout tone="danger" title={tr('debate.arena.loadFailed')}>
          <Button variant="ghost" onClick={() => void list.refetch()}>
            {tr('debate.arena.retry')}
          </Button>
        </Callout>
      ) : (
        <>
          <Panel>{casePicker}</Panel>
          {startCase.isError ? (
            <Callout tone="danger" title={tr('debate.case.openFailed')}>
              {errorText(startCase.error)}
            </Callout>
          ) : null}

          {!debate ? (
            detail.isLoading ? (
              <Skeleton className="h-48" />
            ) : detail.isError ? (
              // A failed read is not an empty arena: without this the page told the person their
              // case had nothing in it and offered nothing to do about it.
              <LocalizedLoadFailure
                error={detail.error}
                what={tr('failure.what.debate')}
                onRetry={() => void detail.refetch()}
              />
            ) : (
              <EmptyState icon={<Scale className="h-6 w-6" />} title={tr('debate.case.noneTitle')}>
                {tr('debate.case.noneBody')}
              </EmptyState>
            )
          ) : (
            <>
              <Tabs
                label={tr('debate.tabs.label')}
                value={tab}
                onChange={setTab}
                items={[
                  {
                    key: 'arena',
                    label: tr('debate.tabs.courtroom'),
                    icon: <Gavel className="h-4 w-4" />,
                  },
                  {
                    key: 'protege',
                    label: tr('debate.tabs.protege'),
                    icon: <User className="h-4 w-4" />,
                  },
                ]}
              />

              {tab === 'arena' ? (
                <div className="space-y-6">
                  <Panel title={debate.topic}>
                    <div className="space-y-3">
                      {debate.transcript.map((t, i) => {
                        const thesis = t.speaker === 'thesis_agent'
                        return (
                          <div
                            key={t.id}
                            className={`space-y-1 rounded-xl border p-3 ${
                              thesis
                                ? 'border-sky-500/30 bg-sky-500/5'
                                : 'border-indigo-500/30 bg-indigo-500/5'
                            }`}
                          >
                            <div className="text-xs font-semibold text-tertiary">
                              {tr('debate.turn.heading', { n: i + 1, speaker: t.speakerName })}
                            </div>
                            <p className="text-sm leading-relaxed">{t.argumentText}</p>
                          </div>
                        )
                      })}
                    </div>
                  </Panel>

                  <Panel title={tr('debate.extend.title')}>
                    <p className="text-xs text-secondary">{tr('debate.extend.help')}</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <SelectField
                        label={tr('debate.extend.speaker')}
                        value={newSpeaker}
                        onChange={(e) => setNewSpeaker(e.target.value as Turn['speaker'])}
                      >
                        <option value="human_judge">{tr('debate.extend.you')}</option>
                        <option value="thesis_agent">{debate.thesisAgentRole}</option>
                        <option value="antithesis_agent">{debate.antithesisAgentRole}</option>
                      </SelectField>
                      <TextField
                        label={tr('debate.extend.speakerName')}
                        value={newSpeakerName}
                        maxLength={80}
                        onChange={(e) => setNewSpeakerName(e.target.value)}
                      />
                    </div>
                    <TextArea
                      label={tr('debate.extend.turn')}
                      hint={tr('debate.extend.turnHint')}
                      value={newTurnText}
                      maxLength={4000}
                      onChange={(e) => setNewTurnText(e.target.value)}
                    />
                    <Button
                      loading={appendTurn.isPending}
                      disabled={newTurnText.trim().length === 0}
                      onClick={() => appendTurn.mutate()}
                    >
                      {tr('debate.extend.add')}
                    </Button>
                    {appendTurn.isError ? (
                      <Callout tone="danger" title={tr('debate.extend.failed')}>
                        {errorText(appendTurn.error)}
                      </Callout>
                    ) : null}
                  </Panel>

                  <Panel title={tr('debate.flag.title')}>
                    <SelectField
                      label={tr('debate.flag.which')}
                      value={turnId}
                      onChange={(e) => {
                        setTurnId(e.target.value)
                        setFlagResult(null)
                      }}
                    >
                      {debate.transcript.map((t, i) => (
                        <option key={t.id} value={t.id}>
                          {tr('debate.turn.option', { n: i + 1, speaker: t.speakerName })}
                        </option>
                      ))}
                    </SelectField>
                    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                      {FALLACIES.map((f) => (
                        // Answer chips wrap (long labels); action buttons stay nowrap on mobile.
                        <button
                          type="button"
                          key={f}
                          disabled={!turnId || flag.isPending}
                          onClick={() => flag.mutate(f)}
                          className="min-h-[44px] rounded-xl border border-neutral-200 px-3 py-2 text-start text-sm font-medium transition hover:border-indigo-500 disabled:opacity-50 dark:border-(--hub-border)"
                        >
                          {fallacyLabel(f)}
                        </button>
                      ))}
                    </div>
                    {flag.isError ? (
                      <Callout tone="danger" title={tr('debate.flag.failed')}>
                        {errorText(flag.error)}
                      </Callout>
                    ) : null}
                    {flagResult ? (
                      <div
                        role="status"
                        className={`flex items-start gap-2 rounded-xl p-3 text-sm ${
                          flagResult.correct
                            ? 'bg-emerald-600/10 text-status-success-text dark:text-status-success-text'
                            : 'bg-amber-500/10 text-status-warning-text dark:text-status-warning-text'
                        }`}
                      >
                        {flagResult.correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        )}
                        <span>{flagResult.explanation}</span>
                      </div>
                    ) : null}
                  </Panel>

                  <Panel title={tr('debate.ruling.title')}>
                    {debate.learnerVerdict && !submitVerdict.data ? (
                      <Callout
                        tone="neutral"
                        title={tr('debate.ruling.onRecord', { score: debate.learnerScore ?? 0 })}
                      >
                        <p className="italic">“{debate.learnerVerdict}”</p>
                      </Callout>
                    ) : null}
                    <TextArea
                      label={tr('debate.ruling.synthesis')}
                      hint={tr('debate.ruling.hint')}
                      value={verdict}
                      maxLength={5000}
                      onChange={(e) => setVerdict(e.target.value)}
                    />
                    <Button
                      icon={<Award className="h-4 w-4" />}
                      loading={submitVerdict.isPending}
                      disabled={!canSubmitVerdict(verdict)}
                      onClick={() => submitVerdict.mutate(verdict)}
                    >
                      {debate.learnerVerdict
                        ? tr('debate.ruling.revise')
                        : tr('debate.ruling.submit')}
                    </Button>
                    {submitVerdict.isError ? (
                      <Callout tone="danger" title={tr('debate.ruling.failed')}>
                        {errorText(submitVerdict.error)}
                      </Callout>
                    ) : null}
                    {submitVerdict.data ? (
                      <Callout
                        tone={submitVerdict.data.assessment.score >= 40 ? 'success' : 'warning'}
                        title={
                          submitVerdict.data.xpAwarded > 0
                            ? tr('debate.ruling.scoreWithXp', {
                                score: submitVerdict.data.assessment.score,
                                xp: submitVerdict.data.xpAwarded,
                              })
                            : tr('debate.ruling.score', {
                                score: submitVerdict.data.assessment.score,
                              })
                        }
                      >
                        {submitVerdict.data.assessment.feedbackCodes
                          ? verdictFeedback(tr, {
                              feedbackCodes: submitVerdict.data.assessment.feedbackCodes,
                              missingConcepts: submitVerdict.data.assessment.missingConcepts ?? [],
                            })
                          : submitVerdict.data.assessment.feedback}
                      </Callout>
                    ) : null}
                  </Panel>
                </div>
              ) : !caseMeta ? (
                <EmptyState
                  icon={<User className="h-6 w-6" />}
                  title={tr('debate.protege.noneTitle')}
                >
                  {tr('debate.protege.noneBody')}
                </EmptyState>
              ) : (
                <Panel title={tr('debate.protege.title')}>
                  <p className="rounded-xl bg-indigo-500/10 p-3 text-sm">
                    “{caseMeta.protegeQuestion}”
                  </p>
                  <TextArea
                    label={tr('debate.protege.explanation')}
                    hint={tr('debate.protege.hint')}
                    value={explanation}
                    maxLength={5000}
                    onChange={(e) => setExplanation(e.target.value)}
                  />
                  <Button
                    loading={protege.isPending}
                    disabled={!explanation.trim()}
                    onClick={() => protege.mutate()}
                  >
                    {tr('debate.protege.explain')}
                  </Button>
                  {protege.isError ? (
                    <Callout tone="danger" title={tr('debate.protege.failed')}>
                      {errorText(protege.error)}
                    </Callout>
                  ) : null}
                  {protege.data ? (
                    <Callout
                      tone={protege.data.understood ? 'success' : 'accent'}
                      title={tr('debate.protege.says')}
                    >
                      {protege.data.replyCode
                        ? protegeReplyText(
                            tr,
                            {
                              replyCode: protege.data.replyCode,
                              replyConcept: protege.data.replyConcept,
                            },
                            caseMeta.protegeConcept,
                          )
                        : protege.data.reply}
                      <span className="mt-1 block text-xs opacity-75">
                        {tr('debate.protege.ruleBased')}
                      </span>
                    </Callout>
                  ) : null}
                </Panel>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
