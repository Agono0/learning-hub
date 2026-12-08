'use client'

/**
 * The publish checks, where a course is being reviewed (spec 20.06 LMS-062, 20.07 LMS-077).
 *
 * Two questions an author asks before a lesson goes out, answered for the lesson they are looking
 * at: does it pass the publish checklist, and do the links it names still resolve. The checklist
 * runs on the draft this page already holds; the link check has to reach the outside world, so the
 * server fetches each link with its bounded fetch and reports what it found. A link that could not
 * be checked is counted, never called broken, and a broken link never blocks publishing on its own.
 *
 * The panel reads the course the studio parsed and stores nothing: no lesson is edited here, and
 * nothing is published from this page.
 */
import React, { useMemo, useState } from 'react'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { apiSend } from '@/lib/transport'
import type { LhcfCourse } from '@learning-hub/core/curriculum'
import { externalLinksOf, lessonDraftOf } from './publish-draft'

/**
 * This panel's own words, in both locales, handed to the translator as its catalog: the page it
 * sits on carries no lane of its own, and a check that a person reads has to read in their language.
 */
const COPY: Record<string, Record<string, string>> = {
  en: {
    'publish_check.title': 'Before this lesson publishes',
    'publish_check.intro':
      'The checklist runs on the lesson as it stands in the course above. Links are fetched from this device’s server, so a link behind a sign-in or a slow host comes back unchecked rather than broken.',
    'publish_check.lesson': 'Lesson',
    'publish_check.run': 'Run the checks',
    'publish_check.running': 'Checking…',
    'publish_check.failed': 'The check did not run. Try again.',
    'publish_check.summary.allowed': 'Every checklist item passes.',
    'publish_check.summary.blocked': '{pass} of {total} checklist items pass.',
    'publish_check.check.title': 'Title',
    'publish_check.check.objective': 'Learning objective',
    'publish_check.check.item': 'Item or exercise',
    'publish_check.check.duration': 'Estimated duration',
    'publish_check.check.language': 'Language tag',
    'publish_check.check.placeholder': 'Unresolved placeholders',
    'publish_check.check.answers': 'Answer keys',
    // Why an item passed or failed, from the checklist's own code (#7903). The count arrives
    // beside the code, so a plural is the catalog's business and not the producer's.
    'publish_check.outcome.titleMissing': 'There is no title.',
    'publish_check.outcome.titleSet': 'The title is set.',
    'publish_check.outcome.objectiveMissing': 'There is no learning objective.',
    'publish_check.outcome.objectives': '{count, plural, one {# objective} other {# objectives}}',
    'publish_check.outcome.itemMissing': 'There is no item or exercise.',
    'publish_check.outcome.items': '{count, plural, one {# item} other {# items}}',
    'publish_check.outcome.durationOutOfRange': 'The duration is outside the allowed range.',
    'publish_check.outcome.duration': '{count, plural, one {# minute} other {# minutes}}',
    'publish_check.outcome.languageMissing': 'The language tag is missing or not supported.',
    'publish_check.outcome.languageMixed': 'The lesson is declared mixed.',
    'publish_check.outcome.languageTag': 'The language tag is {tag}.',
    'publish_check.outcome.placeholders':
      '{count, plural, one {# unresolved placeholder} other {# unresolved placeholders}}',
    'publish_check.outcome.placeholdersNone': 'There is no placeholder text.',
    'publish_check.outcome.answersMissing':
      'No correct answer on {count, plural, one {# exercise} other {# exercises}}.',
    'publish_check.outcome.answersNotNeeded': 'Free text only, so no answer key is needed.',
    'publish_check.outcome.answersComplete': 'Every exercise has an answer.',
    'publish_check.links.title': 'Links',
    'publish_check.links.none': 'This lesson names no links.',
    'publish_check.links.summary': '{checked} links checked, {notChecked} not checked.',
    'publish_check.links.blocking': 'A link inside the course does not resolve.',
    'publish_check.state.ok': 'resolves',
    'publish_check.state.broken': 'broken',
    'publish_check.state.unverified': 'unverified',
    'publish_check.state.missing-media': 'missing media',
    'publish_check.state.outside-course': 'outside the course',
    'publish_check.state.loop': 'redirect loop',
    'publish_check.state.not-checked': 'not checked',
  },
  ar: {
    'publish_check.title': 'قبل نشر هذا الدرس',
    'publish_check.intro':
      'تسري القائمة على الدرس كما هو في المقرر أعلاه. تُجلب الروابط من خادم هذا الجهاز، فالرابط الذي يحتاج تسجيل دخول أو يقع على خادم بطيء يعود غير مفحوص، لا مكسورًا.',
    'publish_check.lesson': 'الدرس',
    'publish_check.run': 'شغّل الفحص',
    'publish_check.running': 'جارٍ الفحص…',
    'publish_check.failed': 'لم يُنفَّذ الفحص. جرّب مرة أخرى.',
    'publish_check.summary.allowed': 'كل بنود القائمة ناجحة.',
    'publish_check.summary.blocked': '{pass} من {total} من بنود القائمة ناجحة.',
    'publish_check.check.title': 'العنوان',
    'publish_check.check.objective': 'هدف التعلّم',
    'publish_check.check.item': 'بند أو تمرين',
    'publish_check.check.duration': 'المدة المتوقعة',
    'publish_check.check.language': 'وسم اللغة',
    'publish_check.check.placeholder': 'نصوص مؤقتة لم تُستبدل',
    'publish_check.check.answers': 'مفاتيح الإجابات',
    'publish_check.outcome.titleMissing': 'مفيش عنوان.',
    'publish_check.outcome.titleSet': 'العنوان موجود.',
    'publish_check.outcome.objectiveMissing': 'مفيش هدف تعلّم.',
    'publish_check.outcome.objectives':
      '{count, plural, zero {مفيش أهداف} one {هدف واحد} two {هدفين} few {# أهداف} many {# هدف} other {# هدف}}',
    'publish_check.outcome.itemMissing': 'مفيش بند ولا تمرين.',
    'publish_check.outcome.items':
      '{count, plural, zero {مفيش بنود} one {بند واحد} two {بندين} few {# بنود} many {# بند} other {# بند}}',
    'publish_check.outcome.durationOutOfRange': 'المدة برة المدى المسموح.',
    'publish_check.outcome.duration':
      '{count, plural, zero {صفر دقايق} one {دقيقة واحدة} two {دقيقتين} few {# دقايق} many {# دقيقة} other {# دقيقة}}',
    'publish_check.outcome.languageMissing': 'وسم اللغة ناقص أو مش مدعوم.',
    'publish_check.outcome.languageMixed': 'الدرس معرّف إنه مختلط.',
    'publish_check.outcome.languageTag': 'وسم اللغة {tag}.',
    'publish_check.outcome.placeholders':
      '{count, plural, zero {مفيش نصوص مؤقتة} one {نص مؤقت واحد} two {نصين مؤقتين} few {# نصوص مؤقتة} many {# نص مؤقت} other {# نص مؤقت}}',
    'publish_check.outcome.placeholdersNone': 'مفيش نصوص مؤقتة.',
    'publish_check.outcome.answersMissing':
      'مفيش إجابة صحيحة في {count, plural, zero {صفر تمارين} one {تمرين واحد} two {تمرينين} few {# تمارين} many {# تمرين} other {# تمرين}}.',
    'publish_check.outcome.answersNotNeeded': 'التمارين كلها نص حر، فمش محتاجة مفتاح إجابة.',
    'publish_check.outcome.answersComplete': 'كل تمرين له إجابة.',
    'publish_check.links.title': 'الروابط',
    'publish_check.links.none': 'لا يذكر هذا الدرس أي روابط.',
    'publish_check.links.summary': 'فُحص {checked} رابطًا، ولم يُفحص {notChecked}.',
    'publish_check.links.blocking': 'هناك رابط داخل المقرر لا يُفتح.',
    'publish_check.state.ok': 'يُفتح',
    'publish_check.state.broken': 'مكسور',
    'publish_check.state.unverified': 'غير مؤكد',
    'publish_check.state.missing-media': 'وسائط مفقودة',
    'publish_check.state.outside-course': 'خارج المقرر',
    'publish_check.state.loop': 'تحويل دائري',
    'publish_check.state.not-checked': 'لم يُفحص',
  },
}

interface ChecklistRow {
  item: string
  pass: boolean
  outcome?: string
  count?: number
  tag?: string
  reason: string
}

interface Finding {
  kind: string
  target: string
  state: string
  blocking: boolean
}

interface LinkReport {
  findings: Finding[]
  notChecked: number
  blocking: boolean
}

interface PublishCheckResponse {
  allowed: boolean
  results: ChecklistRow[]
}

interface LinkCheckResponse {
  report: LinkReport
}

export function PublishCheckPanel({ course }: { course: LhcfCourse }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale, COPY)
  const lessons = useMemo(() => course.modules.flatMap((module) => module.lessons), [course])
  const [slug, setSlug] = useState(lessons[0]?.slug ?? '')
  const lesson = lessons.find((candidate) => candidate.slug === slug) ?? lessons[0]
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [check, setCheck] = useState<{ allowed: boolean; results: ChecklistRow[] } | null>(null)
  const [links, setLinks] = useState<LinkReport | null>(null)

  const run = async () => {
    if (!lesson) return
    setBusy(true)
    setFailed(false)
    setCheck(null)
    setLinks(null)
    try {
      const published = await apiSend<PublishCheckResponse>('/api/course-authoring', 'POST', {
        action: 'publish.check',
        lesson: lessonDraftOf(lesson, course),
      })
      setCheck({ allowed: published.allowed, results: published.results })
      const urls = externalLinksOf(lesson)
      if (urls.length === 0) {
        setLinks({ findings: [], notChecked: 0, blocking: false })
      } else {
        const linked = await apiSend<LinkCheckResponse>('/api/course-authoring', 'POST', {
          action: 'link.check',
          lessonTitle: lesson.title,
          urls,
        })
        setLinks(linked.report)
      }
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  // Why an item passed or failed, from the code the checklist answers with (#7903). A row from a
  // server that sends no code keeps its sentence, which is what every row showed before.
  function outcomeText(row: ChecklistRow): string {
    const count = row.count ?? 0
    switch (row.outcome) {
      case 'titleMissing':
        return t('publish_check.outcome.titleMissing')
      case 'titleSet':
        return t('publish_check.outcome.titleSet')
      case 'objectiveMissing':
        return t('publish_check.outcome.objectiveMissing')
      case 'objectives':
        return t('publish_check.outcome.objectives', { count })
      case 'itemMissing':
        return t('publish_check.outcome.itemMissing')
      case 'items':
        return t('publish_check.outcome.items', { count })
      case 'durationOutOfRange':
        return t('publish_check.outcome.durationOutOfRange')
      case 'duration':
        return t('publish_check.outcome.duration', { count })
      case 'languageMissing':
        return t('publish_check.outcome.languageMissing')
      case 'languageMixed':
        return t('publish_check.outcome.languageMixed')
      case 'languageTag':
        return t('publish_check.outcome.languageTag', { tag: row.tag ?? '' })
      case 'placeholders':
        return t('publish_check.outcome.placeholders', { count })
      case 'placeholdersNone':
        return t('publish_check.outcome.placeholdersNone')
      case 'answersMissing':
        return t('publish_check.outcome.answersMissing', { count })
      case 'answersNotNeeded':
        return t('publish_check.outcome.answersNotNeeded')
      case 'answersComplete':
        return t('publish_check.outcome.answersComplete')
      default:
        return row.reason
    }
  }

  if (lessons.length === 0) return null
  const passing = check ? check.results.filter((row) => row.pass).length : 0
  const checked = links ? links.findings.filter((row) => row.state !== 'not-checked').length : 0

  return (
    <section className="space-y-2 rounded-xl border border-border-subtle p-3">
      <h3 className="text-sm font-semibold">{t('publish_check.title')}</h3>
      <p className="text-xs opacity-80">{t('publish_check.intro')}</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex-1 text-xs">
          <span className="mb-1 block opacity-80">{t('publish_check.lesson')}</span>
          <select
            className="input w-full"
            value={lesson?.slug ?? ''}
            onChange={(e) => {
              setSlug(e.target.value)
              setCheck(null)
              setLinks(null)
              setFailed(false)
            }}
          >
            {lessons.map((candidate) => (
              <option key={candidate.slug} value={candidate.slug}>
                {candidate.title}
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary" loading={busy} disabled={busy} onClick={() => void run()}>
          {busy ? t('publish_check.running') : t('publish_check.run')}
        </Button>
      </div>

      {failed && (
        <p className="text-xs text-danger-text" role="alert">
          {t('publish_check.failed')}
        </p>
      )}

      {check && (
        <div className="space-y-1" role="status">
          <p className="text-sm font-medium">
            {check.allowed
              ? t('publish_check.summary.allowed')
              : t('publish_check.summary.blocked', {
                  pass: passing,
                  total: check.results.length,
                })}
          </p>
          <ul className="space-y-1 text-xs">
            {check.results.map((row) => (
              <li key={row.item} className="flex gap-2">
                <span aria-hidden="true">{row.pass ? '✓' : '✗'}</span>
                <span>
                  <span className="font-medium">{t(`publish_check.check.${row.item}`)}</span>
                  {': '}
                  {outcomeText(row)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {links && (
        <div className="space-y-1">
          <h4 className="text-sm font-medium">{t('publish_check.links.title')}</h4>
          {links.findings.length === 0 ? (
            <p className="text-xs opacity-80">{t('publish_check.links.none')}</p>
          ) : (
            <>
              <p className="text-xs opacity-80">
                {t('publish_check.links.summary', {
                  checked,
                  notChecked: links.notChecked,
                })}
              </p>
              {links.blocking && (
                <p className="text-xs font-medium" role="alert">
                  {t('publish_check.links.blocking')}
                </p>
              )}
              <ul className="space-y-1 text-xs">
                {links.findings.map((finding) => (
                  <li key={`${finding.kind}:${finding.target}`} className="flex flex-wrap gap-1">
                    <span className="break-all font-mono">{finding.target}</span>
                    <span className="opacity-80">{t(`publish_check.state.${finding.state}`)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  )
}
