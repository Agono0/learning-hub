'use client'

/**
 * The settings drawer: the settings destinations as a surface over the page, instead of a trip to
 * `/settings` and back.
 *
 * Why a drawer and not a page: the settings a person changes mid-session are chosen while they are
 * looking at what those settings change, and the page takes the screen away to offer them. This
 * keeps the page underneath and opens from the inline-start edge, the side the app's other
 * overlays open from, mirrored in RTL by `start-0`.
 *
 * The chrome is one flex column in three rows - header, scroll area, footer - which is what makes
 * the two clipping defects structurally impossible here rather than merely not-yet-seen:
 *
 * - the header carries the title and the close control and pads its own top by the device's safe
 *   area, so a notch cannot cut the title and nothing scrolls under it;
 * - the scroll area is the only thing that scrolls. `min-h-0` is the part that matters: a flex
 *   child defaults to `min-height: auto` and refuses to shrink below its content, so without it the
 *   list would grow the panel and the last row would end up under the footer. With it, the first
 *   card starts below the header and the last row ends above the footer at every scroll position;
 * - the footer holds the one action that leaves the drawer for the full screen, and pads its own
 *   bottom by the safe area.
 *
 * Where it sits: the panel covers the shell's phone header and tab bar rather than sitting under
 * them, so it reads none of the measured chrome heights - the content it has to clear is its own
 * header and footer, which the column above handles. It is a phone surface and mounts at no other
 * width: the dialog carries `md:hidden`, the same rule the "More" sheet uses. Its trigger is the
 * phone header's, so from `md` up a drawer would be a surface with no control that opens it, and
 * `/settings` is the settings destination there, through the sidebar's own link.
 *
 * Copy: every word comes from a key that already exists in both interface languages. The rows are
 * `navItemLabel` over the same `NAV` list every navigation surface renders, so a label can never
 * say something different from the place it opens, and the two cards use the dashboard's own
 * Momentum title and the navigation's Analytics label. This surface adds no copy and no
 * translation debt.
 */
import Link from 'next/link'
import { useId, useRef } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { FocusTrap } from '@/ui/FocusTrap'
import { IconButton } from '@/ui/IconButton'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { ALL_NAV_ITEMS, navItemLabel } from '../nav'
import './settings-lane-catalogs'

/** The two number screens, titled the way the dashboard and the navigation already title them. */
const CARDS = [
  { href: '/metrics', key: 'dash.widget.analytics-glimpse', fallback: 'Momentum' },
  { href: '/analytics', key: 'shell.nav.analytics', fallback: 'Analytics' },
] as const

/**
 * The list under the cards, in the order a person looks for these: identity and money first, then
 * the account and maintenance screens. `/settings` itself is not a row: the footer is that
 * destination, so a person reads one Settings control here, not two. `/templates` is last on
 * purpose - it is the row that has to scroll clear of the footer, so keeping it last makes the
 * drawer's own proof of that the frame at maximum scroll.
 *
 * `/billing` is the one row that is not a `NAV` entry: the money screen is reached from the
 * settings page today, and its label comes from the settings lane's own key for it.
 */
const ROWS = [
  '/step-up',
  '/billing',
  '/settings/account',
  '/backup',
  '/permissions',
  '/templates',
] as const

const BILLING_ROW = { key: 'shell.nav.billing-tax', fallback: 'Billing and tax' } as const

export function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const titleId = useId()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Scroll lock plus background inertness, the same pair every dialog in the app uses: the trap
  // keeps Tab inside, this keeps a screen reader's virtual cursor out of the page behind it.
  useModalOverlay(rootRef, open)

  if (!open) return null

  /** A key in the reader's language, and the English word when the key is not in a loaded lane. */
  const say = (key: string, fallback: string) => {
    const out = t(key)
    return out === key ? fallback : out
  }

  /** A row's label: the navigation's own label for the destination, so the two cannot disagree. */
  const rowLabel = (href: string) => {
    const item = ALL_NAV_ITEMS.find((i) => i.href === href)
    return item === undefined ? say(BILLING_ROW.key, BILLING_ROW.fallback) : navItemLabel(item, t)
  }

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        aria-hidden="true"
        className="sheet-backdrop absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <FocusTrap
        active
        onEscape={onClose}
        className="absolute inset-y-0 start-0 flex w-[min(24rem,100%)] flex-col border-e border-neutral-200 bg-white shadow-2xl dark:border-(--hub-border) dark:bg-(--hub-panel)"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] dark:border-(--hub-border)">
          <h2 id={titleId} className="text-base font-semibold">
            {t('shell.settings')}
          </h2>
          <IconButton label={t('shell.close')} onClick={onClose} className="rounded-full">
            <X className="h-5 w-5" />
          </IconButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="grid grid-cols-2 gap-3">
            {CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                onClick={onClose}
                className="flex h-full min-h-11 items-center gap-2 rounded-2xl border border-neutral-200 p-3 text-sm font-semibold text-strong transition-colors hover:border-neutral-300 dark:border-(--hub-border)"
              >
                <span className="min-w-0 flex-1 truncate">{say(card.key, card.fallback)}</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-tertiary rtl:-scale-x-100"
                  aria-hidden
                />
              </Link>
            ))}
          </div>

          <ul className="mt-4 space-y-0.5">
            {ROWS.map((href) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onClose}
                  className="flex min-h-11 items-center gap-2 rounded-xl px-2.5 py-2 text-sm text-secondary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                >
                  <span className="min-w-0 flex-1 truncate">{rowLabel(href)}</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-tertiary rtl:-scale-x-100"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="shrink-0 border-t border-neutral-200 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-(--hub-border)">
          <Link
            href="/settings"
            onClick={onClose}
            className="flex min-h-11 items-center justify-center rounded-xl bg-hub-accent/10 px-3 text-sm font-medium text-ac-text transition-colors hover:bg-hub-accent/15"
          >
            {say('shell.settings.all', 'All settings')}
          </Link>
        </div>
      </FocusTrap>
    </div>
  )
}
