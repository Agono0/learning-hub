/**
 * Arabic navigation render, for measuring what a longer label does to the layout.
 *
 * The labels come from the real translator (`createTranslator('ar').t`) passed to the real
 * `BranchedNav`, so this is the actual Arabic string for every destination, not an English render
 * with `dir={locale === 'ar' ? 'rtl' : 'ltr'}`. The wrappers copy the shell's own classes for the sidebar, the phone tab bar and
 * the phone sheet, because a page rendered outside its container manufactures spacing defects.
 */
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import Link from 'next/link'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { BranchedNav } from '@/components/nav/BranchedNav'
import { NAV, PRIMARY_NAV_ITEMS, navItemShortLabel } from '@/components/nav'

const locale = process.env.NAV_LOCALE === 'en' ? 'en' : 'ar'
const translator = createTranslator(locale)
const t = translator.t

const allGroups = NAV.map((group) => group.group)

const sidebar = (collapsed: string[]): string =>
  renderToStaticMarkup(
    <aside
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-y-0 start-0 z-20 hidden w-60 print:hidden flex-col border-e border-neutral-200 bg-white backdrop-blur lg:flex dark:border-(--hub-border) dark:bg-(--hub-sunken)"
    >
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <span className="text-sm font-semibold">Learning HUB</span>
      </div>
      <nav aria-label={t('shell.aria.main')} className="flex-1 overflow-y-auto px-2 pb-4">
        <BranchedNav pathname="/diagnostics" collapsed={collapsed} t={t} className="space-y-2" />
      </nav>
    </aside>,
  )

const tabBar = (): string =>
  renderToStaticMarkup(
    <nav
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      aria-label={t('shell.aria.primary')}
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 print:hidden border-t border-neutral-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-(--hub-border) dark:bg-(--hub-sunken)/92"
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className="relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-tertiary"
          >
            <Icon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{navItemShortLabel(item, t)}</span>
          </Link>
        )
      })}
      <span className="relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-tertiary">
        <span className="h-5 w-5" />
        <span className="max-w-full truncate px-1">{t('shell.more')}</span>
      </span>
    </nav>,
  )

const sheet = (): string =>
  renderToStaticMarkup(
    <div
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 overflow-y-auto bg-white p-4"
    >
      <nav aria-label={t('shell.aria.allSections')} className="px-4 pb-2">
        <BranchedNav variant="sheet" pathname="/diagnostics" t={t} className="space-y-1" />
      </nav>
    </div>,
  )

const page = (body: string, extra: string): string =>
  `<!doctype html><html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link rel="stylesheet" href="./panel.css"><style>${extra}</style></head><body>${body}</body></html>`

const OUT = import.meta.dirname

writeFileSync(path.join(OUT, `nav-sidebar-expanded-${locale}.html`), page(sidebar([]), ''))
writeFileSync(path.join(OUT, `nav-sidebar-collapsed-${locale}.html`), page(sidebar(allGroups), ''))
writeFileSync(path.join(OUT, `nav-tabbar-${locale}.html`), page(tabBar(), 'body{min-height:844px}'))
writeFileSync(path.join(OUT, `nav-sheet-${locale}.html`), page(sheet(), ''))

console.log('nav variants written; groups:', allGroups.join(' | '))
