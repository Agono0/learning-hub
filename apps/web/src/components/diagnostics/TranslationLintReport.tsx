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
import { counted } from './counted'
import { useStoredSetting } from '@/lib/settings-store'
import type { UncheckedCopySource } from './unchecked-copy'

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
    checked: (n: number) =>
      counted('{n, plural, one {# message checked} other {# messages checked}}', 'en', n),
    errors: (n: number) =>
      counted(
        '{n, plural, one {# error that blocks a build} other {# errors that block a build}}',
        'en',
        n,
      ),
    warnings: (n: number) => counted('{n, plural, one {# warning} other {# warnings}}', 'en', n),
    cleanTitle: 'No blocking errors',
    cleanBody: 'Every message parses. Warnings, if any, are listed in the build output.',
    listIntro: 'First errors, by message key:',
    arabicTitle: 'Arabic coverage',
    arabicAll: (n: number) =>
      counted(
        '{n, plural, one {The lane has every key in Arabic.} other {All # lanes have every key in Arabic.}}',
        'en',
        n,
      ),
    arabicMissing: (lane: string, missing: number, keys: number) =>
      `${lane}: ${counted('{missing} of {keys, plural, one {# key has} other {# keys have}} no Arabic', 'en', { missing, keys })}`,
  },
  ar: {
    title: 'الترجمات',
    intro: 'كل رسالة إنجليزية في التطبيق، بعد فحصها بحثًا عن الأخطاء التي تكسر الجملة.',
    checked: (n: number) =>
      counted(
        '{n, plural, zero {لم تُفحص أي رسالة} one {تم فحص رسالة واحدة} two {تم فحص رسالتين} few {تم فحص # رسائل} many {تم فحص # رسالة} other {تم فحص # رسالة}}',
        'ar',
        n,
      ),
    errors: (n: number) =>
      counted(
        '{n, plural, zero {لا أخطاء توقف البناء} one {خطأ واحد يوقف البناء} two {خطآن يوقفان البناء} few {# أخطاء توقف البناء} many {# خطأً يوقف البناء} other {# خطأ يوقف البناء}}',
        'ar',
        n,
      ),
    warnings: (n: number) =>
      counted(
        '{n, plural, zero {لا تحذيرات} one {تحذير واحد} two {تحذيران} few {# تحذيرات} many {# تحذيرًا} other {# تحذير}}',
        'ar',
        n,
      ),
    cleanTitle: 'لا أخطاء تمنع البناء',
    cleanBody: 'كل الرسائل سليمة التركيب. التحذيرات، إن وُجدت، تظهر في مخرجات البناء.',
    listIntro: 'أول الأخطاء بحسب مفتاح الرسالة:',
    arabicTitle: 'تغطية العربية',
    arabicAll: (n: number) =>
      counted(
        '{n, plural, zero {لا مسارات} one {المسار الوحيد فيه كل المفاتيح بالعربية.} two {كل المسارين فيهما كل المفاتيح بالعربية.} few {كل المسارات (#) فيها كل المفاتيح بالعربية.} many {كل المسارات (#) فيها كل المفاتيح بالعربية.} other {كل المسارات (#) فيها كل المفاتيح بالعربية.}}',
        'ar',
        n,
      ),
    arabicMissing: (lane: string, missing: number, keys: number) =>
      `${lane}: ${counted('{missing} من {keys, plural, zero {# مفاتيح} one {مفتاح واحد} two {مفتاحين} few {# مفاتيح} many {# مفتاحًا} other {# مفتاح}} بلا ترجمة عربية', 'ar', { missing, keys })}`,
  },
} as const

export function TranslationLintReport({
  total,
  errorCount,
  warningCount,
  findings,
  lanes,
  laneCount,
  unchecked,
}: {
  lanes: readonly LaneCoverage[]
  laneCount: number
  total: number
  errorCount: number
  warningCount: number
  findings: readonly LintFinding[]
  unchecked: readonly UncheckedCopySource[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  const words = COPY[lang]
  return (
    <div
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
        <Badge tone={warningCount > 0 ? 'warning' : 'neutral'}>
          {words.warnings(warningCount)}
        </Badge>
      </div>
      {errorCount === 0 ? (
        <EmptyState title={words.cleanTitle}>{words.cleanBody}</EmptyState>
      ) : (
        <Callout tone="warning">
          <p className="text-sm">{words.listIntro}</p>
          <ul className="mt-2 space-y-1 text-xs">
            {findings.map((f, i) => (
              <li key={`${f.key}-${i}`} dir="ltr" className="font-mono [overflow-wrap:anywhere]">
                <span className="break-all">{f.key}</span>
                {': '}
                {f.rule}, {f.message}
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
              <li key={row.lane} dir="ltr" className="font-mono [overflow-wrap:anywhere]">
                {words.arabicMissing(row.lane, row.missing, row.keys)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-2" data-testid="unchecked-copy">
        {/*
          English only, on purpose. The Arabic for this section is the other side's to write, in one
          batch with the rest of the copy (#2587), so it states the fact in English rather than
          claiming a translation it does not have. The keys it needs are
          diagnostics.translations.unchecked.title, .intro and .shape for the two shapes below.
        */}
        <h2 className="text-sm font-medium">Not checked on this page</h2>
        <p className="text-sm text-secondary">
          The counts above cover the lane catalogs only. The {unchecked.length} sources below carry
          interface copy in a mechanism this page does not read, so their words are neither linted
          nor counted as missing.
        </p>
        <ul dir="ltr" className="space-y-1 text-xs font-mono [overflow-wrap:anywhere]">
          {unchecked.map((source) => (
            <li key={source.path}>
              {source.path}
              <span className="font-sans text-secondary"> ({source.shape})</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
