'use client'

/**
 * Embodied Learning & Gesture Studio: an embodied-cognition practice loop.
 * Loads canonical scenarios, lets the learner evaluate gesture plans, probe
 * gesture-speech mismatch, validate concreteness-fading ladders and score
 * enactment sessions. All logic lives in @learning-hub/core/embodied-learning.
 */
import { formatAppPercent } from '@/lib/format'
import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Hand, Activity, Layers, Footprints } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { readEmbodiedDraft, writeEmbodiedDraft } from '@/lib/embodied-draft'
import { Badge, Button, Callout, Panel, StatCard, TextArea, TextField } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { LoadFailure } from '@/ui/LoadFailure'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface GestureSpec {
  element: string
  channel: string
  gestureDescription: string
  verbalAnchor: string
  rationale: string
}

interface Scenario {
  id: string
  title: string
  domain: string
  concept: string
  whyEmbodied: string
  gesturePlan: GestureSpec[]
  ladder: { concept: string; rungs: { modality: string; activity: string; bridgePrompt: string }[] }
  tracingExercise: string
  enactmentTask: { verbalVersion: string; enactedVersion: string; domain: string }
  reflectionPrompts: string[]
  citations: string[]
}

interface LibraryResponse {
  scenarios: Scenario[]
  phases: string[]
}

interface PlanReport {
  coveredElements: string[]
  missingElements: string[]
  channels: string[]
  advice: string[]
}

interface MismatchReport {
  alignedCount: number
  mismatchCount: number
  mismatchRate: number
  transitional: boolean
  coaching: string[]
}

interface LadderReport {
  valid: boolean
  problems: string[]
}

interface EnactmentReport {
  enactedRecall: number
  verbalRecall: number
  enactmentAdvantage: number
  interpretation: string
}

export function EmbodiedLearningStudio() {
  const { t } = useAppTranslator()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['embodied-learning'],
    queryFn: () => apiGet<LibraryResponse>('/api/embodied-learning'),
  })
  type StudioTab = 'scenarios' | 'ground' | 'gesture' | 'mismatch' | 'fade' | 'enact'
  const [tab, setTab] = useState<StudioTab>('scenarios')
  const [scenario, setScenario] = useState<Scenario | null>(null)

  // Gesture plan evaluation state
  const [elementsText, setElementsText] = useState('')
  const [planReport, setPlanReport] = useState<PlanReport | null>(null)

  // Mismatch state
  const [mismatchText, setMismatchText] = useState('')
  const [mismatchReport, setMismatchReport] = useState<MismatchReport | null>(null)

  // Enactment state
  const [enactedHits, setEnactedHits] = useState('0')
  const [enactedTotal, setEnactedTotal] = useState('0')
  const [verbalHits, setVerbalHits] = useState('0')
  const [verbalTotal, setVerbalTotal] = useState('0')
  const [enactmentReport, setEnactmentReport] = useState<EnactmentReport | null>(null)

  // The route is stateless, so the draft lives on the device: the reader comes back to the scenario,
  // the text and the reports they already have instead of starting over.
  const hydrated = useRef(false)
  useEffect(() => {
    const draft = readEmbodiedDraft()
    if (draft) {
      setScenario(draft.scenario as Scenario | null)
      setTab(draft.tab)
      setElementsText(draft.elementsText)
      setPlanReport(draft.planReport as PlanReport | null)
      setMismatchText(draft.mismatchText)
      setMismatchReport(draft.mismatchReport as MismatchReport | null)
      setEnactedHits(draft.enactedHits)
      setEnactedTotal(draft.enactedTotal)
      setVerbalHits(draft.verbalHits)
      setVerbalTotal(draft.verbalTotal)
      setEnactmentReport(draft.enactmentReport as EnactmentReport | null)
    }
    hydrated.current = true
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    writeEmbodiedDraft({
      scenario,
      tab,
      elementsText,
      planReport,
      mismatchText,
      mismatchReport,
      enactedHits,
      enactedTotal,
      verbalHits,
      verbalTotal,
      enactmentReport,
    })
  }, [
    scenario,
    tab,
    elementsText,
    planReport,
    mismatchText,
    mismatchReport,
    enactedHits,
    enactedTotal,
    verbalHits,
    verbalTotal,
    enactmentReport,
  ])

  async function loadScenario(id: string) {
    let res: { scenario: Scenario }
    try {
      res = await apiSend<{ scenario: Scenario }>('/api/embodied-learning', 'POST', {
        action: 'scenario',
        id,
      })
    } catch (err) {
      reportWriteFailure(err, t('s4m.embodiedlearning.36'))
      return
    }
    setScenario(res.scenario)
    setElementsText(res.scenario.gesturePlan.map((g) => g.element).join('\n'))
    setTab('ground')
  }

  async function runPlanEvaluation() {
    if (!scenario) return
    const coreElements = elementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    let report: PlanReport
    try {
      report = await apiSend<PlanReport>('/api/embodied-learning', 'POST', {
        action: 'evaluate-plan',
        plan: scenario.gesturePlan,
        coreElements,
      })
    } catch (err) {
      reportWriteFailure(err, t('s4m.embodiedlearning.37'))
      return
    }
    setPlanReport(report)
  }

  async function runMismatch() {
    const samples = mismatchText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [speechClaim, gestureClaim] = line.split('|').map((s) => s.trim())
        return { speechClaim: speechClaim ?? '', gestureClaim: gestureClaim ?? '' }
      })
      .filter((s) => s.speechClaim.length > 0 && s.gestureClaim.length > 0)
    let report: MismatchReport
    try {
      report = await apiSend<MismatchReport>('/api/embodied-learning', 'POST', {
        action: 'analyze-mismatch',
        samples,
      })
    } catch (err) {
      reportWriteFailure(err, t('s4m.embodiedlearning.38'))
      return
    }
    setMismatchReport(report)
  }

  async function runLadderCheck() {
    if (!scenario) return
    await apiSend<LadderReport>('/api/embodied-learning', 'POST', {
      action: 'validate-ladder',
      ladder: scenario.ladder,
    })
  }

  async function runEnactment() {
    const enactedCount = Number(enactedTotal) || 0
    const verbalCount = Number(verbalTotal) || 0
    const report = await apiSend<EnactmentReport>('/api/embodied-learning', 'POST', {
      action: 'score-enactment',
      session: {
        taskCount: enactedCount + verbalCount || 1,
        enactedCount,
        recallHitsEnacted: Number(enactedHits) || 0,
        recallHitsVerbal: Number(verbalHits) || 0,
        verbalCount,
      },
    })
    setEnactmentReport(report)
  }

  if (isLoading)
    return <p className="text-sm text-neutral-500">{t('s4m.embodiedlearning.loading')}</p>
  // Only `isLoading` was handled, so a failed read fell through to the tabs with `data` undefined
  // and every list rendered empty - a studio with no scenarios rather than a read that did not
  // happen (#5663).
  if (isError) {
    return <LoadFailure error={error} what="failure.what.this" onRetry={() => void refetch()} />
  }

  return (
    <div className="space-y-4">
      <Tabs
        label={t('s4m.embodiedlearning.01')}
        value={tab}
        onChange={setTab}
        items={(
          [
            { key: 'scenarios', label: t('s4m.embodiedlearning.39') },
            { key: 'ground', label: t('s4m.embodiedlearning.40') },
            { key: 'gesture', label: t('s4m.embodiedlearning.41') },
            { key: 'mismatch', label: t('s4m.embodiedlearning.42') },
            { key: 'fade', label: t('s4m.embodiedlearning.43') },
            { key: 'enact', label: t('s4m.embodiedlearning.44') },
          ] as const
        ).filter((item) => item.key === 'scenarios' || scenario !== null)}
      />

      {tab === 'scenarios' && (
        <Panel>
          <div className="space-y-3">
            <p className="text-sm text-neutral-600">{t('s4m.embodiedlearning.32')}</p>
            <ul className="space-y-2">
              {(data?.scenarios ?? []).map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{s.title}</p>
                    <p className="text-xs text-neutral-500">{s.concept}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{s.domain}</Badge>
                    <Button variant="secondary" onClick={() => void loadScenario(s.id)}>
                      {t('s4m.embodiedlearning.02')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      )}

      {tab === 'ground' && scenario && (
        <Panel>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t('s4m.embodiedlearning.03')}</h3>
            <Callout tone="accent">{scenario.whyEmbodied}</Callout>
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.04')}
              </p>
              <p className="text-sm text-neutral-700">{scenario.tracingExercise}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.05')}
              </p>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.04')}
              </p>
              <p className="text-sm text-neutral-700">{scenario.tracingExercise}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.05')}
              </p>
              <ul className="list-disc ps-5 text-xs text-neutral-500">
                {scenario.citations.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
            <Button variant="primary" onClick={() => setTab('gesture')}>
              {t('s4m.embodiedlearning.06')}
            </Button>
          </div>
        </Panel>
      )}

      {tab === 'gesture' && scenario && (
        <Panel>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t('s4m.embodiedlearning.07')}</h3>
            <ul className="space-y-2">
              {scenario.gesturePlan.map((g) => (
                <li key={g.element} className="rounded-lg border border-neutral-200 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{g.element}</p>
                    <Badge tone="accent">{g.channel}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-neutral-700">{g.gestureDescription}</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {t('s4m.embodiedlearning.34', { anchor: g.verbalAnchor })}
                  </p>
                </li>
              ))}
            </ul>
            <TextArea
              label={t('s4m.embodiedlearning.08')}
              value={elementsText}
              onChange={(e) => setElementsText(e.target.value)}
              rows={4}
              placeholder={t('s4m.embodiedlearning.09')}
            />
            <Button variant="primary" onClick={() => void runPlanEvaluation()}>
              {t('s4m.embodiedlearning.10')}
            </Button>
            {planReport && (
              <Callout tone={planReport.missingElements.length === 0 ? 'success' : 'warning'}>
                <ul className="list-disc ps-5 text-sm">
                  {planReport.advice.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </Callout>
            )}
          </div>
        </Panel>
      )}

      {tab === 'mismatch' && scenario && (
        <Panel>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t('s4m.embodiedlearning.11')}</h3>
            <p className="text-sm text-neutral-600">
              {t('s4m.embodiedlearning.gestureInstruction')}
            </p>
            <p className="text-sm text-neutral-600">{t('s4m.embodiedlearning.33')}</p>
            <TextArea
              label={t('s4m.embodiedlearning.12')}
              value={mismatchText}
              onChange={(e) => setMismatchText(e.target.value)}
              rows={5}
              placeholder={
                'the slope is positive | hand tilts down\nsix eighths fit | six eighths fit'
              }
            />
            <Button variant="primary" onClick={() => void runMismatch()}>
              {t('s4m.embodiedlearning.13')}
            </Button>
            {mismatchReport && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <StatCard
                    label={t('s4m.embodiedlearning.14')}
                    value={mismatchReport.alignedCount}
                    icon={<Hand className="h-4 w-4" />}
                  />
                  <StatCard
                    label={t('s4m.embodiedlearning.15')}
                    value={mismatchReport.mismatchCount}
                    icon={<Activity className="h-4 w-4" />}
                  />
                  <StatCard
                    label={t('s4m.embodiedlearning.16')}
                    value={`${formatAppPercent(mismatchReport.mismatchRate)}`}
                    icon={<Layers className="h-4 w-4" />}
                  />
                </div>
                <Callout tone={mismatchReport.transitional ? 'accent' : 'neutral'}>
                  {mismatchReport.transitional && (
                    <Badge tone="accent">{t('s4m.embodiedlearning.17')}</Badge>
                  )}
                  <ul className="mt-1 list-disc ps-5 text-sm">
                    {mismatchReport.coaching.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </Callout>
              </div>
            )}
          </div>
        </Panel>
      )}

      {tab === 'fade' && scenario && (
        <Panel>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t('s4m.embodiedlearning.18')}</h3>
            <ol className="space-y-2">
              {scenario.ladder.rungs.map((rung, i) => (
                <li key={i} className="rounded-lg border border-neutral-200 p-3">
                  <div className="flex items-center gap-2">
                    <Badge tone={rung.modality === 'symbolic' ? 'accent' : 'neutral'}>
                      {rung.modality}
                    </Badge>
                    <p className="text-sm font-medium">Rung {i + 1}</p>
                  </div>
                  <p className="mt-1 text-sm text-neutral-700">{rung.activity}</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {t('s4m.embodiedlearning.35', { prompt: rung.bridgePrompt })}
                  </p>
                </li>
              ))}
            </ol>
            <Button variant="secondary" onClick={() => void runLadderCheck()}>
              {t('s4m.embodiedlearning.19')}
            </Button>
          </div>
        </Panel>
      )}

      {tab === 'enact' && scenario && (
        <Panel>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t('s4m.embodiedlearning.20')}</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <Callout tone="neutral">
                <p className="text-xs font-medium uppercase">{t('s4m.embodiedlearning.21')}</p>
                <p className="text-sm">{scenario.enactmentTask.verbalVersion}</p>
              </Callout>
              <Callout tone="accent">
                <p className="text-xs font-medium uppercase">{t('s4m.embodiedlearning.22')}</p>
                <p className="text-sm">{scenario.enactmentTask.enactedVersion}</p>
              </Callout>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <TextField
                label={t('s4m.embodiedlearning.23')}
                value={enactedTotal}
                onChange={(e) => setEnactedTotal(e.target.value)}
              />
              <TextField
                label={t('s4m.embodiedlearning.24')}
                value={enactedHits}
                onChange={(e) => setEnactedHits(e.target.value)}
              />
              <TextField
                label={t('s4m.embodiedlearning.25')}
                value={verbalTotal}
                onChange={(e) => setVerbalTotal(e.target.value)}
              />
              <TextField
                label={t('s4m.embodiedlearning.26')}
                value={verbalHits}
                onChange={(e) => setVerbalHits(e.target.value)}
              />
            </div>
            <Button variant="primary" onClick={() => void runEnactment()}>
              {t('s4m.embodiedlearning.27')}
            </Button>
            {enactmentReport && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <StatCard
                    label={t('s4m.embodiedlearning.28')}
                    value={`${formatAppPercent(enactmentReport.enactedRecall)}`}
                    icon={<Footprints className="h-4 w-4" />}
                  />
                  <StatCard
                    label={t('s4m.embodiedlearning.29')}
                    value={`${formatAppPercent(enactmentReport.verbalRecall)}`}
                    icon={<Hand className="h-4 w-4" />}
                  />
                  <StatCard
                    label={t('s4m.embodiedlearning.30')}
                    value={`${Math.round(enactmentReport.enactmentAdvantage * 100)} pts`}
                    icon={<Activity className="h-4 w-4" />}
                  />
                </div>
                <Callout tone="success">
                  <p className="text-sm">{enactmentReport.interpretation}</p>
                </Callout>
              </div>
            )}
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.31')}
              </p>
              <p className="text-xs font-medium uppercase text-neutral-500">
                {t('s4m.embodiedlearning.31')}
              </p>
              <ul className="list-disc ps-5 text-sm text-neutral-700">
                {scenario.reflectionPrompts.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      )}
    </div>
  )
}
