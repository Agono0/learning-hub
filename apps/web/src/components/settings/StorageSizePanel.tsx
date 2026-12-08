'use client'

/**
 * Settings > Storage: how much room this device's database takes, and what happens when it fills
 * (spec 22/10 REL-1101 … REL-1108, 22/19 REL-2101 … REL-2105).
 *
 * The panel states the file's total, the pages in use and the pages a cleanup could return, names
 * the largest tables when the database can report them, and says which state free space is in. It
 * reads and never writes: nothing here vacuums, and nothing here deletes a learner's work to make
 * room.
 *
 * The numbers come from `/api/settings/storage-size`, which asks SQLite for its own page counts.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentNumerals } from '@/lib/format'

/**
 * This panel's own words, in both locales, handed to the translator as its catalog: the storage
 * page reads the shared lanes, and this panel's copy is new work that lives here.
 */
const COPY: Record<string, Record<string, string>> = {
  en: {
    'storage_size.title': 'Database size',
    'storage_size.intro':
      'The file this device keeps your work in. Free pages are space a cleanup could return.',
    'storage_size.loading': 'Reading the file size…',
    'storage_size.failed': 'The size of the file could not be read.',
    'storage_size.total': 'File size',
    'storage_size.used': 'In use',
    'storage_size.free': 'Free pages',
    'storage_size.freeShare': '{percent}% of the file is free pages.',
    'storage_size.vacuum': 'A cleanup would return a meaningful amount of space.',
    'storage_size.tables': 'Largest tables',
    'storage_size.tableRow': '{rows} rows · {size}',
    'storage_size.state.ok': 'There is room to keep working.',
    'storage_size.state.near': 'Free space is low. New work still saves.',
    'storage_size.state.at-limit':
      'This device is out of space for new work. Nothing you saved is deleted.',
  },
  ar: {
    'storage_size.title': 'حجم قاعدة البيانات',
    'storage_size.intro':
      'الملف الذي يحفظ فيه هذا الجهاز عملك. الصفحات الحرة مساحة يمكن أن يعيدها التنظيف.',
    'storage_size.loading': 'جارٍ قراءة حجم الملف…',
    'storage_size.failed': 'تعذّرت قراءة حجم الملف.',
    'storage_size.total': 'حجم الملف',
    'storage_size.used': 'المستخدم',
    'storage_size.free': 'صفحات حرة',
    'storage_size.freeShare': '{percent}% من الملف صفحات حرة.',
    'storage_size.vacuum': 'التنظيف سيعيد مساحة معتبرة.',
    'storage_size.tables': 'أكبر الجداول',
    'storage_size.tableRow': '{rows} صفًا · {size}',
    'storage_size.state.ok': 'هناك متسع لمواصلة العمل.',
    'storage_size.state.near': 'المساحة الحرة قليلة. العمل الجديد يُحفظ رغم ذلك.',
    'storage_size.state.at-limit': 'لا توجد مساحة لعمل جديد على هذا الجهاز. لا يُحذف شيء مما حفظته.',
  },
}

interface TableSizeRow {
  table: string
  rows: number
  bytes: number
}

interface SizeReport {
  totalBytes: number
  usedBytes: number
  freeBytes: number
  tables: TableSizeRow[]
  freeShare: number
  vacuumWorthwhile: boolean
}

interface SizeResponse {
  ok: boolean
  report: SizeReport
  advice: { state: 'ok' | 'near' | 'at-limit' }
}

/** Human-readable bytes with the reader's digits, isolated so an RTL line keeps the unit in place. */
function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1024 * 1024) {
    return `\u2066${formatNumber(bytes / (1024 * 1024), locale, { maximumFractionDigits: 1 }, currentNumerals())} MB\u2069`
  }
  return `\u2066${formatNumber(Math.ceil(bytes / 1024), locale, undefined, currentNumerals())} KB\u2069`
}

export function StorageSizePanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale, COPY)
  const size = useQuery({
    queryKey: ['storage-size'],
    queryFn: () => apiGet<SizeResponse>('/api/settings/storage-size'),
  })

  const report = size.data?.report
  const advice = size.data?.advice

  return (
    <section className="space-y-2 rounded-xl border border-border-subtle p-3">
      <h2 className="text-sm font-semibold">{t('storage_size.title')}</h2>
      <p className="text-xs opacity-80">{t('storage_size.intro')}</p>
      {size.isPending && <p className="text-sm opacity-80">{t('storage_size.loading')}</p>}
      {size.isError && (
        <p className="text-sm text-danger-text" role="alert">
          {t('storage_size.failed')}
        </p>
      )}
      {report && advice && (
        <div className="space-y-2 text-sm">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
            <dt className="opacity-80">{t('storage_size.total')}</dt>
            <dd className="font-medium">{formatBytes(report.totalBytes, locale)}</dd>
            <dt className="opacity-80">{t('storage_size.used')}</dt>
            <dd className="font-medium">{formatBytes(report.usedBytes, locale)}</dd>
            <dt className="opacity-80">{t('storage_size.free')}</dt>
            <dd className="font-medium">{formatBytes(report.freeBytes, locale)}</dd>
          </dl>
          <p className="text-xs opacity-80">
            {t('storage_size.freeShare', {
              percent: formatNumber(
                report.freeShare * 100,
                locale,
                { maximumFractionDigits: 0 },
                currentNumerals(),
              ),
            })}
          </p>
          {report.vacuumWorthwhile && <p className="text-xs">{t('storage_size.vacuum')}</p>}
          <p className="text-xs" role="status">
            {t(`storage_size.state.${advice.state}`)}
          </p>
          {report.tables.length > 0 && (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold">{t('storage_size.tables')}</h3>
              <ul className="space-y-0.5 text-xs">
                {report.tables.map((row) => (
                  <li key={row.table} className="flex flex-wrap justify-between gap-2">
                    <span className="font-mono break-all">{row.table}</span>
                    <span className="opacity-80">
                      {t('storage_size.tableRow', {
                        rows: row.rows,
                        size: formatBytes(row.bytes, locale),
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
