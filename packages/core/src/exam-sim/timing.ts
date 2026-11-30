/**
 * Exam simulator timing, expiry cutoff and question map (spec 24/03 ARE-024,
 * ARE-025, ARE-026). Pure: `nowMs` is always injected.
 */

export interface TimingInput {
  /** Server end instant, epoch ms. */
  endsAtMs: number
  /** Device clock minus server clock, measured at start (positive: device is ahead). */
  skewMs: number
  /** Warning thresholds in minutes before the end (default 10 and 1). */
  warnAtMinutes?: readonly number[]
}

export type ExamTimerPhase = 'running' | 'warning' | 'expired'

export interface TimerView {
  remainingMs: number
  phase: ExamTimerPhase
  /** The smallest warning threshold already crossed, in minutes, or null. */
  warningMinutes: number | null
  /** `m:ss` or `h:mm:ss`, never negative. */
  label: string
}

/** Device skew from one server reading: the device now minus the server now at the same moment. */
export function measureSkew(deviceNowMs: number, serverNowMs: number): number {
  return deviceNowMs - serverNowMs
}

export function formatExamClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** What the header countdown shows at `deviceNowMs`, corrected for the measured skew. */
export function timerView(input: TimingInput, deviceNowMs: number): TimerView {
  const serverNow = deviceNowMs - (Number.isFinite(input.skewMs) ? input.skewMs : 0)
  const remainingMs = Math.max(0, input.endsAtMs - serverNow)
  const thresholds = [...(input.warnAtMinutes ?? [10, 1])]
    .filter((m) => m > 0)
    .sort((a, b) => a - b)
  const crossed = thresholds.find((m) => remainingMs <= m * 60_000) ?? null
  const phase: ExamTimerPhase =
    remainingMs === 0 ? 'expired' : crossed !== null ? 'warning' : 'running'
  return { remainingMs, phase, warningMinutes: crossed, label: formatExamClock(remainingMs) }
}

export interface SavedAnswer {
  questionId: number
  /** When the server stored this answer, epoch ms. */
  savedAtMs: number
}

/** Split answers at the end instant: later ones are kept but excluded from grading (ARE-026). */
export function applyExpiryCutoff<T extends SavedAnswer>(
  answers: readonly T[],
  endsAtMs: number,
): { graded: T[]; excluded: T[] } {
  const graded: T[] = []
  const excluded: T[] = []
  for (const a of answers) (a.savedAtMs <= endsAtMs ? graded : excluded).push(a)
  return { graded, excluded }
}

export type MapState = 'answered' | 'unanswered' | 'flagged' | 'current'

export interface MapQuestion {
  id: number
  answered: boolean
  flagged: boolean
}

export interface QuestionMap {
  cells: Array<{
    id: number
    state: MapState
    /** Icon name, so state never rests on color alone. */ icon: string
  }>
  counts: { answered: number; unanswered: number; flagged: number }
}

const ICONS: Record<MapState, string> = {
  answered: 'check',
  unanswered: 'circle',
  flagged: 'flag',
  current: 'dot',
}

/** The map: flagged wins over answered, current wins over all; counts ignore `current`. */
export function buildQuestionMap(
  questions: readonly MapQuestion[],
  currentId: number | null,
): QuestionMap {
  const counts = { answered: 0, unanswered: 0, flagged: 0 }
  const cells = questions.map((q) => {
    if (q.flagged) counts.flagged++
    if (q.answered) counts.answered++
    else counts.unanswered++
    const state: MapState =
      q.id === currentId
        ? 'current'
        : q.flagged
          ? 'flagged'
          : q.answered
            ? 'answered'
            : 'unanswered'
    return { id: q.id, state, icon: ICONS[state] }
  })
  return { cells, counts }
}
