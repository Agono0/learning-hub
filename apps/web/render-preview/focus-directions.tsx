'use client'

/**
 * Three redesign directions for /focus, rendered at phone width by the harness.
 *
 * Each one is a different answer to "what is this page for", not a restyle of the same stack:
 *
 * - `one-block`  the page is the block: one task, one length, one Start, then the clock.
 * - `today`      the page is the day: the plan is the spine, the next block is the only press.
 * - `lock-in`    the page is the commitment: what is blocked, for how long, then it holds.
 *
 * Every direction shows both halves of the promise: the idle screen a first-time reader meets, and
 * the running screen the same page becomes when they press the one primary action. The state change
 * is real Framer Motion (`AnimatePresence` + `motion`, through the repo's `@/motion` wrapper, which
 * is the one place the app imports framer-motion from), not a still.
 *
 * The copy is prototype copy, written here in both languages so a direction can be read in Arabic as
 * well as English; a chosen direction's strings move into the i18n catalogs before it ships. Nothing
 * here invents a number: a panel with no data says it has none.
 */
import React, { useState } from 'react'
import {
  CalendarDays,
  ChevronRight,
  Clock,
  History,
  Lock,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Timer,
  Volume2,
} from 'lucide-react'
import SplitText from '@/components/reactbits/SplitText/SplitText'
import { AnimatePresence, MotionSurface, motion } from '@/motion'
import { Button, PageHeader, Panel } from '@/ui'
import { ChipPicker } from '@/components/ui/chip-picker'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'

type Copy = {
  minutes: string
  min: string
  start: string
  lengths: string
  task: string
  addSite: string
  noData: string
}

const C: Record<'en' | 'ar', Copy> = {
  en: {
    minutes: 'minutes',
    min: 'min',
    start: 'Start',
    lengths: 'How long',
    task: 'What you are working on',
    addSite: 'Add a site',
    noData: 'Nothing recorded yet.',
  },
  ar: {
    minutes: 'دقيقة',
    min: 'د',
    start: 'ابدأ',
    lengths: 'كم من الوقت',
    task: 'ما الذي ستعمل عليه',
    addSite: 'أضف موقعًا',
    noData: 'لا شيء مسجّل بعد.',
  },
}

function useCopy(): Copy {
  return C[currentAppLocale()]
}

const LENGTHS = ['15', '25', '45', '60'] as const

/** The press every primary action in these directions shares: 0.97, the repo's press scale. */
function Press({ children }: { children: React.ReactNode }) {
  return (
    <motion.div whileTap={{ scale: 0.97 }} className="w-full">
      {children}
    </motion.div>
  )
}

/** `25` → `25:00`, the shape the real clock shows. */
function clockFor(minutes: string): string {
  const n = Number(minutes)
  return `${String(n).padStart(2, '0')}:00`
}

function LengthChips({
  value,
  onChange,
  t,
}: {
  value: string
  onChange: (next: string) => void
  t: Copy
}) {
  return (
    <ChipPicker
      label={t.lengths}
      items={LENGTHS.map((m) => ({ value: m, label: `${m} ${t.min}` }))}
      value={value}
      onChange={onChange}
    />
  )
}

/* ───────────────────────────── 1 · One block ───────────────────────────── */

function OneBlock({ running: startRunning, task: initialTask = '' }: { running: boolean; task?: string }) {
  const t = useCopy()
  const ar = currentAppLocale() === 'ar'
  const [minutes, setMinutes] = useState('25')
  const [task, setTask] = useState(initialTask)
  const [running, setRunning] = useState(startRunning)
  const label = task.trim() || (ar ? 'بلوك بلا عنوان' : 'Untitled block')

  return (
    <MotionSurface id="focus.page" as="div" className="flex flex-col gap-5" data-direction="one-block">
      <PageHeader
        icon={<Timer className="h-6 w-6 text-ac-text" />}
        title={ar ? 'التركيز' : 'Focus'}
        subtitle={
          ar
            ? 'جلسة واحدة في كل مرة: اكتب ما ستعمل عليه، اختر المدة، ثم تتحول الصفحة إلى ساعة.'
            : 'One block at a time. Write what you are working on, pick a length, and the page becomes the clock.'
        }
      />

      <AnimatePresence mode="wait" initial={false}>
        {running ? (
          <motion.div
            key="running"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Panel className="space-y-4 p-5 text-center">
              <p className="label">{ar ? 'تعمل الآن على' : 'Now working on'}</p>
              <SplitText
                text={label}
                tag="p"
                className="text-base font-semibold text-strong"
                splitType={ar ? 'words' : 'chars'}
                textAlign="center"
                duration={0.7}
                delay={18}
                effect="rise"
                threshold={0}
              />
              <p className="font-mono text-5xl font-bold tabular-nums text-strong">
                {clockFor(minutes)}
              </p>
              <p className="text-xs leading-relaxed text-tertiary">
                {ar
                  ? 'مرات تبديل التبويب: 0 — يعدّها المتصفح، ولا يرى شيئًا خارج المتصفح.'
                  : 'Tab switches: 0 — counted by the browser, which cannot see anything outside it.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="ghost" className="border border-neutral-200 dark:border-(--hub-border)" icon={<Pause className="h-4 w-4" />}>
                  {ar ? 'إيقاف مؤقت' : 'Pause'}
                </Button>
                <Button variant="ghost" className="border border-neutral-200 dark:border-(--hub-border)">
                  {ar ? 'إنهاء مبكر — يسألك عن السبب' : 'End early — asks you why'}
                </Button>
              </div>
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Panel className="space-y-5 p-5" data-testid="start-card">
              <div className="space-y-2">
                <label className="label block" htmlFor="d1-task">
                  1 · {t.task}
                </label>
                <input
                  id="d1-task"
                  className="input w-full text-base"
                  placeholder={ar ? 'مثال: تمارين الفصل الرابع' : 'e.g. Chapter 4 problem set'}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <p className="label">2 · {t.lengths}</p>
                <LengthChips value={minutes} onChange={setMinutes} t={t} />
              </div>

              <div className="space-y-2">
                <Press>
                  <Button
                    variant="primary"
                    className="w-full py-3 text-base"
                    icon={<Play className="h-4 w-4" />}
                    onClick={() => setRunning(true)}
                  >
                    {`${t.start} ${minutes} ${t.minutes}`}
                  </Button>
                </Press>
                <p className="text-xs leading-relaxed text-tertiary">
                  {ar
                    ? 'بعدها تتحول هذه الصفحة إلى ساعة، وتُحسب مرات تبديل التبويب. الخروج المبكر يسألك عن السبب قبل أن يخرج.'
                    : 'Then this page becomes the clock and tab switches are counted. Leaving early asks you why before it lets you go.'}
                </p>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <Panel as="div" className="divide-y divide-neutral-200/70 p-0 dark:divide-(--hub-border)">
        {[
          {
            icon: <CalendarDays className="h-4 w-4" aria-hidden />,
            label: ar ? 'اليوم' : 'Today',
            value: running ? (ar ? 'جلسة جارية' : 'One block running') : ar ? 'لا جلسات بعد' : 'No sessions yet',
          },
          {
            icon: <Volume2 className="h-4 w-4" aria-hidden />,
            label: ar ? 'الصوت والمشهد' : 'Sound and scene',
            value: ar ? 'المزيج الأساسي · بلا مشهد' : 'Built-in mix · no scene',
          },
          {
            icon: <History className="h-4 w-4" aria-hidden />,
            label: ar ? 'السجل' : 'History',
            value: t.noData,
          },
        ].map((row) => (
          <button
            key={row.label}
            type="button"
            className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-neutral-100/60 dark:hover:bg-(--hub-panel-2)"
          >
            <span className="text-tertiary">{row.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-strong">{row.label}</span>
              <span className="block text-xs text-tertiary">{row.value}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-tertiary rtl:rotate-180" aria-hidden />
          </button>
        ))}
      </Panel>
    </MotionSurface>
  )
}

/* ─────────────────────────────── 2 · Today ─────────────────────────────── */

function Today({ running: startRunning, task: initialTask = '' }: { running: boolean; task?: string }) {
  const t = useCopy()
  const ar = currentAppLocale() === 'ar'
  const [minutes, setMinutes] = useState('25')
  const [task, setTask] = useState(initialTask)
  const [running, setRunning] = useState(startRunning)
  const locale = currentAppLocale()
  const now = new Date()
  const day = formatMoment(now, locale, 'date')
  const clock = formatMoment(now, locale, 'time')

  return (
    <MotionSurface id="focus.page" as="div" className="flex flex-col gap-5" data-direction="today">
      <PageHeader
        icon={<CalendarDays className="h-6 w-6 text-ac-text" />}
        title={ar ? 'اليوم' : 'Today'}
        subtitle={
          ar
            ? 'خطة اليوم. البلوك التالي هو الشيء الوحيد الذي تضغطه، والساعة تفتح منه.'
            : "Today's plan. The next block is the only thing to press; the clock opens from it."
        }
      />

      <Panel className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-strong">{day}</p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-(--glass-border) px-2.5 py-1 text-xs text-secondary">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {ar ? `الآن ${clock}` : `now ${clock}`}
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {running ? (
            <motion.div
              key="running"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
              className="space-y-2 rounded-2xl border border-hub-accent/40 bg-hub-accent/5 p-3.5"
            >
              <p className="text-xs font-semibold text-ac-text">{ar ? 'الآن' : 'Now'}</p>
              <SplitText
                text={task.trim() || (ar ? 'بلوك بلا عنوان' : 'Untitled block')}
                tag="p"
                className="text-sm font-semibold text-strong"
                splitType={ar ? 'words' : 'chars'}
                textAlign="start"
                duration={0.7}
                delay={18}
                effect="rise"
                threshold={0}
              />
              <p className="font-mono text-3xl font-bold tabular-nums text-strong">{clockFor(minutes)}</p>
              <p className="text-xs text-tertiary">
                {ar ? 'هذا البلوك هو صف اليوم الجاري.' : 'This block is the running row in today’s plan.'}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
              className="space-y-3"
            >
              <div>
                <p className="text-xs font-semibold text-ac-text">
                  {ar ? 'البلوك التالي · غير مخطط' : 'Next block · unscheduled'}
                </p>
                <p className="mt-1 text-sm text-secondary">
                  {ar
                    ? 'خطّط بلوكًا لهذا اليوم: يُضاف إلى خطة اليوم، وتفتح الساعة منه.'
                    : 'Plan a block for today: it joins the plan and the clock opens from it.'}
                </p>
              </div>
              <input
                className="input w-full"
                aria-label={t.task}
                placeholder={ar ? 'اكتب ما ستعمل عليه' : 'Write what you will work on'}
                value={task}
                onChange={(e) => setTask(e.target.value)}
              />
              <LengthChips value={minutes} onChange={setMinutes} t={t} />
              <Press>
                <Button
                  variant="primary"
                  className="w-full py-2.5"
                  icon={<Play className="h-4 w-4" />}
                  onClick={() => setRunning(true)}
                >
                  {`${t.start} ${minutes} ${t.min}`}
                </Button>
              </Press>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between gap-2 border-t border-neutral-200/70 pt-3 text-xs text-tertiary dark:border-(--hub-border)">
          <span>
            {running
              ? ar
                ? 'جلسة واحدة جارية · 0 منتهية'
                : '1 running · 0 finished'
              : ar
                ? '0 جلسات · 0 دقيقة'
                : '0 sessions · 0 minutes'}
          </span>
          <span>{ar ? 'من الجلسات المسجّلة فقط' : 'from logged sessions only'}</span>
        </div>
      </Panel>

      <Panel as="div" className="space-y-2 p-4">
        <p className="text-sm font-semibold text-strong">{ar ? 'خطة الأسبوع' : 'This week'}</p>
        <p className="text-xs leading-relaxed text-tertiary">
          {ar
            ? 'لا بلوكات أخرى مخططة. أضف بلوكًا من المخطط ليظهر هنا.'
            : 'No other blocks planned. Add one in the planner and it appears here.'}
        </p>
        <Button variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />}>
          {ar ? 'أضف بلوكًا' : 'Add a block'}
        </Button>
      </Panel>
    </MotionSurface>
  )
}

/* ────────────────────────────── 3 · Lock in ────────────────────────────── */

function LockIn({ running: startRunning }: { running: boolean }) {
  const t = useCopy()
  const ar = currentAppLocale() === 'ar'
  const [minutes, setMinutes] = useState('45')
  const [mode, setMode] = useState('soft')
  const [running, setRunning] = useState(startRunning)
  const now = new Date()
  const until = formatMoment(new Date(now.getTime() + Number(minutes) * 60_000), currentAppLocale(), 'time')

  return (
    <MotionSurface id="focus.page" as="div" className="flex flex-col gap-5" data-direction="lock-in">
      <PageHeader
        icon={<Lock className="h-6 w-6 text-ac-text" />}
        title={ar ? 'التزام' : 'Commitment'}
        subtitle={
          ar
            ? 'قرّر ما يُسمح لك بلمسه أثناء العمل، وكم من الوقت، ثم أقفله على نفسك.'
            : 'Decide what you may touch while you work, and for how long, then lock yourself into it.'
        }
      />

      <AnimatePresence mode="wait" initial={false}>
        {running ? (
          <motion.div
            key="locked"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Panel className="space-y-4 p-5 text-center">
              <SplitText
                text={ar ? 'مقفل حتى' : 'Locked until'}
                tag="p"
                className="label"
                splitType={ar ? 'words' : 'chars'}
                textAlign="center"
                duration={0.7}
                delay={18}
                effect="rise"
                threshold={0}
              />
              <p className="font-mono text-4xl font-bold tabular-nums text-strong">{until}</p>
              <p className="text-sm text-secondary">
                {ar
                  ? mode === 'hard'
                    ? 'المواقع المدرجة محجوبة على هذا الجهاز.'
                    : 'تُحسب مرات تبديل التبويب، ولا يُحجب شيء.'
                  : mode === 'hard'
                    ? 'The listed sites are blocked on this device.'
                    : 'Tab switches are counted; nothing is blocked.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {(ar ? ['يوتيوب كله', 'wikipedia.org'] : ['All of YouTube', 'wikipedia.org']).map((site) => (
                  <span
                    key={site}
                    className="inline-flex items-center gap-1 rounded-full border border-(--glass-border) bg-neutral-100/70 px-2.5 py-1 text-xs text-secondary dark:bg-(--hub-panel-2)"
                  >
                    {site}
                  </span>
                ))}
              </div>
              <Button variant="ghost" className="border border-neutral-200 dark:border-(--hub-border)">
                {ar ? 'إنهاء مبكر — يسألك عن السبب' : 'End early — asks you why'}
              </Button>
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Panel className="space-y-5 p-5">
              <div className="space-y-2">
                <p className="label">{ar ? 'مسموح أثناء العمل' : 'Allowed while you work'}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(ar ? ['يوتيوب كله', 'wikipedia.org'] : ['All of YouTube', 'wikipedia.org']).map((site) => (
                    <span
                      key={site}
                      className="inline-flex items-center gap-1 rounded-full border border-(--glass-border) bg-neutral-100/70 px-2.5 py-1 text-xs text-secondary dark:bg-(--hub-panel-2)"
                    >
                      {site}
                    </span>
                  ))}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-(--glass-border) px-2.5 py-1.5 text-xs text-tertiary [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                    {t.addSite}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="label">{ar ? 'نوع القفل' : 'How hard'}</p>
                <ChipPicker
                  label={ar ? 'نوع القفل' : 'How hard'}
                  items={[
                    {
                      value: 'soft',
                      label: ar ? 'مرن' : 'Soft',
                      hint: ar ? 'تُحسب التبديلات فقط' : 'counts tab switches',
                    },
                    {
                      value: 'hard',
                      label: ar ? 'صارم' : 'Hard',
                      hint: ar ? 'تُحجب المواقع المدرجة' : 'blocks the listed sites',
                    },
                  ]}
                  value={mode}
                  onChange={setMode}
                />
              </div>

              <div className="space-y-2">
                <p className="label">{t.lengths}</p>
                <LengthChips value={minutes} onChange={setMinutes} t={t} />
              </div>

              <div className="space-y-2">
                <Press>
                  <Button
                    variant="primary"
                    className="w-full py-3 text-base"
                    icon={<ShieldCheck className="h-4 w-4" />}
                    onClick={() => setRunning(true)}
                  >
                    {ar ? `أقفل لمدة ${minutes} دقيقة` : `Lock in for ${minutes} minutes`}
                  </Button>
                </Press>
                <p className="text-xs leading-relaxed text-tertiary">
                  {ar
                    ? 'لا يُحجب شيء قبل أن تضغط. القفل الصارم يعمل على هذا الجهاز فقط، ولا يغطي الأجهزة الأخرى.'
                    : 'Nothing is blocked until you press. The hard lock works on this device only; your other devices are not covered.'}
                </p>
              </div>
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <Panel as="div" className="space-y-2 p-4">
        <p className="text-sm font-semibold text-strong">{ar ? 'ما حُجب هذا الأسبوع' : 'Blocked this week'}</p>
        <p className="text-xs leading-relaxed text-tertiary">
          {ar
            ? 'لا أقفال مسجّلة بعد. هذا ليس قياسًا، بل سجل لما حدث فعلًا.'
            : 'No locked sessions yet. This is a record of what happened, not an estimate.'}
        </p>
      </Panel>
    </MotionSurface>
  )
}

export const DIRECTIONS: Record<string, React.ComponentType<{ running: boolean; task?: string }>> = {
  'one-block': OneBlock,
  today: Today,
  'lock-in': LockIn,
}
