'use client'

/**
 * A member's `/settings` (#7701).
 *
 * Everything on the owner's page reads the install's single `user_settings` row - the AI key among
 * it - so none of it is a member's to see, and asking for it drew six "not your data" panels on the
 * first page a member opens. The page already knew: it branches on `seatRefusalOf(settingsRead.error)`
 * and draws `LocalizedLoadFailure` where the row is refused (#7592). A failure notice is not a page,
 * so a member gets this instead.
 *
 * What is genuinely a person's own is what migration 749 moved to `actor_preferences`: theme,
 * haptics and the collapsed sidebar groups. `/api/preferences` reads and writes those for any
 * session (`handlers/preferences/route.ts:43,51`), so they are drawn here.
 *
 * The sidebar groups are deliberately not one of the controls. The shell reads them from the install
 * settings row (`components/AppShell.tsx:268-277`), which a member's session is refused, so a reset
 * written from this panel would be a value nothing reads - a control promising something the app
 * does not do. That belongs to the shell, and it is named in the issue rather than faked here.
 *
 * Nothing here touches `/api/settings`. Not a branch, not a member arm: the route that writes the
 * install's AI key is left exactly as it was.
 */
import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout, SelectField, Toggle } from '@/ui'
import { GlassPanel } from '@/components/ui/glass-panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { applyThemePreference, type ThemePreference } from '@/components/ThemeSync'
import { setHapticsEnabled } from '@/platform/haptics'
// The settings surface's own lane registration, the way every component under this directory does
// it: the eight keys above live in `l3-designer-settings`, and a component that paints a lane has to
// carry it (`check:lane-imports`).
import './settings-lane-catalogs'

interface Preferences {
  theme?: ThemePreference
  hapticsEnabled?: boolean
}

/** The four a person chooses between; `schedule` is a rule, not a preference, and stays on the owner's page. */
const THEMES: readonly ThemePreference[] = ['dark', 'light', 'system', 'e-ink']

export function MemberSettingsPanel() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [theme, setTheme] = useState<ThemePreference>('system')
  const [haptics, setHaptics] = useState(true)
  const [saved, setSaved] = useState(false)

  const prefs = useQuery<{ preferences: Preferences }>({
    queryKey: ['preferences'],
    queryFn: () => apiGet<{ preferences: Preferences }>('/api/preferences'),
  })

  // The stored value is the account's, so it is what this session should act on: the theme is
  // already applied from the device's own copy, and the haptics flag is module state the platform
  // reads at press time, so it has to be set rather than only shown.
  useEffect(() => {
    const stored = prefs.data?.preferences
    if (!stored) return
    if (stored.theme && THEMES.includes(stored.theme)) setTheme(stored.theme)
    if (typeof stored.hapticsEnabled === 'boolean') {
      setHaptics(stored.hapticsEnabled)
      setHapticsEnabled(stored.hapticsEnabled)
    }
  }, [prefs.data])

  const save = useMutation({
    mutationFn: (patch: Preferences) => apiSend('/api/preferences', 'PUT', patch),
    onSuccess: () => {
      setSaved(true)
      void qc.invalidateQueries({ queryKey: ['preferences'] })
    },
  })

  function chooseTheme(next: ThemePreference) {
    setSaved(false)
    setTheme(next)
    // Applied and kept on this device first: the preference is the account's, the effect is the
    // device's, and waiting for a round trip to repaint would be a worse answer than either.
    applyThemePreference(next)
    save.mutate({ theme: next })
  }

  function chooseHaptics(next: boolean) {
    setSaved(false)
    setHaptics(next)
    setHapticsEnabled(next)
    save.mutate({ hapticsEnabled: next })
  }

  return (
    <section className="space-y-4" aria-labelledby="settings-member-heading">
      <Callout tone="neutral">
        <p>{t('settings.member.ownerLine')}</p>
      </Callout>
      <GlassPanel as="section" radius={18} id="settings-member" className="p-4 space-y-4">
        <div className="space-y-1">
          <h2 id="settings-member-heading" className="text-base font-semibold">
            {t('settings.member.heading')}
          </h2>
          <p className="text-sm text-tertiary">{t('settings.member.body')}</p>
        </div>
        <SelectField
          label={t('settings.member.theme.label')}
          value={theme}
          onChange={(e) => chooseTheme(e.target.value as ThemePreference)}
        >
          {/* Four literal calls rather than a template key: a key built at runtime is one the
              translation gates cannot see (`check:i18n-dynamic-keys`), and this is four lines. */}
          <option value="dark">{t('settings.theme.dark')}</option>
          <option value="light">{t('settings.theme.light')}</option>
          <option value="system">{t('settings.theme.system')}</option>
          <option value="e-ink">{t('settings.theme.eink')}</option>
        </SelectField>
        <Toggle
          checked={haptics}
          onChange={chooseHaptics}
          label={t('settings.member.haptics.label')}
          description={t('settings.member.haptics.description')}
        />
        {save.isError ? (
          <p role="status" className="text-sm text-danger-text">
            {t('settings.member.saveFailed')}
          </p>
        ) : null}
        {saved && !save.isPending ? (
          <p role="status" className="text-sm text-tertiary">
            {t('settings.member.saved')}
          </p>
        ) : null}
      </GlassPanel>
    </section>
  )
}
