'use client'

/**
 * Entry points from Settings > Developer to four screens that were only reachable by typing the
 * address: the embed site list, the feature flag list, the direction audit and the translation lint. Copy is in both
 * interface languages here because the shared settings catalogs belong to another lane.
 */
import Link from 'next/link'
import { useStoredSetting } from '@/lib/settings-store'

const LINKS = [
  {
    href: '/settings/embeds',
    en: ['Embeds', 'Which sites can appear inside a frame.'],
    ar: ['التضمين', 'المواقع التي يمكن عرضها داخل إطار.'],
  },
  {
    href: '/diagnostics/flags',
    en: ['Feature flags', 'Declared flags, kill switches and list hygiene.'],
    ar: ['مفاتيح الميزات', 'المفاتيح المعلنة ومفاتيح الإيقاف وسلامة القائمة.'],
  },
  {
    href: '/diagnostics/direction',
    en: ['Direction audit', 'Find physical left and right classes in a snippet.'],
    ar: ['فحص الاتجاه', 'اكتشاف أصناف اليمين واليسار الفيزيائية في مقطع كود.'],
  },
  {
    href: '/diagnostics/translations',
    en: ['Translations', 'Lint every English message in the catalog.'],
    ar: ['الترجمات', 'فحص كل رسالة إنجليزية في الفهرس.'],
  },
] as const

export function DeveloperToolLinks() {
  const locale = useStoredSetting<string>('language.locale')
  const lang = locale === 'ar' ? 'ar' : 'en'
  return (
    <ul className="space-y-2" data-testid="developer-tool-links">
      {LINKS.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="block rounded-xl border border-neutral-200 bg-white p-4 text-sm hover:bg-neutral-50 dark:border-hub-border dark:bg-hub-panel dark:hover:bg-hub-panel-2"
          >
            <span className="font-medium">{item[lang][0]}</span>
            <span className="ms-2 text-tertiary">{item[lang][1]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
