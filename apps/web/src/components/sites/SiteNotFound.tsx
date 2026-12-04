'use client'

/**
 * The site's own not-found page (spec 14.11 NAV-004): the owner's text and the site menu, with a
 * real 404 from the route behind it. It renders from the two things it was given and never from
 * the search index, so a site with no pages yet still has a page to show.
 */
import React from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { SiteMenuLinks, type MenuItemView } from './SiteMenuLinks'
import './sites-lane-catalogs'

export function SiteNotFound({
  t,
  publicId,
  text,
  menu,
}: {
  t: Translator['t']
  publicId: string
  text: string
  menu: MenuItemView[]
}) {
  const hasMenu = menu.some((item) => !item.hidden)
  return (
    <MotionSurface id="sites.publicNotFound" className="space-y-4">
      <h1 className="text-2xl font-semibold">{t('l7.notfound.heading')}</h1>
      <p className="text-sm text-secondary">{text}</p>
      {hasMenu && (
        <div className="space-y-1">
          <p className="text-xs text-tertiary">{t('l7.notfound.menu')}</p>
          <SiteMenuLinks publicId={publicId} items={menu} />
        </div>
      )}
    </MotionSurface>
  )
}
