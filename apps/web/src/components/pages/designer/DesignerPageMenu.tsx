'use client'

import React, { useMemo, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  availablePageActions,
  type DesignerPageAction,
} from '@learning-hub/core/pages/designer-menu'
import { useStoredSetting } from '@/lib/settings-store'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'

/** The same control fits the page header and its list row; actions use the caller's existing paths. */
export function DesignerPageMenu({
  pageName,
  actions,
}: {
  pageName: string
  actions: Partial<Record<DesignerPageAction, () => void | Promise<void>>>
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [failed, setFailed] = useState(false)
  const visible = availablePageActions(
    Object.fromEntries(
      Object.entries(actions).map(([key, value]) => [key, typeof value === 'function']),
    ),
  )
  if (visible.length === 0) return null
  return (
    <span className="inline-flex flex-col items-end">
      <DropdownMenu dir={dir}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('designer.pageMenu.label', { name: pageName })}
            className="grid h-11 w-11 place-items-center rounded-xl text-secondary transition-colors hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side={dir === 'rtl' ? 'left' : 'right'} align="start" sideOffset={8}>
          {visible.map((action) => (
            <React.Fragment key={action}>
              {action === 'delete' && <DropdownMenuSeparator />}
              <DropdownMenuItem
                onSelect={() => {
                  setFailed(false)
                  Promise.resolve()
                    .then(() => actions[action]?.())
                    .catch(() => setFailed(true))
                }}
              >
                {t(`designer.pageMenu.${action}`)}
              </DropdownMenuItem>
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {failed && (
        <span role="alert" className="text-xs text-danger-text">
          {t('designer.pageMenu.failed')}
        </span>
      )}
    </span>
  )
}
