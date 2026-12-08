/**
 * The stored language reaches a component that never passes a `locale`.
 *
 * `useAppTranslator(locale = 'en')` made English the answer for every caller that omitted the
 * argument, so the stored-language fall-through inside the hook (`locale ?? storedLocale`) could
 * never run for them: an Arabic reader with `language.locale = 'ar'` got English from 36 components.
 * The fix is the hook signature, not 34 call sites, and these two renders are the guard: both
 * components below call `useAppTranslator()` with no argument, and both must follow the store.
 *
 * The file scan at the bottom is a structural guard, not proof of behaviour. It fails when someone
 * reintroduces the default; it does not show a component renders in the right language. The two
 * renders above it do that.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog, formatDate } from '@learning-hub/core/i18n/index'
import { ComplianceChecklistPanel } from '../../src/components/ComplianceChecklistPanel'
import { CopyrightPanel } from '../../src/components/CopyrightPanel'
import { startHerePlan } from '@learning-hub/core/first-run/start-here'
import { StartHerePanel } from '../../src/components/FirstRunChecklist'
import { FirstRunScreen } from '../../src/components/FirstRunGate'
import type { SharedPlanPayload } from '@learning-hub/core/share/plan-view'
import { SharedPlanView } from '../../src/components/share/SharedPlanView'
import { TimeSlider, dayFloor } from '../../src/components/graph/TimeSlider'

function setLanguage(locale: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.localStorage.setItem('language.numerals', JSON.stringify('auto'))
}

beforeEach(async () => {
  cleanup()
  await ensureCatalog('ar')
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
  window.localStorage.removeItem('language.numerals')
})

describe('a component that passes no locale follows the stored language', () => {
  it('renders the compliance panel in Arabic when the store says Arabic', () => {
    setLanguage('ar')
    const { container } = render(<ComplianceChecklistPanel />)
    const text = container.textContent ?? ''
    expect(text).toContain('الامتثال')
    expect(text).not.toContain('Compliance')
  })

  it('renders the copyright panel in Arabic, right to left, when the store says Arabic', () => {
    setLanguage('ar')
    const { container } = render(
      <CopyrightPanel guildId={1} alias="sweep-guild" canModerate={false} />,
    )
    const text = container.textContent ?? ''
    expect(text).toContain('المشاركة وحقوق النشر')
    expect(text).not.toContain('Sharing and copyright')
    expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  })

  it('still renders English when the store says English', () => {
    setLanguage('en')
    const compliance = render(<ComplianceChecklistPanel />)
    expect(compliance.container.textContent ?? '').toContain('Compliance')
    cleanup()
    const copyright = render(<CopyrightPanel guildId={1} alias="sweep-guild" canModerate={false} />)
    expect(copyright.container.textContent ?? '').toContain('Sharing and copyright')
  })
})

/**
 * Structural guard: the 50 files whose consumer passes no locale, or that carry no translator of
 * their own, hold no `locale = 'en'` default, so `undefined` reaches the hook's stored-language
 * fall-through instead of English answering for it.
 *
 * This is a guard, not proof: it cannot show a component renders in the right language, the three
 * renders above do that. It fails when the default comes back in one of these files.
 */
const SWEPT = [
  'app/courses/lesson/LessonDiscussion.tsx',
  'src/components/AdminConsolePanel.tsx',
  'src/components/CertificatePanel.tsx',
  'src/components/CertificateSheet.tsx',
  'src/components/CertificateVerify.tsx',
  'src/components/CommunityItemsPanel.tsx',
  'src/components/CompletionAuditPanel.tsx',
  'src/components/ComplianceChecklistPanel.tsx',
  'src/components/CopyrightPanel.tsx',
  'src/components/CourseAccommodationsPanel.tsx',
  'src/components/CourseAssignmentPanel.tsx',
  'src/components/CourseEnrolmentPanel.tsx',
  'src/components/CourseGradebookPanel.tsx',
  'src/components/CourseGradingPanel.tsx',
  'src/components/CourseLifecyclePanel.tsx',
  'src/components/CourseMarkScalePanel.tsx',
  'src/components/CourseModerationPanel.tsx',
  'src/components/CourseResultPanel.tsx',
  'src/components/CourseSubmissionPanel.tsx',
  'src/components/CourseTeacherSubmissionsPanel.tsx',
  'src/components/EnforcementPanel.tsx',
  'src/components/ExamAttemptsPanel.tsx',
  'src/components/GroupMessagesPanel.tsx',
  'src/components/GuildInvitesPanel.tsx',
  'src/components/GuildJoinRequestsPanel.tsx',
  'src/components/GuildLeavePanel.tsx',
  'src/components/GuildReportsPanel.tsx',
  'src/components/GuildRolesPanel.tsx',
  'src/components/GuildWaitlistPanel.tsx',
  'src/components/LearnerRecordPanel.tsx',
  'src/components/MetacognitionStudio.tsx',
  'src/components/ModerationLogPanel.tsx',
  'src/components/PassMarkPanel.tsx',
  'src/components/PresencePanel.tsx',
  'src/components/SafeguardingPanel.tsx',
  'src/components/SharedDecksPanel.tsx',
  'src/components/SocialLimitsPanel.tsx',
  'src/components/StudyBuddiesPanel.tsx',
  'src/components/TutorRequestsPanel.tsx',
  'src/components/TutorSessionsPanel.tsx',
  'src/components/TutorsPanel.tsx',
  'src/components/VaultAtRestPanel.tsx',
  'src/components/VaultHistoryPanel.tsx',
  'src/components/VaultMetadataNote.tsx',
  'src/components/forms/FormFieldsEditor.tsx',
  'src/components/forms/FormListSearch.tsx',
  'src/components/forms/FormSettingsPanel.tsx',
  'src/components/forms/FormWelcomePanel.tsx',
  'src/components/pages/PageIdentityPanel.tsx',
  'src/components/pages/PrintBlocks.tsx',
  'src/components/public/Reader.tsx',
]

describe('the swept components carry no default', () => {
  it('has no `locale = "en"` in any of the 50 files this list names', () => {
    const root = join(__dirname, '..', '..')
    const offenders = SWEPT.filter((rel) =>
      /locale\s*=\s*'en'/.test(readFileSync(join(root, rel), 'utf8')),
    )
    expect(offenders).toEqual([])
  })
})

/**
 * The second syntax: `locale ?? 'en'` written in the body, where the parameter stays optional and
 * the default is applied where the value is used. #2884's guard scans signature defaults, so it
 * cannot see this shape; #5127 counts it at 28 sites in 25 files.
 *
 * These two renders are the behavioural half. Both components take an optional `locale` and neither
 * reads the stored setting itself, so with the fallback in place an Arabic reader gets English from
 * them and nothing in the tree notices.
 */
describe('a body fallback to English is the same defect as a parameter default', () => {
  const plan = startHerePlan({ decks: 1, cards: 3, reviews: 0, focusSessions: 0, courses: 0 })

  it('renders the start-here panel in the stored language when the caller passes no locale', () => {
    setLanguage('ar')
    const { container } = render(<StartHerePanel plan={plan} />)
    const text = container.textContent ?? ''
    expect(text).toContain('ابدأ من هنا')
    expect(text).not.toContain('Start here')
  })

  it('renders the first-run screen in the stored language when the caller passes no locale', () => {
    setLanguage('ar')
    const { container } = render(
      <FirstRunScreen status={{ hasExistingData: false, preAuthActorId: '' }} onDone={() => {}} />,
    )
    const text = container.textContent ?? ''
    expect(text).toContain('إعداد هذا الجهاز')
    expect(text).not.toContain('Set up this device')
  })
})

/**
 * The shrinking baseline for the second shape. Every entry still carries a `locale ?? 'en'` body
 * fallback; #5127 fixes three files and this is the rest of the 25. The scan walks the whole
 * `src`/`app` tree rather than the list, so a 29th site fails even in a file nobody named, and a
 * baseline file that is fixed without being struck off fails too: the number can only go down.
 */
const BODY_FALLBACK_BASELINE = [
  'app/focus/page.tsx',
  'app/p/[token]/page.tsx',
  'app/review/page.tsx',
  'src/components/NotificationCenter.tsx',
  'src/components/PrivateVaultStudio.tsx',
  'src/components/TermsGlossary.tsx',
  'src/components/VaultAtRestPanel.tsx',
  'src/components/access/AccessGrantPanel.tsx',
  'src/components/cards/CardBrowser.tsx',
  'src/components/cards/CardExplanation.tsx',
  'src/components/consistency/ConsistencyView.tsx',
  'src/components/graph/GraphHistory.tsx',
  'src/components/graph/TimeSlider.tsx',
  'src/components/onboarding/OnboardingTipsPanel.tsx',
  'src/components/share/CopiedPlansPanel.tsx',
  'src/components/share/PlanSharePanel.tsx',
  'src/components/share/ShareWizard.tsx',
  'src/components/share/SharedPlanView.tsx',
  'src/components/tasks/PlanTomorrow.tsx',
  'src/components/tasks/use-tasks-text.ts',
  'src/server/handlers/cards/bulk/route.ts',
  'src/server/handlers/pages/[id]/changes/route.ts',
]

describe('a body fallback to English is not reintroduced', () => {
  it('matches the baseline exactly: no new file carries the shape, and no fixed file stays on the list', () => {
    const root = join(__dirname, '..', '..')
    const shape = /locale\s*\?\?\s*'en'/
    const files: string[] = []
    const walk = (rel: string) => {
      for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
        const child = `${rel}/${entry.name}`
        if (entry.isDirectory()) walk(child)
        else if (/\.tsx?$/.test(entry.name)) files.push(child)
      }
    }
    walk('src')
    walk('app')
    const withShape = files.filter((rel) => shape.test(readFileSync(join(root, rel), 'utf8'))).sort()
    expect(withShape).toEqual([...BODY_FALLBACK_BASELINE].sort())
  })
})

/**
 * The second shape (#5127): the fallback written where the value is used.
 *
 * A component that declares `locale?: string` and then reads `locale ?? 'en'` at the point of use
 * pins itself to English for a caller that omits the prop, which is the same defect the sweep above
 * was about - the stored setting never gets a turn. These renders show the difference: each
 * component below is handed no locale and told, through the store, that the language is Arabic.
 */
const planPayload: SharedPlanPayload = {
  mode: 'plan',
  publishedAt: Date.UTC(2026, 11, 1),
  title: 'Biology',
  courseName: 'Biology',
  blocks: [{ title: 'Biology', dailyTarget: 10 }],
  completion: { done: 3, total: 8 },
  copyAllowed: false,
  notes: ['anyoneWithLink'],
  excluded: ['noteText'],
}

const sliderFrom = Date.UTC(2026, 11, 1)
const sliderTo = Date.UTC(2026, 11, 5)

function renderSlider() {
  return render(
    <TimeSlider
      t={(key) => key}
      from={sliderFrom}
      to={sliderTo}
      value={sliderFrom}
      onChange={() => {}}
      incomplete={false}
    />,
  )
}

describe('a component that writes the fallback in its body follows the stored language', () => {
  it('paints the stored language when the caller passes no locale', () => {
    setLanguage('ar')
    const { container } = render(<SharedPlanView payload={planPayload} />)
    const text = container.textContent ?? ''
    expect(text).toContain('خطة دراسة مشتركة')
    expect(text).not.toContain('A shared study plan')
    expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  })

  it('dates the graph slider in the stored language, in aria-valuetext', () => {
    setLanguage('ar')
    const { getByRole } = renderSlider()
    const expected = formatDate(new Date(dayFloor(sliderFrom)), 'ar')
    expect(getByRole('slider').getAttribute('aria-valuetext')).toBe(expected)
  })

  it('still renders English when the store says English', () => {
    setLanguage('en')
    const plan = render(<SharedPlanView payload={planPayload} />)
    expect(plan.container.textContent ?? '').toContain('A shared study plan')
    cleanup()
    const { getByRole } = renderSlider()
    expect(getByRole('slider').getAttribute('aria-valuetext')).toBe(
      formatDate(new Date(dayFloor(sliderFrom)), 'en'),
    )
  })
})

/**
 * Structural guard for that shape: no file may carry `locale ?? 'en'` outside the baseline below.
 * The matcher is the expression a reader sees, not an AST walk - the point is to catch the next
 * site arriving, and a site is written as text.
 *
 * Every baselined file is a decision, and the count may only go down: a site fixed is fine, a site
 * added to a baselined file fails the test, and a new file carrying one fails too.
 */
const KEPT: Array<{ file: string; sites: number; why: string }> = [
  { file: 'src/components/tasks/use-tasks-text.ts', sites: 1, why: 'falls back from the stored setting it just read' },
  { file: 'src/components/tasks/PlanTomorrow.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/PrivateVaultStudio.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/TermsGlossary.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/cards/CardBrowser.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/cards/CardExplanation.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/NotificationCenter.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/share/ShareWizard.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'app/review/page.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'app/p/[token]/page.tsx', sites: 1, why: 'the locale in scope is the stored setting' },
  { file: 'src/components/VaultAtRestPanel.tsx', sites: 1, why: 'canDisableAtRest is a pure function; every caller passes the resolved locale' },
  { file: 'src/server/handlers/pages/[id]/changes/route.ts', sites: 1, why: 'a server answer has no reader to ask; the page sends the locale it is showing' },
  { file: 'src/server/handlers/cards/bulk/route.ts', sites: 1, why: 'the typed word comes from the client with its locale; no stored setting on this side' },
]

const LOCALE_IN_BODY = /locale\s*\?\?\s*'en'/

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...sourceFiles(abs))
    else if (/\.tsx?$/.test(entry.name)) out.push(abs)
  }
  return out
}

describe('no new locale ?? "en" written in a body', () => {
  it('finds it only where the baseline says, and no more often', () => {
    const root = join(__dirname, '..', '..')
    const found = new Map<string, number>()
    for (const abs of [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'src'))]) {
      const rel = relative(root, abs).split(sep).join('/')
      let sites = 0
      for (const line of readFileSync(abs, 'utf8').split('\n')) {
        const trimmed = line.trim()
        if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) continue
        if (LOCALE_IN_BODY.test(line)) sites += 1
      }
      if (sites > 0) found.set(rel, sites)
    }
    const allowed = new Map(KEPT.map((k) => [k.file, k.sites]))
    const unexpected = [...found]
      .filter(([file, sites]) => sites > (allowed.get(file) ?? 0))
      .map(([file, sites]) => `${file}: ${sites}`)
    expect(unexpected).toEqual([])
    expect(KEPT.filter((k) => !existsSync(join(root, k.file))).map((k) => k.file)).toEqual([])
  })
})
