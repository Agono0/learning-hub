'use client'

/**
 * Settings > Privacy > Network (PRM-057). One row per domain from `NETWORK_INVENTORY`, with
 * what the call is for, what starts it and which fields leave the device, and one switch per
 * category. A switch writes the setting and installs the network guard, so a blocked category
 * stops the call itself and not only the button that offers it.
 */
import { useEffect } from 'react'
import {
  NETWORK_CATEGORIES,
  NETWORK_INVENTORY,
} from '@learning-hub/core/permissions/network-inventory'
import { Badge, ScrollFade, Toggle } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { installNetworkGuard, parseBlocked, serializeBlocked } from '@/lib/network-policy'
import { AudienceNote } from '@/components/settings/AudienceNote'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'
import '@/ui/lane-catalogs/subsets/src-components--s39-settings-states'

export function PrivacyNetworkPanel({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const raw = useStoredSetting<string>('privacy.network.blocked')
  const blocked = parseBlocked(raw)

  useEffect(() => {
    installNetworkGuard(blocked)
  }, [blocked])

  // A custom AI base URL is added as its own row by `customBaseUrlRow` once the AI settings
  // screen exposes it; this panel shows the fixed inventory today.
  const rows = NETWORK_INVENTORY

  const toggle = (category: string, on: boolean) => {
    const next = NETWORK_CATEGORIES.filter((c) => (c === category ? on : blocked.includes(c)))
    writeStoredSetting('privacy.network.blocked', serializeBlocked(next))
  }

  return (
    <section
      className="space-y-4"
      aria-labelledby="privacy-network-h"
      data-testid="privacy-network"
    >
      <div>
        <h2 id="privacy-network-h" className="text-lg font-semibold text-strong">
          {t('privacy.network.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('privacy.network.intro')}</p>
        {/* Blocking changes what other people and services can send, so the
            panel says who it affects (SET-007). */}
        <AudienceNote id="privacy.network.blocked" />
      </div>

      <div className="flex flex-wrap gap-4">
        {NETWORK_CATEGORIES.map((category) => (
          <Toggle
            key={category}
            label={t(`privacy.network.category.${category}`)}
            checked={!blocked.includes(category)}
            onChange={(on) => toggle(category, on)}
          />
        ))}
      </div>

      <ScrollFade>
        <table className="w-full text-sm sm:min-w-[36rem]" data-testid="privacy-network-table">
          <thead className="hidden sm:table-header-group">
            <tr className="text-start text-xs text-tertiary">
              <th className="py-2 text-start font-medium">{t('privacy.network.col.domain')}</th>
              <th className="py-2 text-start font-medium">{t('privacy.network.col.purpose')}</th>
              <th className="py-2 text-start font-medium">{t('privacy.network.col.fields')}</th>
              <th className="py-2 text-start font-medium">{t('privacy.network.col.state')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const off = blocked.includes(row.category)
              return (
                <tr
                  key={row.domain}
                  className="block border-t border-neutral-200 py-2 dark:border-[var(--hub-border)] sm:table-row sm:py-0"
                >
                  <td className="block py-1 sm:table-cell sm:py-2 sm:pe-3">
                    <code dir="ltr" className="text-xs text-strong">
                      {row.domain}
                    </code>
                  </td>
                  <td className="block py-1 text-secondary sm:table-cell sm:py-2 sm:pe-3">
                    <div>{t(row.purposeKey)}</div>
                    <div className="text-xs text-tertiary">{t(row.triggerKey)}</div>
                  </td>
                  <td className="block py-1 text-xs text-tertiary sm:table-cell sm:py-2 sm:pe-3">
                    {row.fields.map((f) => t(`s39.net.field.${f}`)).join(t('s39.net.sep'))}
                  </td>
                  <td className="block py-1 sm:table-cell sm:py-2">
                    {off ? (
                      <Badge tone="warning">{t('privacy.network.off')}</Badge>
                    ) : row.required ? (
                      <Badge>{t('privacy.network.required')}</Badge>
                    ) : (
                      <Badge tone="success">{t('privacy.network.on')}</Badge>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </ScrollFade>
      <p className="text-xs text-tertiary">{t('privacy.network.footnote')}</p>
    </section>
  )
}
