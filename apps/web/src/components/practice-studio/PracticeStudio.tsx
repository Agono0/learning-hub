'use client'

/**
 * /practice-studio (specs 42 and 43): run a sitting of retrieval practice under the load and scaffolding
 * controls the learner chooses, then see the evaluation and the next step.
 *
 * The page holds no rules. The route and `@learning-hub/core/practice-studio` decide the effective controls,
 * the load band and the move; this page shows them. Data flows through @/lib/transport only. The text comes
 * from keys, in English and Arabic, and the root carries the interface direction so layout mirrors. Layout
 * classes are logical (start, end, ms, me), never left or right.
 */
import { formatAppPercent } from '@/lib/format'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Dumbbell } from 'lucide-react'
import {
  PRACTICE_STUDIOS,
  type PracticeStudio as StudioName,
} from '@learning-hub/core/practice-studio'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, PageHeader, Panel, SelectField, TextField } from '@/ui'
import { reasonCode, studioTranslator } from './strings'
import '../shared-lane-catalogs'

const API = '/api/practice-studio/sessions'

interface Effective {
  scaffoldStage: 1 | 2 | 3 | 4
  itemCount: number
  adjustments: string[]
}

interface Evaluation {
  attempts: number
  accuracy: number
  hintShare: number
  loadBand: 'underload' | 'optimal' | 'overload'
  move: 'fade' | 'hold' | 'rescaffold'
  nextStage: 1 | 2 | 3 | 4
  reasons: string[]
}

interface SessionSummary {
  id: string
  studio: StudioName
  topic: string
  status: 'active' | 'completed'
  startedAt: string
}

interface SessionDetail extends SessionSummary {
  effective: Effective
  attempts: Array<{ seq: number }>
  evaluation: Evaluation | null
}

const LOAD_TONE = { underload: 'cyan', optimal: 'success', overload: 'danger' } as const

function toInt(value: string, fallback: number): number {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) ? n : fallback
}

function percent(value: number): string {
  return `${formatAppPercent(value)}`
}

export function PracticeStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useMemo(() => studioTranslator(locale, numerals), [locale, numerals])

  const [studio, setStudio] = useState<StudioName>('free-recall')
  const [topic, setTopic] = useState('')
  const [stage, setStage] = useState('3')
  const [loadBudget, setLoadBudget] = useState('4')
  const [hintBudget, setHintBudget] = useState('3')
  const [expertise, setExpertise] = useState('0')
  const [itemCount, setItemCount] = useState('8')

  const [session, setSession] = useState<SessionDetail | null>(null)
  const [recent, setRecent] = useState<SessionSummary[]>([])
  const [itemKey, setItemKey] = useState('')
  const [score, setScore] = useState('100')
  const [hints, setHints] = useState('0')
  const [confidence, setConfidence] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  // The moment the current item was shown, so latency is measured and never typed.
  const shownAt = useRef<number>(Date.now())

  const loadRecent = useCallback(async () => {
    try {
      const r = await apiGet<{ sessions: SessionSummary[] }>(API, { limit: 10 })
      setRecent(r.sessions)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void loadRecent()
  }, [loadRecent])

  async function start() {
    setBusy(true)
    setFailed(false)
    try {
      const r = await apiSend<{ session: SessionSummary; effective: Effective }>(API, 'POST', {
        action: 'start',
        studio,
        topic,
        controls: {
          scaffoldStage: toInt(stage, 3),
          loadBudget: toInt(loadBudget, 4),
          hintBudget: toInt(hintBudget, 3),
          expertise: Number(expertise) || 0,
          itemCount: toInt(itemCount, 8),
        },
      })
      setSession({ ...r.session, effective: r.effective, attempts: [], evaluation: null })
      setItemKey('')
      shownAt.current = Date.now()
      void loadRecent()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  async function record() {
    if (!session) return
    setBusy(true)
    setFailed(false)
    try {
      const conf =
        confidence.trim() === '' ? undefined : Math.min(100, Math.max(0, Number(confidence))) / 100
      const r = await apiSend<{ seq: number }>(API, 'POST', {
        action: 'attempt',
        sessionId: session.id,
        attempt: {
          itemKey: itemKey.trim() || `item-${session.attempts.length + 1}`,
          score: Math.min(100, Math.max(0, Number(score) || 0)) / 100,
          hintsUsed: Math.max(0, toInt(hints, 0)),
          latencyMs: Math.max(0, Date.now() - shownAt.current),
          ...(conf === undefined || Number.isNaN(conf) ? {} : { confidence: conf }),
        },
      })
      setSession({ ...session, attempts: [...session.attempts, { seq: r.seq }] })
      setItemKey('')
      setHints('0')
      setConfidence('')
      shownAt.current = Date.now()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  async function finish() {
    if (!session) return
    setBusy(true)
    setFailed(false)
    try {
      const r = await apiSend<{ session: SessionDetail }>(API, 'POST', {
        action: 'complete',
        sessionId: session.id,
      })
      setSession(r.session)
      void loadRecent()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const done = session?.status === 'completed'
  const total = session?.effective?.itemCount ?? 0
  const answered = session?.attempts.length ?? 0
  const full = session !== null && answered >= total
  const evaluation = session?.evaluation ?? null

  return (
    <div dir={dir} className="space-y-6">
      <PageHeader
        title={t('practiceStudio.title')}
        subtitle={t('practiceStudio.subtitle')}
        icon={<Dumbbell aria-hidden className="h-5 w-5" />}
      />

      {failed && <Callout tone="warning">{t('practiceStudio.error')}</Callout>}

      {session === null && (
        <Panel title={t('practiceStudio.setup')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t('practiceStudio.studio')}
              value={studio}
              onChange={(e) => setStudio(e.target.value as StudioName)}
            >
              {PRACTICE_STUDIOS.map((s) => (
                <option key={s} value={s}>
                  {t(`practiceStudio.studio.${s}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('practiceStudio.topic')}
              hint={t('practiceStudio.topicHint')}
              value={topic}
              maxLength={200}
              onChange={(e) => setTopic(e.target.value)}
            />
            <SelectField
              label={t('practiceStudio.stage')}
              value={stage}
              onChange={(e) => setStage(e.target.value)}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={String(n)}>
                  {t(`practiceStudio.stage.${n}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('practiceStudio.loadBudget')}
              hint={t('practiceStudio.loadBudgetHint')}
              type="number"
              inputMode="numeric"
              min={1}
              max={9}
              value={loadBudget}
              onChange={(e) => setLoadBudget(e.target.value)}
            />
            <TextField
              label={t('practiceStudio.hintBudget')}
              type="number"
              inputMode="numeric"
              min={0}
              max={10}
              value={hintBudget}
              onChange={(e) => setHintBudget(e.target.value)}
            />
            <TextField
              label={t('practiceStudio.expertise')}
              type="number"
              inputMode="decimal"
              step={0.5}
              min={-2}
              max={2}
              value={expertise}
              onChange={(e) => setExpertise(e.target.value)}
            />
            <TextField
              label={t('practiceStudio.itemCount')}
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              value={itemCount}
              onChange={(e) => setItemCount(e.target.value)}
            />
          </div>
          <div className="mt-4">
            <Button onClick={() => void start()} loading={busy} disabled={topic.trim() === ''}>
              {t('practiceStudio.start')}
            </Button>
          </div>
        </Panel>
      )}

      {session !== null && !done && (
        <Panel title={`${session.topic} · ${t(`practiceStudio.studio.${session.studio}`)}`}>
          <p className="text-sm text-secondary" aria-live="polite">
            {t('practiceStudio.effective', {
              stage: session.effective.scaffoldStage,
              items: session.effective.itemCount,
            })}
          </p>
          <ul className="mt-2 list-disc ps-5 text-sm text-secondary">
            {session.effective.adjustments.map((a) => (
              <li key={a}>{t(`practiceStudio.adjust.${reasonCode(a)}`)}</li>
            ))}
          </ul>
          {!full ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-medium">
                {t('practiceStudio.running', { n: answered + 1, total })}
              </p>
              <TextField
                label={t('practiceStudio.itemKey')}
                value={itemKey}
                maxLength={200}
                onChange={(e) => setItemKey(e.target.value)}
              />
              <TextField
                label={t('practiceStudio.score')}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />
              <TextField
                label={t('practiceStudio.hints')}
                type="number"
                inputMode="numeric"
                min={0}
                value={hints}
                onChange={(e) => setHints(e.target.value)}
              />
              <TextField
                label={t('practiceStudio.confidence')}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={confidence}
                onChange={(e) => setConfidence(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Button onClick={() => void record()} loading={busy}>
                  {t('practiceStudio.record')}
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm" aria-live="polite">
              {t('practiceStudio.full')}
            </p>
          )}
          <div className="mt-4">
            <Button
              variant="secondary"
              onClick={() => void finish()}
              loading={busy}
              disabled={answered === 0}
            >
              {t('practiceStudio.finish')}
            </Button>
          </div>
        </Panel>
      )}

      {done && evaluation && (
        <Panel title={t('practiceStudio.result')}>
          <div aria-live="polite" className="space-y-3">
            <p className="text-sm">
              {t('practiceStudio.accuracy')}: {percent(evaluation.accuracy)}
              {' · '}
              {t('practiceStudio.hintShare')}: {percent(evaluation.hintShare)}
            </p>
            <p className="text-sm">
              {t('practiceStudio.load')}:{' '}
              <Badge tone={LOAD_TONE[evaluation.loadBand]}>
                {t(`practiceStudio.load.${evaluation.loadBand}`)}
              </Badge>
            </p>
            <p className="text-sm font-medium">
              {t('practiceStudio.move')}:{' '}
              {t(`practiceStudio.move.${evaluation.move}`, { stage: evaluation.nextStage })}
            </p>
            <ul className="list-disc ps-5 text-sm text-secondary">
              {evaluation.reasons.map((r) => (
                <li key={r}>{t(`practiceStudio.reason.${reasonCode(r)}`)}</li>
              ))}
            </ul>
          </div>
          <div className="mt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setSession(null)
                setTopic('')
              }}
            >
              {t('practiceStudio.start')}
            </Button>
          </div>
        </Panel>
      )}

      <Panel title={t('practiceStudio.history')}>
        {recent.length === 0 ? (
          <p className="text-sm text-secondary">{t('practiceStudio.historyEmpty')}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {recent.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-2">
                <span dir="auto">{s.topic}</span>
                <span className="text-secondary">{t(`practiceStudio.studio.${s.studio}`)}</span>
                <Badge tone={s.status === 'completed' ? 'success' : 'neutral'}>
                  {t(`practiceStudio.status.${s.status}`)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
