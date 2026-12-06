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
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { ComplianceChecklistPanel } from '../../src/components/ComplianceChecklistPanel'
import { CopyrightPanel } from '../../src/components/CopyrightPanel'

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
