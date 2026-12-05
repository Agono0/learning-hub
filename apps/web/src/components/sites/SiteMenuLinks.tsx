'use client'

/**
 * The site's public menu, as a visitor walks it (spec 14.11 NAV-001 rule 9). Document order is the
 * owner's order, so a keyboard user follows what a sighted user sees. An item whose page is not
 * published is already marked hidden by core and is not drawn, and a group draws its label with
 * its children under it.
 */
import React from 'react'

export interface MenuItemView {
  id: string
  kind: 'page' | 'external' | 'group'
  label: string
  href: string | null
  hidden: boolean
  children: MenuItemView[]
}

/** Where an item points: a page inside this site, an address elsewhere, or nowhere (a group). */
export function menuHref(publicId: string, item: MenuItemView): string | null {
  if (item.kind === 'page') return item.href ? `/s/${publicId}/${item.href}` : null
  if (item.kind === 'external') return item.href
  return null
}

export function SiteMenuLinks({
  publicId,
  items,
  className = 'flex flex-wrap gap-3 text-sm',
}: {
  publicId: string
  items: MenuItemView[]
  className?: string
}) {
  const visible = items.filter((item) => !item.hidden)
  if (visible.length === 0) return null
  return (
    <ul className={className}>
      {visible.map((item) => {
        const href = menuHref(publicId, item)
        return (
          <li key={item.id}>
            {href ? (
              <a className="text-secondary hover:underline" href={href}>
                {item.label}
              </a>
            ) : (
              <span dir="auto" className="text-tertiary">
                {item.label}
              </span>
            )}
            {item.children.length > 0 && (
              <SiteMenuLinks
                publicId={publicId}
                items={item.children}
                className="ms-3 mt-1 flex flex-wrap gap-2 text-xs"
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}
