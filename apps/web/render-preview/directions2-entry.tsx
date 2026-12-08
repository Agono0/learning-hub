import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Badge, Button, Callout, Panel, StatCard } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { MotionItem, MotionSurface } from '@/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import SplitText from '@/components/reactbits/SplitText/SplitText'
import { BlurFade } from '@/components/magicui/blur-fade'
import { TextEffect } from '@/components/motion-primitives/text-effect'
import Lenis from 'lenis'

/**
 * Directions rebuilt on the app's own kit and motion wrappers.
 * Every moving piece is `@/motion` (framer-motion underneath); every surface is a `@/ui`
 * component. Nothing here hand-rolls a button, a card or a tab.
 */

const params = new URLSearchParams(location.search)

/** Lenis belongs on one long list, not on app chrome: it is created only for the C index
 *  shelf, and never when the reader asked for reduced motion. */
function useShelfSmoothScroll(enabled: boolean) {
  React.useEffect(() => {
    if (!enabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ autoRaf: true, syncTouch: false })
    return () => lenis.destroy()
  }, [enabled])
}
const dir = (params.get('dir') ?? 'a') as 'a' | 'b' | 'c'
const screen = params.get('screen') ?? 'lesson'

const LESSON = {
  course: 'Learning Science Essentials',
  module: 'Retrieval and testing',
  title: 'The Pretesting Effect',
  minutes: 12,
  position: 3,
  of: 12,
  done: 4,
  summary:
    'Trying to answer a question before you are taught the answer improves how much you remember of it. The guess does not have to be right, and it is never scored.',
  answer:
    'Trying to answer before being taught improves later recall. The guess does not have to be right, and it is never scored.',
  terms: ['Pretesting effect', 'Curiosity gap', 'Hypercorrection', 'Retrieval practice'],
  options: ['Recall gets worse', 'Recall gets better', 'It makes no difference'],
}

const COURSES = [
  {
    title: 'Learning Science Essentials',
    meta: 'Foundations · 12 lessons · ~6 h',
    done: 4,
    total: 12,
  },
  {
    title: 'Statistics for Decisions',
    meta: 'Quantitative · 14 lessons · ~9 h',
    done: 0,
    total: 14,
  },
  { title: 'Systems Thinking', meta: 'Quantitative · 18 lessons · ~11 h', done: 0, total: 18 },
  { title: 'النحو العربي التطبيقي', meta: 'Languages · 14 lessons · ~7 h', done: 14, total: 14 },
]

/* ── A · Ledger: one column, type carries the order, one action at the end ─────────────── */
function Ledger() {
  return (
    <MotionSurface id="courses.lesson.page" className="mx-auto max-w-2xl px-4 pb-10 pt-5">
      <header
        className="flex items-baseline justify-between gap-3 border-b pb-3"
        style={{ borderColor: 'var(--hub-border)' }}
      >
        <span className="text-xs text-faint">
          {LESSON.course} · lesson {LESSON.position} of {LESSON.of}
        </span>
        <span className="text-xs text-faint">{LESSON.minutes} min</span>
      </header>
      <SplitText
        text={LESSON.title}
        tag="h1"
        className="mt-4 block text-2xl font-bold tracking-tight"
        splitType="words"
        trigger="view"
        duration={0.6}
        delay={40}
      />
      <p className="mt-1 text-sm text-secondary">{LESSON.summary}</p>
      <div className="mt-4 flex items-center gap-3">
        <Badge tone="accent">Beat 1 · guess first</Badge>
        <Button size="sm" variant="secondary">
          Try it
        </Button>
      </div>
      <ol className="mt-6 space-y-6">
        {[
          ['01', 'In a nutshell', LESSON.summary],
          [
            '02',
            'Why a wrong guess helps',
            'Retrieval attempts that fail still change the memory trace: the gap between what you tried and what is true makes the correction stick.',
          ],
          [
            '03',
            'What it does not do',
            'Pretesting is not a test. It does not rank you, it does not touch your Elo, and it does not decide whether you can continue.',
          ],
        ].map(([n, h, body]) => (
          <li key={n} className="border-t pt-4" style={{ borderColor: 'var(--hub-border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">
              {n} · {h}
            </p>
            <p className="mt-1 text-sm">{body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 border-t pt-4" style={{ borderColor: 'var(--hub-border)' }}>
        <p className="text-xs text-faint">Next up · Spacing and interleaving · 9 lessons left</p>
        <Button className="mt-3 w-full" icon={<span aria-hidden>✓</span>}>
          Mark complete and continue
        </Button>
      </div>
    </MotionSurface>
  )
}

/* ── B · Desk: pinned command bar, Learn/Practice tabs, fixed action bar ───────────────── */
function Desk() {
  const [tab, setTab] = useState<'learn' | 'practice'>('learn')
  return (
    <div className="mx-auto max-w-2xl pb-28">
      <MotionSurface
        id="courses.lesson.page"
        className="sticky top-0 z-10 border-b border-[color:var(--hub-border)] px-4 py-3 backdrop-blur"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-faint">
          <span>‹ {LESSON.course}</span>
          <span className="tabular-nums">
            {LESSON.position} / {LESSON.of}
          </span>
        </div>
        <Tabs
          label="Lesson sections"
          value={tab}
          onChange={(k) => setTab(k as 'learn' | 'practice')}
          items={[
            { key: 'learn', label: 'Learn' },
            { key: 'practice', label: 'Practice · 2' },
          ]}
        />
      </MotionSurface>
      <div className="space-y-4 px-4 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">{LESSON.module}</p>
        <h1 className="text-2xl font-bold tracking-tight">{LESSON.title}</h1>
        {tab === 'learn' ? (
          <>
            <Panel title="In a nutshell">{LESSON.summary}</Panel>
            <Panel title="Why a wrong guess helps">
              Retrieval attempts that fail still change the memory trace: the gap between what you
              tried and what is true makes the correction stick.
            </Panel>
            <Panel
              title="Warm-up: guess first"
              description="Pretesting is not a test. It does not rank you and it does not touch your Elo."
              actions={<Button size="sm">Start</Button>}
            />
            <Panel title="Key terms">
              <div className="flex flex-wrap gap-2">
                {LESSON.terms.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            </Panel>
          </>
        ) : (
          <Panel title="Practice" description="0/2 answered · each one returns in your reviews">
            <Button className="w-full">Start practice</Button>
          </Panel>
        )}
      </div>
      <div
        className="mt-6 border-t bg-white/85 px-4 py-3 backdrop-blur dark:bg-(--hub-panel)/90"
        style={{ borderColor: 'var(--hub-border)' }}
      >
        <Button className="w-full">Next: Spacing and interleaving ›</Button>
      </div>
    </div>
  )
}

/* ── C · Passage: numbered beats, pretest as beat 1, GSAP scroll reveal ────────────────── */
function Passage() {
  const ref = useGsapReveal<HTMLOListElement>()
  const [picked, setPicked] = React.useState<string | null>(params.get('pick'))
  return (
    <MotionSurface id="courses.lesson.page" className="mx-auto max-w-2xl px-4 pb-24 pt-5">
      <header className="flex items-baseline justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tabular-nums leading-none">
            {String(LESSON.position).padStart(2, '0')}
          </p>
          <p className="text-xs text-faint">of {LESSON.of} lessons</p>
        </div>
        <span className="text-xs text-faint">{LESSON.minutes} min</span>
      </header>
      <h1 className="mt-3 text-2xl font-bold tracking-tight">{LESSON.title}</h1>
      <Panel className="mt-4" title="Beat 1 · guess, then read">
        <p className="text-sm font-medium">
          What happens to your recall when you test yourself instead of re-reading?
        </p>
        <div className="mt-2 space-y-2">
          {LESSON.options.map((o) => (
            <Button
              key={o}
              variant={picked === o ? 'primary' : 'secondary'}
              className="w-full justify-start"
              onClick={() => setPicked(o)}
            >
              {o}
            </Button>
          ))}
        </div>
        {picked && (
          <div
            className="mt-3 rounded-xl border p-3 text-sm"
            style={{ borderColor: 'var(--hub-border)' }}
          >
            <TextEffect per="word" preset="fade-in-blur" as="p">
              {`You picked "${picked}". The answer: recall gets better, because a failed guess makes the correction stick.`}
            </TextEffect>
          </div>
        )}
        <p className="mt-2 text-xs text-faint">
          You can be wrong here. Nothing is scored, and the guess is what makes the answer stick.
        </p>
      </Panel>
      <ol ref={ref} className="mt-6 space-y-5">
        {[
          ['Beat 2 · the answer', LESSON.answer],
          [
            'Beat 3 · why a wrong guess helps',
            'Retrieval attempts that fail still change the memory trace: the gap between what you tried and what is true makes the correction stick.',
          ],
          [
            'Beat 4 · what it does not do',
            'Pretesting is not a test. It does not rank you, it does not touch your Elo, and it does not decide whether you can continue.',
          ],
        ].map(([h, body]) => (
          <li key={h} className="border-s-2 ps-3" style={{ borderColor: 'var(--hub-border)' }}>
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">{h}</p>
            <p className="mt-1 text-sm">{body}</p>
          </li>
        ))}
      </ol>
      <div
        className="mt-6 border-t bg-white/85 px-4 py-3 backdrop-blur dark:bg-(--hub-panel)/90"
        style={{ borderColor: 'var(--hub-border)' }}
      >
        <Button className="w-full">Next: Spacing and interleaving ›</Button>
      </div>
    </MotionSurface>
  )
}

/* ── Index, in the same three hands ───────────────────────────────────────────────────── */
function IndexLedger() {
  return (
    <MotionSurface id="courses.page" className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
      <p className="mt-1 text-sm text-secondary">4 courses · 18 lessons done · 1 in progress</p>
      <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--hub-border)' }}>
        <p className="text-xs uppercase tracking-wider text-faint">Continue</p>
        <p className="mt-1 text-lg font-semibold">{LESSON.title}</p>
        <p className="text-xs text-faint">
          {LESSON.course} · lesson {LESSON.position} of {LESSON.of}
        </p>
        <Button className="mt-3">Resume</Button>
      </div>
      <ul className="mt-6">
        {COURSES.map((c, i) => (
          <li
            key={c.title}
            dir="ltr"
            className="flex items-baseline justify-between gap-3 border-t py-3"
            style={{ borderColor: 'var(--hub-border)' }}
          >
            <div className="min-w-0 flex-1 text-start">
              <p className="truncate text-sm font-medium" dir="auto">
                {c.title}
              </p>
              <p className="text-xs text-faint">{c.meta}</p>
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {Math.round((c.done / c.total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </MotionSurface>
  )
}

function IndexDesk() {
  return (
    <MotionSurface id="courses.page" className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
        <Button size="sm" variant="ghost">
          Create with AI
        </Button>
      </div>
      <Panel
        title="Next up"
        description={`${LESSON.course} · lesson ${LESSON.position} of ${LESSON.of}`}
        actions={<Button size="sm">Resume</Button>}
      >
        <p className="text-lg font-semibold">{LESSON.title}</p>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Lessons done" value="18" />
        <StatCard label="In progress" value="1 of 4" />
      </div>
      {COURSES.slice(0, 3).map((c) => (
        <Panel
          key={c.title}
          title={<span dir="auto">{c.title}</span>}
          description={c.meta}
          actions={<Badge>{Math.round((c.done / c.total) * 100)}%</Badge>}
        >
          <div
            className="h-1.5 overflow-hidden rounded-full"
            style={{ background: 'var(--hub-border)' }}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${(c.done / c.total) * 100}%`, background: 'var(--ac-text)' }}
            />
          </div>
        </Panel>
      ))}
    </MotionSurface>
  )
}

/** The catalog the app expects: dozens of courses, so the shelf is a long scrolling surface. */
const SHELF = [
  ...COURSES,
  ...COURSES.map((c) => ({ ...c, title: `${c.title} · advanced` })),
  ...COURSES.map((c) => ({ ...c, title: `${c.title} · review` })),
]

function IndexPassage() {
  useShelfSmoothScroll(true)
  return (
    <MotionSurface id="courses.page" className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
      <p className="mt-1 text-sm text-secondary">Pick up where you stopped, or open a new shelf.</p>
      <Panel
        className="mt-4"
        title="Open course"
        actions={<Badge tone="accent">In progress</Badge>}
      >
        <p className="text-lg font-semibold">{LESSON.course}</p>
        <p className="text-xs text-faint">
          You stopped at beat {LESSON.done} · {LESSON.title}
        </p>
        <Button className="mt-3 w-full">Continue at beat 5</Button>
      </Panel>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-faint">Shelf</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {SHELF.map((c, i) => (
          <BlurFade key={c.title} delay={0.06 * i} inView>
            <Panel as="div" title={<span dir="auto">{c.title}</span>}>
              <p className="text-xs text-faint">
                {c.done}/{c.total} lessons
              </p>
            </Panel>
          </BlurFade>
        ))}
      </div>
    </MotionSurface>
  )
}

function App() {
  if (screen === 'index') {
    return dir === 'a' ? <IndexLedger /> : dir === 'b' ? <IndexDesk /> : <IndexPassage />
  }
  return dir === 'a' ? <Ledger /> : dir === 'b' ? <Desk /> : <Passage />
}

createRoot(document.getElementById('root')!).render(<App />)
