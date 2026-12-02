/**
 * Three settings sections mounted outside the app so they can be photographed with the real
 * stylesheet. They read and write through `useStoredSetting` (device storage), not the API, which is
 * the only reason they mount here: the page itself pulls its values with react-query and cannot be
 * drawn without a server.
 *
 * What this does NOT show: the sticky "Jump to" index, the Radix accordion, and how the sections sit
 * against each other. That composition is the page, and this is not the page.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SettingsSearchBar } from '@/components/settings/SettingsSearchBar'
import { AppearanceSection } from '../app/settings/sections/AppearanceSection'
import { LanguageSection } from '../app/settings/sections/LanguageSection'
import { StudyDefaultsSection } from '../app/settings/sections/StudyDefaultsSection'
import { KeyboardSection } from '../app/settings/sections/KeyboardSection'
import { BackupSection } from '../app/settings/sections/BackupSection'
import { PrivacySection } from '../app/settings/sections/PrivacySection'
import { SharedSpace } from '@/components/settings/SharedSpace'
import { SoundControls } from '@/components/settings/SoundControls'

const lang = new URLSearchParams(location.search).get('lang') ?? 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  /* Device storage may be disabled. */
}

function Fixture() {
  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-2xl space-y-5 p-4">
        <SettingsSearchBar />
        <AppearanceSection />
        <LanguageSection />
        <StudyDefaultsSection />
        <KeyboardSection />
        <BackupSection />
        <PrivacySection />
        <section id="settings-shared-space" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
          <SharedSpace />
        </section>
        <section id="settings-sounds" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
          <SoundControls />
        </section>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Fixture />)
