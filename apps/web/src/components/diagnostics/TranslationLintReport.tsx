'use client'

/**
 * The translation lint report (FMT-004): how many English messages were checked, how many carry an
 * error that blocks a build, how many only warn, and the first errors by key so a translator can go
 * straight to them. The numbers are computed by the page that renders this; this file only says
 * them, in the person's interface language. Copy lives here, in both languages, because the shared
 * diagnostics catalogs belong to another lane.
 */
import { Languages } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'

export interface LaneCoverage {
  lane: string
  keys: number
  missing: number
}

export interface LintFinding {
  key: string
  rule: string
  message: string
}

const COPY = {
  en: {
    title: 'Translations',
    intro: 'Every English message in the app, checked for the mistakes that break a sentence.',
    checked: (n: number) => `${n.toLocaleString('en')} messages checked`,
    errors: (n: number) => `${n.toLocaleString('en')} errors that block a build`,
    warnings: (n: number) => `${n.toLocaleString('en')} warnings`,
    cleanTitle: 'No blocking errors',
    cleanBody: 'Every message parses. Warnings, if any, are listed in the build output.',
    listIntro: 'First errors, by message key:',
    arabicTitle: 'Arabic coverage',
    arabicAll: (n: number) => `All ${n} lanes have every key in Arabic.`,
    arabicMissing: (lane: string, missing: number, keys: number) =>
      `${lane}: ${missing} of ${keys} keys have no Arabic`,
  },
  ar: {
    title: 'الترجمات',
    intro: 'كل رسالة إنجليزية في التطبيق، بعد فحصها بحثًا عن الأخطاء التي تكسر الجملة.',
    checked: (n: number) => `تم فحص ${n.toLocaleString('ar-EG')} رسالة`,
    errors: (n: number) => `${n.toLocaleString('ar-EG')} أخطاء توقف البناء`,
    warnings: (n: number) => `${n.toLocaleString('ar-EG')} تحذيرات`,
    cleanTitle: 'لا أخطاء تمنع البناء',
    cleanBody: 'كل الرسائل سليمة التركيب. التحذيرات، إن وُجدت، تظهر في مخرجات البناء.',
    listIntro: 'أول الأخطاء بحسب مفتاح الرسالة:',
    arabicTitle: 'تغطية العربية',
    arabicAll: (n: number) => `كل المسارات (${n.toLocaleString('ar-EG')}) فيها كل المفاتيح بالعربية.`,
    arabicMissing: (lane: string, missing: number, keys: number) =>
      `${lane}: ${missing.toLocaleString('ar-EG')} من ${keys.toLocaleString('ar-EG')} مفتاحًا بلا ترجمة عربية`,
  },
} as const

export function TranslationLintReport({
  total,
  errorCount,
  warningCount,
  findings,
  lanes,
  laneCount,
}: {
  lanes: readonly LaneCoverage[]
  laneCount: number
  total: number
  errorCount: number
  warningCount: number
  findings: readonly LintFinding[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  return (
    <main
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      data-testid="translation-lint-report"
    >
      <PageHeader
        title={words.title}
        subtitle={words.intro}
        icon={<Languages className="h-5 w-5" />}
      />
      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">{words.checked(total)}</Badge>
        <Badge tone={errorCount > 0 ? 'danger' : 'neutral'}>{words.errors(errorCount)}</Badge>
        <Badge tone={warningCount > 0 ? 'warning' : 'neutral'}>{words.warnings(warningCount)}</Badge>
      </div>
      {errorCount === 0 ? (
        <EmptyState title={words.cleanTitle}>{words.cleanBody}</EmptyState>
      ) : (
        <Callout tone="warning">
          <p className="text-sm">{words.listIntro}</p>
          <ul className="mt-2 space-y-1 text-xs">
            {findings.map((f, i) => (
              <li key={`${f.key}-${i}`} dir="ltr" className="font-mono break-all">
                {f.key}: {f.rule}, {f.message}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      <section className="space-y-2">
        <h2 className="text-sm font-medium">{words.arabicTitle}</h2>
        {lanes.length === 0 ? (
          <p className="text-sm text-secondary">{words.arabicAll(laneCount)}</p>
        ) : (
          <ul className="space-y-1 text-xs">
            {lanes.slice(0, 40).map((row) => (
              <li key={row.lane} dir="ltr" className="font-mono break-all">
                {words.arabicMissing(row.lane, row.missing, row.keys)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
