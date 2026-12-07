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
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { ComplianceChecklistPanel } from '../../src/components/ComplianceChecklistPanel'
import { CopyrightPanel } from '../../src/components/CopyrightPanel'
import { startHerePlan } from '@learning-hub/core/first-run/start-here'
import { StartHerePanel } from '../../src/components/FirstRunChecklist'
import { FirstRunScreen } from '../../src/components/FirstRunGate'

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
