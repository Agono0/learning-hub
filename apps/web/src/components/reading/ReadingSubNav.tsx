'use client'

/**
 * The five screens of the reading surface, one click apart (slice S15, READ-1).
 *
 * Studio, tools, lists and split each existed as a route a reader could only reach by typing its URL:
 * `href="/reading/studio"` appeared nowhere in the app, and `/reading/tools` linked to itself. The
 * shelf is the surface's home, so the way into the other four belongs on it, and every one of the five
 * renders this nav so the set is a set rather than one screen with three orphans beside it.
 *
 * The current screen is passed in rather than read from `usePathname`: the five pages already know
 * which one they are, and a prop keeps the component renderable without a router around it.
 */
import Link from 'next/link'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export interface ReadingSubNavProps {
  /** The href of the screen rendering the nav; it is marked as the current one. */
  current: string
}

const ITEMS = [
  { href: '/reading', key: 'l6.nav.shelf' },
  { href: '/reading/studio', key: 'l6.nav.studio' },
  { href: '/reading/lists', key: 'l6u.lists.pageTitle' },
  { href: '/reading/split', key: 'l6m.split.pageTitle' },
  { href: '/reading/tools', key: 'l6.nav.tools' },
  // Highlights had one way in: a card at the foot of the shelf. Pen settings had none at all, so
  // `/reading/pen` was a screen only a typed URL could open.
  { href: '/reading/highlights', key: 's5rv5y.hl.title' },
  { href: '/reading/inbox', key: 'l18.inbox.title' },
  // Review mode had no way in either: the route existed and nothing linked to it.
  { href: '/reading/review', key: 'review.page.title' },
  { href: '/reading/pen', key: 'pen.title' },
] as const

export function ReadingSubNav({ current }: ReadingSubNavProps) {
  const { t } = useReadingTranslator()
  return (
    <nav aria-label={t('l6.nav.label')} data-testid="reading-sub-nav">
      <ul className="flex flex-wrap items-center gap-1.5">
        {ITEMS.map((item) => {
          const active = item.href === current
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm ${
                  active
                    ? 'bg-neutral-100 font-medium text-secondary dark:bg-(--hub-panel)'
                    : 'text-tertiary hover:text-secondary'
                }`}
              >
                {t(item.key)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
