'use client'

/**
 * /settings — every knob of the learning system in one place.
 *
 * UX-audit redesign (branch feat/ux-audit-redesign):
 * - L6  The stack is scannable: a sticky "Jump to" chip index sits under the
 *       PageHeader (anchor per major section, smooth-scrolled only when
 *       `motionOK()`), every section carries a stable `id`, and the four
 *       low-frequency sections (Online Identity, Power tools, AnkiConnect,
 *       3D World) collapse into a Radix accordion (type="multiple", all
 *       collapsed by default). Core sections stay always-open panels.
 * - L7  Save models are now explicit (see the table in the file tail):
 *       server sections keep the global Save button; Quick-HUD style and
 *       Anki sync mode persist device-locally via localStorage (hydration-safe
 *       read-after-mount, mirroring ProfileTunedBanner); 3D world settings
 *       keep their instant-save endpoint but confirm via toast.
 * - C3/C4/M9  Raw label+input pairs, native checkboxes and range inputs moved
 *       onto the kit: TextField/TextArea, Toggle, Slider.
 * - C6  The five hand-rolled choose-one patterns use ChipPicker (palette
 *       swatches survive as the chip's icon slot).
 * - M3  Sub-44px chips carry a `[@media(pointer:coarse)]:min-h-11` guard. Measured in a
 *       real coarse-pointer context (Playwright Pixel 7), the guard covers the chips this
 *       page draws itself plus ChipPicker, the motion-style chips (MotionSection), the
 *       accent swatches and their save button (AccentPicker), the sync-queue filters
 *       (SyncQueue), the microphone consent buttons (PrivacySection) and the detox
 *       disclosure. It does NOT cover native checkboxes, range inputs, selects, text
 *       inputs or inline text links; those are not chips and keep their own sizes.
 * - Motion: the framer `Reveal` pass stays the owner of every top-level
 *   mount; `useGsapReveal` complements it ONLY on inner plain-DOM grids the
 *   framer pass never covered (jump chips, preset row, reminder grids) —
 *   one animation owner per element, transform/opacity only.
 */

import { formatAppPercent } from '@/lib/format'
import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  BookOpen,
  Command,
  Globe,
  Layout,
  LockKeyhole,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Sun,
  TreePine,
  User,
  Vibrate,
  Wand2,
  Clock,
} from 'lucide-react'
import type { AIProvider } from '@learning-hub/core/types'
import { FSRS6_DEFAULT_WEIGHTS } from '@learning-hub/core/fsrs-optimizer'
import {
  applyProfile,
  knobsToRecord,
  LEARNER_PRESETS,
  profileFromPreset,
  type AttentionStyle,
  type GoalHorizon,
  type LearnerProfile,
  type ProfileChronotype,
  type ProfileKnobChange,
} from '@learning-hub/core/learner-profile'
import {
  DEFAULT_PALETTE,
  PALETTES,
  applyThemePreference,
  setPalette,
  usePalette,
  normalizeThemePreference,
  type PaletteId,
  type ThemePreference,
} from '@/components/ThemeSync'
import { deliverNotification } from '@/platform/reminders'
import { PermissionSummaryLine } from '@/components/settings/PermissionSummaryLine'
import { effectiveIntegrationMode } from '@learning-hub/core/world'
import Link from 'next/link'
import { SemanticIndexPanel } from '@/components/SemanticIndexPanel'
import { PushSettingsPanel } from '@/components/PushSettingsPanel'
import { AddDevicePanel } from '@/components/settings/AddDevicePanel'
import { ShortcutsSection } from '@/components/settings/ShortcutsSection'
import { UpdatesSettingsSection } from '@/components/UpdatesSettingsSection'
import { apiGet, apiSend } from '@/lib/transport'
import {
  settingsSubmitBlock,
  themeControlBlock,
  type SettingsLockState,
} from './settings-submit-guard'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  ProgressBar,
  Sheet,
  Slider,
  TextArea,
  TextField,
  Toggle,
  useToast,
} from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { PermissionGate } from '@/ui/PermissionGate'
import { motionOK } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { seatRefusalOf } from '@/lib/seat-refusal'
import { FsrsComparison } from '@/components/settings/FsrsComparison'
import { PaletteContrastMarks } from '@/components/settings/PaletteContrastMarks'
import { ChipPicker } from '@/components/ui/chip-picker'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { IconTile } from '@/components/ui/icon-tile'
import { MotionSurface } from '@/motion'
import { SectionHeader } from '@/components/ui/section-header'
import { useConfirm } from '@/components/ui/use-confirm'
import { AmbientSection } from './sections/AmbientSection'
import { SubScreensSection } from './sections/SubScreensSection'
import { LanguageSection } from './sections/LanguageSection'
import { HotkeysSection } from '@/components/settings/HotkeysSection'
import { DiagnosticsSection } from '@/components/settings/DiagnosticsSection'
import { SyncQueue } from '@/components/settings/SyncQueue'
import { PracticeSection } from './sections/PracticeSection'
import { OfflineQueueSection } from './sections/OfflineQueueSection'
import { PerformanceSection } from './sections/PerformanceSection'
import { EditorPrefsSection } from '@/components/editor-prefs/EditorPrefsSection'
import { CachedReadsSection } from './sections/CachedReadsSection'
import { PlaybackSection } from './sections/PlaybackSection'
import { MotionSection } from './sections/MotionSection'
import { CalendarSection } from './sections/CalendarSection'
import { AppearanceSection } from './sections/AppearanceSection'
import { SimpleModeSection } from './sections/SimpleModeSection'
import { CognitivePrefsSection } from './sections/CognitivePrefsSection'
import { OnboardingTipsSection } from './sections/OnboardingTipsSection'
import { SimpleModeGate } from '@/components/cognitive/SimpleModeGate'
import { InAppNotices } from '@/components/settings/InAppNotices'
import { StudyDefaultsSection } from './sections/StudyDefaultsSection'
import { DiscoverySyncSection } from './sections/DiscoverySyncSection'
import { KeyboardSection } from './sections/KeyboardSection'
import { BackupSection } from './sections/BackupSection'
import { PrivacySection } from './sections/PrivacySection'
import { SharedSpace } from '@/components/settings/SharedSpace'
import { SoundControls } from '@/components/settings/SoundControls'
import { SettingsSearchBar } from '@/components/settings/SettingsSearchBar'
import { SettingsStateShell } from '@/components/settings/SettingsStateShell'
import { UnsavedChanges } from '@/components/settings/UnsavedChanges'
import { HistoryRetentionSection } from '@/components/settings/HistoryRetentionSection'
import { DetoxWizard } from '@/components/DetoxWizard'
import { queryKeys } from '@/lib/query-keys'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import { MemberSettingsPanel } from '@/components/settings/MemberSettingsPanel'
import './settings-lane-catalogs'

const PROVIDERS: {
  key: AIProvider
  labelKey: string
  needsKey: boolean
  needsBaseUrl: boolean
  needsHeaders: boolean
  modelPlaceholder: string
  /** Set when the placeholder is prose, not a model id. */
  placeholderKey?: string
  hintKey: string
}[] = [
  {
    key: 'none',
    labelKey: 'settings.ai.provider.none',
    needsKey: false,
    needsBaseUrl: false,
    needsHeaders: false,
    modelPlaceholder: '',
    hintKey: 'settings.ai.hint.none',
  },
  {
    key: 'google',
    labelKey: 'settings.ai.provider.google',
    needsKey: true,
    needsBaseUrl: false,
    needsHeaders: false,
    modelPlaceholder: 'gemini-2.5-flash',
    hintKey: 'settings.ai.hint.google',
  },
  {
    key: 'anthropic',
    labelKey: 'settings.ai.provider.anthropic',
    needsKey: true,
    needsBaseUrl: false,
    needsHeaders: false,
    modelPlaceholder: 'claude-sonnet-4-5',
    hintKey: '',
  },
  {
    key: 'openai',
    labelKey: 'settings.ai.provider.openai',
    needsKey: true,
    needsBaseUrl: false,
    needsHeaders: false,
    modelPlaceholder: 'gpt-4o-mini',
    hintKey: '',
  },
  {
    key: 'openai-compatible',
    labelKey: 'settings.ai.provider.openaiCompatible',
    needsKey: true,
    needsBaseUrl: true,
    needsHeaders: false,
    modelPlaceholder: '',
    placeholderKey: 'settings.ai.modelPlaceholder.openaiCompatible',
    hintKey: '',
  },
  {
    key: 'ollama',
    labelKey: 'settings.ai.provider.ollama',
    needsKey: false,
    needsBaseUrl: true,
    needsHeaders: false,
    modelPlaceholder: 'llama3.1',
    hintKey: '',
  },
  {
    key: 'custom-endpoint',
    labelKey: 'settings.ai.provider.customEndpoint',
    needsKey: false,
    needsBaseUrl: true,
    needsHeaders: true,
    modelPlaceholder: '',
    placeholderKey: 'settings.ai.modelPlaceholder.customEndpoint',
    hintKey: 'settings.ai.hint.customEndpoint',
  },
]

/** ChipPicker items for the provider grid (audit C6 — was a hand-rolled card grid). */

/** One-click provider presets (audit M3 — coarse-pointer 44px tap guard added). */
const AI_PRESETS: { labelKey: string; provider: AIProvider; model: string; baseUrl: string }[] = [
  {
    labelKey: 'settings.ai.preset.geminiFlash',
    provider: 'google',
    model: 'gemini-2.5-flash',
    baseUrl: '',
  },
  {
    labelKey: 'settings.ai.preset.groq',
    provider: 'openai-compatible',
    model: 'llama-3.3-70b-versatile',
    baseUrl: 'https://api.groq.com/openai/v1',
  },
  {
    labelKey: 'settings.ai.preset.openrouter',
    provider: 'openai-compatible',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  {
    labelKey: 'settings.ai.preset.deepseek',
    provider: 'openai-compatible',
    model: 'deepseek-chat',
    baseUrl: 'https://api.deepseek.com/v1',
  },
  {
    labelKey: 'settings.ai.preset.ollama',
    provider: 'ollama',
    model: 'llama3.1',
    baseUrl: 'http://localhost:11434/v1',
  },
]

/**
 * Section index for the sticky "Jump to" chip row (audit L6). Chips render in
 * page order so the index reads top-to-bottom like the page; the four
 * `settings-online` / `settings-power-tools` / `settings-anki` /
 * `settings-world` targets double as the advanced accordion's item values,
 * so jumping to them also expands them.
 */
const SECTION_ANCHORS = [
  { id: 'settings-ai', labelKey: 'settings.pageSection.ai' },
  { id: 'settings-profile', labelKey: 'settings.section.profile' },
  { id: 'settings-scheduler', labelKey: 'settings.section.scheduler' },
  { id: 'settings-appearance', labelKey: 'settings.pageSection.appearance' },
  { id: 'settings-language', labelKey: 'settings.pageSection.language' },
  { id: 'settings-ambient', labelKey: 'settings.pageSection.ambient' },
  { id: 'settings-audio', labelKey: 'settings.pageSection.audio' },
  { id: 'settings-fsrs', labelKey: 'settings.section.fsrs' },
  { id: 'settings-reminders', labelKey: 'settings.section.reminders' },
  { id: 'settings-permissions', labelKey: 'settings.section.permissions' },
  { id: 'settings-updates', labelKey: 'settings.section.updates' },
  { id: 'settings-keyboard', labelKey: 'settings.shortcuts.heading' },
  { id: 'settings-shortcuts', labelKey: 'settings.pageSection.shortcuts' },
  { id: 'settings-discovery-sync', labelKey: 'settings.section.discoverySync' },
  { id: 'settings-backup', labelKey: 'settings.section.backup' },
  { id: 'settings-privacy', labelKey: 'settings.section.privacy' },
  { id: 'settings-shared-space', labelKey: 'settings.shared.heading' },
  { id: 'settings-sounds', labelKey: 'settings.sounds.heading' },
  { id: 'settings-online', labelKey: 'settings.section.online' },
  { id: 'settings-power-tools', labelKey: 'settings.section.powerTools' },
  { id: 'settings-anki', labelKey: 'settings.section.anki' },
  { id: 'settings-world', labelKey: 'settings.section.world' },
] as const

/**
 * Registry section to page anchor (SET-002). Registry sections and page
 * anchors are named differently, so a search result whose row is not mounted
 * still lands on the right part of the page.
 */
const SETTINGS_ANCHOR_FOR_SECTION: Record<string, string> = {
  account: 'settings-profile',
  appearance: 'settings-appearance',
  language: 'settings-language',
  study: 'settings-study-defaults',
  notifications: 'settings-reminders',
  sync: 'settings-updates',
  integrations: 'settings-anki',
  ai: 'settings-ai',
  privacy: 'settings-permissions',
  advanced: 'settings-power-tools',
}

/** Accordion item values for the low-frequency sections (collapsed by default). */
const ADVANCED_SECTION_IDS = [
  'settings-online',
  'settings-power-tools',
  'settings-anki',
  'settings-world',
] as const

/**
 * Sticky "Jump to" index (audit L6): one anchor chip per major section,
 * horizontally scrollable at phone width. Smooth scrolling is gated by
 * `motionOK()` — reduced-motion and e-ink users get an instant jump. Chips
 * use the ChipPicker inactive recipe so the index never competes with the
 * page's one primary action (Save).
 *
 * The offset it sticks at is the shell's measured header height
 * (`--shell-header-h`, written by `ShellChromeMetrics` in AppShell), not a
 * constant: the row used to assume 3.5rem plus the top safe area, which is
 * only true while the header is the default height, and a header that grows - a
 * wrapped title, a back button, a taller inset - left the chips tucked under it.
 * The fallback is the old constant, so a document without the shell is unchanged.
 */
function SectionJumpNav({ onJump }: { onJump: (id: string) => void }) {
  const { t } = useAppTranslator()
  // GSAP reveal on the chip row (mandate: GSAP owns inner grids the framer
  // pass does not cover; the chips are plain buttons, no framer conflict).
  const chipsRef = useGsapReveal<HTMLDivElement>({ y: 8, stagger: 0.03 })
  return (
    <nav
      aria-label={t('settings.jump.aria')}
      className="sticky top-[calc(var(--shell-header-h,3.5rem)+0.25rem)] z-20 bg-neutral-50 dark:bg-(--hub-bg) pb-1.5 pt-1 md:top-3"
    >
      <div
        ref={chipsRef}
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 pe-10 dark:border-(--hub-border) dark:bg-(--hub-sunken)"
      >
        {SECTION_ANCHORS.map((anchor) => (
          <button
            key={anchor.id}
            type="button"
            onClick={() => onJump(anchor.id)}
            className={[
              'shrink-0 whitespace-nowrap rounded-full border border-(--glass-border) px-3 py-1.5',
              'text-xs font-medium text-secondary transition-colors duration-(--duration-fast)',
              'hover:bg-hub-accent/5 hover:text-ac-text [@media(pointer:coarse)]:min-h-11',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--ac-strong)',
              'focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)',
            ].join(' ')}
          >
            {t(anchor.labelKey)}
          </button>
        ))}
      </div>
      {/* Audit: the last visible chip used to clip hard at the right edge with
          no affordance. The row always overflows at the page's max-w-2xl
          (11 chips), so a static fade is safe at every width: it dissolves
          into the surrounding surface (the pill's own white/85 in light mode,
          the body's --hub-bg in dark) and the row's trailing ghost padding
          (pe-8) lets the final chip scroll fully clear of the fade zone.
          pointer-events-none keeps every chip tappable beneath the overlay. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1.5 end-px w-10 rounded-e-2xl bg-gradient-to-l from-white via-white/80 to-transparent dark:from-(--hub-sunken) dark:via-(--hub-sunken)/80 dark:to-transparent"
      />
    </nav>
  )
}

interface SettingsRow {
  aiProvider: AIProvider
  aiModel: string | null
  aiBaseUrl: string | null
  aiApiKey: string | null
  hasApiKey: boolean
  aiHeaders: string | null
  hasHeaders: boolean
  desiredRetention: number
  fsrsWeights: number[] | null
  hasCustomWeights?: boolean
  sessionMinutes: number
  reviewTarget?: number
  theme: string
  hapticsEnabled?: boolean
  remindersEnabled?: boolean
  remindersQuietStart?: string
  remindersQuietEnd?: string
  remindersDailyCap?: number
  remindersKinds?: string[]
  /** Learner profile (migration 030) — null when the learner never set one up. */
  learnerProfile?: LearnerProfile | null
}

interface FsrsEval {
  logLoss: number | null
  rmse: number | null
  sampleCount: number
  cardCount: number
}

interface FsrsStatusResponse {
  ok: boolean
  desiredRetention: number
  customWeights: number[] | null
  baseline: FsrsEval
  active: FsrsEval
}

export default function SettingsPage() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const { toast } = useToast()
  // #7701: the seat, read once, before anything that needs one is asked for. Everything this page
  // loads is the install's single settings row, which a member session is refused, so the six reads
  // below are enabled by the answer rather than by the mount.
  const meQuery = useQuery<{ isOwner?: boolean }>({
    queryKey: ['me', 'seat'],
    queryFn: () => apiGet<{ isOwner?: boolean }>('/api/me'),
    staleTime: 5 * 60_000,
  })
  const seatKnown = meQuery.isSuccess
  const isOwner = meQuery.data?.isOwner === true
  const settingsRead = useQuery<{ settings: SettingsRow }>({
    queryKey: queryKeys.settings,
    queryFn: () => apiGet<{ settings: SettingsRow }>('/api/settings'),
    enabled: isOwner,
  })
  const data = settingsRead.data
  const fsrsQuery = useQuery<FsrsStatusResponse>({
    queryKey: ['fsrs-status', 'global'],
    queryFn: () => apiGet<FsrsStatusResponse>('/api/fsrs/optimize'),
    enabled: isOwner,
  })
  // M2-21: while a Max Focus session runs, the device is locked — the server
  // refuses settings PUT (423) and the UI mirrors that rule so saving is
  // visibly disabled instead of failing at submit.
  const maxLockQuery = useQuery<{ ok: boolean; lock: { active: boolean; mode: string } }>({
    queryKey: ['focus-max-lock'],
    queryFn: () => apiGet('/api/focus/max'),
    refetchInterval: 10000,
    enabled: isOwner,
  })
  // A read that did not answer is not the answer "no session is running". Read as one, it left the
  // form open during a session, the save came back 423, and the taxonomy has no 423 branch - so the
  // person was told something unexpected had happened. 'unknown' holds the form instead.
  const lockState: SettingsLockState =
    maxLockQuery.status === 'success'
      ? maxLockQuery.data?.lock?.active && maxLockQuery.data?.lock?.mode === 'max'
        ? 'locked'
        : 'open'
      : 'unknown'
  const settingsLocked = lockState === 'locked'
  const s = data?.settings
  // The form below starts at defaults and is filled from `s`. Until `s` exists nothing may be
  // written: Save and the theme picker send the whole form.
  const submitBlock = settingsSubmitBlock({
    status: settingsRead.status,
    hasStored: Boolean(s),
    lock: lockState,
  })
  const [provider, setProvider] = useState<AIProvider>('none')
  const [model, setModel] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [headers, setHeaders] = useState('')
  const [retention, setRetention] = useState(0.9)
  const [sessionMinutes, setSessionMinutes] = useState(25)
  const [reviewTarget, setReviewTarget] = useState(20)
  const [theme, setTheme] = useState<ThemePreference>('dark')
  const [hapticsOn, setHapticsOn] = useState(true)
  const palette = usePalette()
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [weightsDraft, setWeightsDraft] = useState('')
  const [rescheduleOnSave, setRescheduleOnSave] = useState(false)
  const [fsrsMessage, setFsrsMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [remindersEnabled, setRemindersEnabled] = useState(true)
  const [remindersQuietStart, setRemindersQuietStart] = useState('22:00')
  const [remindersQuietEnd, setRemindersQuietEnd] = useState('08:00')
  const [remindersDailyCap, setRemindersDailyCap] = useState(3)
  const [remindersKinds, setRemindersKinds] = useState<string[]>([
    'daily_review',
    'streak_saver',
    'break_reminder',
    'curriculum_nudge',
  ])
  const [testNotifMsg, setTestNotifMsg] = useState<string | null>(null)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [openAdvanced, setOpenAdvanced] = useState<string[]>([])

  // GSAP reveals on inner plain-DOM grids (mandate: GSAP complements the
  // framer Reveal pass on elements it never animated — never on the same node).
  const presetsRef = useGsapReveal<HTMLDivElement>({ y: 10, stagger: 0.04 })
  const quietHoursRef = useGsapReveal<HTMLDivElement>({ y: 10, stagger: 0.04 })
  const triggersRef = useGsapReveal<HTMLDivElement>({ y: 10, stagger: 0.04 })

  const hydrate = () => {
    if (!s) return
    setProvider(s.aiProvider)
    setModel(s.aiModel ?? '')
    setBaseUrl(s.aiBaseUrl ?? '')
    setRetention(s.desiredRetention)
    setSessionMinutes(s.sessionMinutes)
    if (s.reviewTarget) setReviewTarget(s.reviewTarget)
    setTheme(normalizeThemePreference(s.theme))
    if (s.hapticsEnabled !== undefined) setHapticsOn(s.hapticsEnabled)
    setWeightsDraft(
      s.fsrsWeights && s.fsrsWeights.length === 21
        ? s.fsrsWeights.map((w) => Number(w.toFixed(4))).join(', ')
        : FSRS6_DEFAULT_WEIGHTS.join(', '),
    )
    if (s.remindersEnabled !== undefined) setRemindersEnabled(s.remindersEnabled)
    if (s.remindersQuietStart) setRemindersQuietStart(s.remindersQuietStart)
    if (s.remindersQuietEnd) setRemindersQuietEnd(s.remindersQuietEnd)
    if (s.remindersDailyCap) setRemindersDailyCap(s.remindersDailyCap)
    if (Array.isArray(s.remindersKinds)) setRemindersKinds(s.remindersKinds)
  }
  useEffect(hydrate, [s])

  // The page saves with one button, so it is a saved page: it says what is unsaved, warns before
  // it is left, and can go back to what is stored (BIN-002).
  const unsavedKeys: string[] = []
  if (s) {
    const differs: Array<[string, boolean]> = [
      ['aiProvider', provider !== s.aiProvider],
      ['aiModel', model !== (s.aiModel ?? '')],
      ['aiBaseUrl', baseUrl !== (s.aiBaseUrl ?? '')],
      ['aiApiKey', apiKey !== ''],
      ['aiHeaders', headers !== ''],
      ['desiredRetention', retention !== s.desiredRetention],
      ['sessionMinutes', sessionMinutes !== s.sessionMinutes],
      ['reviewTarget', Boolean(s.reviewTarget) && reviewTarget !== s.reviewTarget],
      ['theme', theme !== normalizeThemePreference(s.theme)],
      ['hapticsEnabled', s.hapticsEnabled !== undefined && hapticsOn !== s.hapticsEnabled],
      [
        'remindersEnabled',
        s.remindersEnabled !== undefined && remindersEnabled !== s.remindersEnabled,
      ],
      [
        'remindersQuietStart',
        Boolean(s.remindersQuietStart) && remindersQuietStart !== s.remindersQuietStart,
      ],
      [
        'remindersQuietEnd',
        Boolean(s.remindersQuietEnd) && remindersQuietEnd !== s.remindersQuietEnd,
      ],
      [
        'remindersDailyCap',
        Boolean(s.remindersDailyCap) && remindersDailyCap !== s.remindersDailyCap,
      ],
      [
        'remindersKinds',
        Array.isArray(s.remindersKinds) && remindersKinds.join(',') !== s.remindersKinds.join(','),
      ],
    ]
    for (const [key, changed] of differs) if (changed) unsavedKeys.push(key)
  }

  const fsrsAction = useMutation({
    mutationFn: (payload: {
      mode: 'optimize' | 'set' | 'reset'
      weights?: string
      reschedule?: boolean
    }) =>
      apiSend<{
        ok: boolean
        mode: string
        rescheduledCards: number
        weights: number[] | null
        optimization?: {
          status: 'optimized' | 'already_optimal' | 'insufficient_data'
          sampleCount: number
          minRequired: number
          optimized: FsrsEval
        }
      }>('/api/fsrs/optimize', 'POST', payload),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: queryKeys.settings })
      void qc.invalidateQueries({ queryKey: ['fsrs-status'] })
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      if (res.mode === 'reset') {
        setFsrsMessage({
          ok: true,
          text: t('settings.fsrs.msg.reset', {
            suffix: res.rescheduledCards
              ? t('settings.fsrs.msg.rescheduled', { count: res.rescheduledCards })
              : '',
          }),
        })
      } else if (res.mode === 'set') {
        setFsrsMessage({
          ok: true,
          text: t('settings.fsrs.msg.saved', {
            weights: 21,
            suffix: res.rescheduledCards
              ? t('settings.fsrs.msg.rescheduled', { count: res.rescheduledCards })
              : '',
          }),
        })
      } else if (res.optimization?.status === 'insufficient_data') {
        setFsrsMessage({
          ok: false,
          text: t('settings.fsrs.msg.need', {
            min: res.optimization.minRequired ?? 0,
            current: res.optimization.sampleCount,
          }),
        })
      } else if (res.optimization?.status === 'already_optimal') {
        setFsrsMessage({
          ok: true,
          text: t('settings.fsrs.msg.alreadyOptimal'),
        })
      } else {
        setFsrsMessage({
          ok: true,
          text: t('settings.fsrs.msg.personalized', {
            weights: 21,
            suffix: res.rescheduledCards
              ? t('settings.fsrs.msg.personalizedRescheduled', { count: res.rescheduledCards })
              : '',
          }),
        })
      }
    },
    onError: (err) => {
      setFsrsMessage({
        ok: false,
        text: writeFailureText(err, 'failure.what.change'),
      })
    },
  })

  const save = useMutation({
    mutationFn: (overrideTheme?: ThemePreference) => {
      if (!s) throw new Error(t('settings.read.blocked.loading'))
      return apiSend('/api/settings', 'PUT', {
        aiProvider: provider,
        aiModel: model,
        aiBaseUrl: baseUrl,
        aiApiKey: apiKey,
        aiHeaders: headers,
        desiredRetention: retention,
        sessionMinutes,
        reviewTarget,
        theme: overrideTheme ?? theme,
        hapticsEnabled: hapticsOn,
        remindersEnabled,
        remindersQuietStart,
        remindersQuietEnd,
        remindersDailyCap,
        remindersKinds,
      })
    },
    onSuccess: () => {
      setApiKey('')
      setHeaders('')
      toast({
        title: t('settings.save.success.title'),
        description: t('settings.save.success.body'),
        tone: 'success',
      })
      void qc.invalidateQueries({ queryKey: queryKeys.settings })
      void qc.invalidateQueries({ queryKey: ['ai-status'] })
    },
    onError: (err) => {
      toast({
        title: t('settings.save.fail.title'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    },
  })

  const test = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.settings'),
    mutationFn: () =>
      apiSend<{ ok: boolean; reply?: string; error?: string; latencyMs?: number }>(
        '/api/settings',
        'POST',
        {
          action: 'test',
          settings: {
            aiProvider: provider,
            aiModel: model,
            aiBaseUrl: baseUrl || undefined,
            aiApiKey: apiKey || undefined,
            aiHeaders: headers || undefined,
          },
        },
      ),
    onSuccess: (r) =>
      setTestResult(
        r.ok
          ? { ok: true, text: `${r.reply} (${r.latencyMs}ms)` }
          : { ok: false, text: r.error ?? 'failed' },
      ),
  })

  const selectTheme = (next: ThemePreference) => {
    if (themeControlBlock(submitBlock)) return
    setTheme(next)
    applyThemePreference(next)
    save.mutate(next)
  }

  /**
   * Jump-to handler for the sticky chip index (audit L6). Advanced sections
   * expand first (they are collapsed by default) so the anchor lands on real
   * content; the scroll itself is smooth only when motion is allowed.
   */
  /**
   * A search jump may land in a collapsed advanced section, so it expands
   * first; the bar scrolls and highlights on the next frame.
   */
  const prepareSearchJump = (target: { id: string; section: string }) => {
    const anchor = SETTINGS_ANCHOR_FOR_SECTION[target.section]
    if (anchor && (ADVANCED_SECTION_IDS as readonly string[]).includes(anchor)) {
      setOpenAdvanced((prev) => (prev.includes(anchor) ? prev : [...prev, anchor]))
    }
  }

  const jumpToSection = (id: string) => {
    if ((ADVANCED_SECTION_IDS as readonly string[]).includes(id)) {
      setOpenAdvanced((prev) => (prev.includes(id) ? prev : [...prev, id]))
    }
    document.getElementById(id)?.scrollIntoView({
      behavior: motionOK() ? 'smooth' : 'auto',
      block: 'start',
    })
  }

  const meta = PROVIDERS.find((p) => p.key === provider) ?? PROVIDERS[0]!

  // #7701: a member's page is its own render, not the owner's page with holes in it. Everything below
  // reads the install's single settings row - the AI key among it - and this page already says so
  // where it branches on `seatRefusalOf(settingsRead.error)` and draws a seat refusal instead of a
  // retry (#7592). What a member does have is the preferences migration 749 made per-actor, so those
  // are what the page is for them.
  if (seatKnown && !isOwner)
    return (
      <div className="w-full space-y-5">
        <MotionSurface id="settings.page">
          <PageHeader title={t('settings.page.title')} subtitle={t('settings.page.subtitle')} />
        </MotionSurface>
        <MemberSettingsPanel />
      </div>
    )

  return (
    <div className="w-full space-y-5">
      <MotionSurface id="settings.page">
        <PageHeader title={t('settings.page.title')} subtitle={t('settings.page.subtitle')} />
      </MotionSurface>

      {submitBlock === 'failed' && seatRefusalOf(settingsRead.error) !== null && (
        // A member's own page (#7592): the settings row is the install's, so the read is refused by
        // the seat rather than failing. The shared component says whose it is, with no retry.
        <LocalizedLoadFailure
          error={settingsRead.error}
          what={t('failure.what.settings')}
        />
      )}
      {submitBlock === 'failed' && seatRefusalOf(settingsRead.error) === null && (
        <Callout tone="danger" title={t('settings.read.failed.title')}>
          <p>{t('settings.read.failed.body')}</p>
          <Button onClick={() => void settingsRead.refetch()} loading={settingsRead.isFetching}>
            {t('settings.read.failed.retry')}
          </Button>
        </Callout>
      )}
      {submitBlock === 'loading' && (
        <Callout tone="neutral" title={t('settings.read.loading.title')}>
          {t('settings.read.loading.body')}
        </Callout>
      )}
      {/* The lock read answered nothing, so the page cannot say whether a session holds the
          settings. It says that and offers the read again, instead of drawing an open form the
          server would refuse at submit. */}
      {submitBlock === 'lock-unknown' && maxLockQuery.isError && (
        <Callout tone="danger" title={t('settings.lock.unknown.title')}>
          <p>{t('settings.lock.unknown.body')}</p>
          <Button onClick={() => void maxLockQuery.refetch()}>
            {t('settings.read.failed.retry')}
          </Button>
        </Callout>
      )}

      <SettingsStateShell />
      <SectionJumpNav onJump={jumpToSection} />
      <SettingsSearchBar
        anchorForSection={SETTINGS_ANCHOR_FOR_SECTION}
        onJump={prepareSearchJump}
      />

      {/* The screens that live on their own route. The sidebar links most of them; these eight had
          no row anywhere, so this is where they are reachable. */}
      <SubScreensSection />

      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-ai"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SectionHeader title={t('settings.ai.heading')} />

          {/* Choose-one via ChipPicker (audit C6): active = accent tint + ring. */}
          <ChipPicker<AIProvider>
            label={t('settings.ai.heading')}
            value={provider}
            onChange={setProvider}
            items={PROVIDERS.map((p) => ({ value: p.key, label: t(p.labelKey) }))}
          />
          {meta.hintKey && <p className="text-xs text-status-warning-text">{t(meta.hintKey)}</p>}
          {provider === 'custom-endpoint' && (
            <p className="mt-1 text-xs text-tertiary">
              {t('settings.ai.endpoint.receives')}{' '}
              <code>{'{ v, feature, system, prompt, schema }'}</code>{' '}
              {t('settings.ai.endpoint.mustReply')} <code>{'{ "result": string | object }'}</code> —{' '}
              <a
                href="https://github.com/Agono0/learning-hub/blob/main/docs/ai-providers.md"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t('settings.ai.endpoint.contract')}
              </a>
              .
            </p>
          )}

          <div className="panel-inset p-3">
            <div className="label mb-1.5">{t('settings.ai.presets.heading')}</div>
            <div ref={presetsRef} className="flex flex-wrap gap-1.5">
              {AI_PRESETS.map((preset) => (
                <button
                  key={preset.labelKey}
                  type="button"
                  onClick={() => {
                    setProvider(preset.provider)
                    setModel(preset.model)
                    setBaseUrl(preset.baseUrl)
                  }}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-indigo-500 hover:text-ac-text [@media(pointer:coarse)]:min-h-11 dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:text-secondary dark:hover:border-indigo-500 dark:hover:text-indigo-300"
                >
                  {t(preset.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('settings.ai.model.label')}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={meta.placeholderKey ? t(meta.placeholderKey) : meta.modelPlaceholder}
            />
            {meta.needsBaseUrl && (
              <TextField
                label={t('settings.ai.baseUrl.label')}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={
                  provider === 'ollama'
                    ? 'http://localhost:11434/v1'
                    : provider === 'custom-endpoint'
                      ? 'https://your-service.example.com/ai'
                      : 'https://your-endpoint/v1'
                }
              />
            )}
            {meta.needsKey && (
              <TextField
                label={
                  s?.hasApiKey ? t('settings.ai.apiKey.savedLabel') : t('settings.ai.apiKey.label')
                }
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-…"
              />
            )}
            {meta.needsHeaders && (
              <TextArea
                className="sm:col-span-2 [&_textarea]:min-h-16 [&_textarea]:font-mono [&_textarea]:text-xs"
                label={
                  s?.hasHeaders
                    ? t('settings.ai.headers.savedLabel')
                    : t('settings.ai.headers.label')
                }
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                placeholder={'{"Authorization": "Bearer …", "X-My-Header": "value"}'}
              />
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              className="btn [@media(pointer:coarse)]:min-h-11"
              onClick={() => test.mutate()}
              disabled={test.isPending}
            >
              <Wand2 className="h-4 w-4" />{' '}
              {test.isPending ? t('settings.ai.test.pending') : t('settings.ai.test.idle')}
            </button>
            {testResult && (
              <span
                className={`text-sm ${testResult.ok ? 'text-status-success-text' : 'text-danger-text'}`}
              >
                {testResult.text}
              </span>
            )}
          </div>
        </GlassPanel>
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <DetoxWizard />
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <SemanticIndexPanel />
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <PushSettingsPanel />
      </MotionSurface>

      {/* ── Add a device (lane L5): one-time code that signs another browser in ── */}
      <MotionSurface id="settings.page" when="view">
        <AddDevicePanel />
      </MotionSurface>

      {/* ── Learner profile (onboarding engine; tunes the knobs below) ── */}
      <MotionSurface id="settings.page" when="view">
        <LearnerProfileSection />
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-scheduler"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SectionHeader title={t('settings.scheduler.heading')} />
          <Slider
            label={t('settings.scheduler.retention')}
            min={50}
            max={97}
            value={Math.round(retention * 100)}
            onChange={(v) => setRetention(v / 100)}
            format={(v) => `${v}%`}
          />
          {retention > 0.95 && (
            <p className="text-xs text-status-warning-text">
              {t('settings.scheduler.retentionWarning', { high: 95, sweet: 90 })}
            </p>
          )}
          <Slider
            label={t('settings.scheduler.sessionLength')}
            min={5}
            max={90}
            step={5}
            value={sessionMinutes}
            onChange={setSessionMinutes}
            format={(v) => t('settings.scheduler.format.min', { count: v })}
          />
          <Slider
            label={t('settings.scheduler.reviewTarget')}
            min={5}
            max={100}
            step={5}
            value={reviewTarget}
            onChange={setReviewTarget}
            format={(v) => t('settings.scheduler.format.reviews', { count: v })}
          />
          <p className="mt-1 text-xs text-tertiary">
            {t('settings.scheduler.reviewTargetHint', { target: 20 })}
          </p>
        </GlassPanel>
      </MotionSurface>

      {/* Ambient mixer settings: registry-backed rows, live apply (SET-006). */}
      <MotionSurface id="settings.page" when="view">
        <AmbientSection />
        <PracticeSection />
        <OfflineQueueSection />
        <PerformanceSection />
        <EditorPrefsSection />
        <CachedReadsSection />
      </MotionSurface>

      {/* Playback and per-surface volumes (spec 13.46, 13.81). */}
      <MotionSurface id="settings.page" when="view">
        <PlaybackSection />
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-appearance"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SectionHeader title={t('settings.appearance.heading')} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="label">{t('settings.appearance.theme')}</div>
              <div className="text-sm text-tertiary">{t('settings.appearance.themeHint')}</div>
            </div>
            <div
              role="group"
              aria-label={t('settings.appearance.themeAria')}
              className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100/70 p-1 dark:border-(--hub-border) dark:bg-(--hub-sunken)"
            >
              {(
                [
                  { key: 'dark', label: t('settings.theme.dark'), icon: Moon },
                  { key: 'light', label: t('settings.theme.light'), icon: Sun },
                  { key: 'system', label: t('settings.theme.system'), icon: Monitor },
                  { key: 'e-ink', label: t('settings.theme.eink'), icon: BookOpen },
                  { key: 'schedule', label: t('settings.theme.schedule'), icon: Clock },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon
                const active = theme === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => selectTheme(opt.key)}
                    disabled={themeControlBlock(submitBlock)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors [@media(pointer:coarse)]:min-h-11 ${
                      active
                        ? 'bg-white text-ac-text shadow-xs dark:bg-(--hub-panel-2) dark:text-indigo-300'
                        : 'text-neutral-600 hover:text-neutral-900 dark:text-faint dark:hover:text-neutral-200'
                    } h-6 [@media(pointer:coarse)]:min-h-11`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Color palette — re-skins the whole app and the 3D world mood.
              ChipPicker carries the palette preview swatches in its icon slot
              (audit C6); selection state stays the ThemeSync store. */}
          <div>
            <div className="label mb-1">{t('settings.appearance.palette')}</div>
            <div className="mb-2.5 text-sm text-tertiary">
              {t('settings.appearance.paletteHint')}
            </div>
            <ChipPicker<PaletteId>
              label={t('settings.appearance.palette')}
              value={palette}
              onChange={setPalette}
              items={PALETTES.map((p) => ({
                value: p.id,
                label: p.label,
                ...(p.id === DEFAULT_PALETTE
                  ? { hint: t('settings.appearance.paletteDefault') }
                  : {}),
                icon: (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10"
                  >
                    {p.swatch.map((c) => (
                      <span key={c} className="h-full flex-1" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                ),
              }))}
            />
            <PaletteContrastMarks />
          </div>
        </GlassPanel>

        <MotionSection />
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <LanguageSection />
        <CalendarSection />
        <AppearanceSection />
        <SimpleModeSection />
        <CognitivePrefsSection />
        <OnboardingTipsSection />
        <StudyDefaultsSection />
        <KeyboardSection />
        <BackupSection />
        <PrivacySection />
        <GlassPanel
          as="section"
          radius={18}
          id="settings-shared-space"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SharedSpace />
        </GlassPanel>
        <GlassPanel
          as="section"
          radius={18}
          id="settings-sounds"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SoundControls />
        </GlassPanel>
      </MotionSurface>

      {/* Nearby devices and local sync (spec 26, LSYN-021 to LSYN-028). */}
      <MotionSurface id="settings.page" when="view">
        <DiscoverySyncSection />
      </MotionSurface>

      {/* Page history retention: the window, the storage each choice keeps (spec 12 HIS-022). */}
      <MotionSurface id="settings.page" when="view">
        <GlassPanel as="section" radius={18} className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24">
          <HistoryRetentionSection t={t} />
        </GlassPanel>
      </MotionSurface>

      {/* Command hotkeys: remap, chords, conflicts, import/export (PR E). */}
      <MotionSurface id="settings.page" when="view">
        <HotkeysSection />
      </MotionSurface>

      {/* What is waiting to sync: the offline queue as rows, with why a row is stuck and the one
          action that clears it (spec 12.22 HIS-280 to HIS-282). */}
      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-sync-queue"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SyncQueue />
        </GlassPanel>
      </MotionSurface>

      {/* Diagnostics: local log and the support bundle (spec 22/01). */}
      <MotionSurface id="settings.page" when="view">
        <GlassPanel as="section" radius={18} className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24">
          <DiagnosticsSection />
        </GlassPanel>
      </MotionSurface>

      {/* Sensory — haptics opt-out (F-06): vibration feedback stays calm by default. */}
      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-haptics"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          {/* Kit Toggle (audit C4) — 44px ARIA switch; state mapping unchanged. */}
          <Toggle
            checked={hapticsOn}
            onChange={setHapticsOn}
            label={
              <span className="flex items-center gap-2">
                <Vibrate className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                {t('settings.haptics.label')}
              </span>
            }
            description={t('settings.haptics.description')}
          />
        </GlassPanel>
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-fsrs"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          <SectionHeader
            title={t('settings.fsrs.heading')}
            action={
              <Badge tone={s?.hasCustomWeights ? 'success' : 'neutral'}>
                {s?.hasCustomWeights
                  ? t('settings.fsrs.badge.personalized')
                  : t('settings.fsrs.badge.default')}
              </Badge>
            }
          />
          <p className="text-xs text-tertiary">
            {t('settings.fsrs.intro', { weights: 21, minReviews: 50 })}
          </p>

          <FsrsComparison query={fsrsQuery} />

          <TextArea
            className="[&_textarea]:min-h-16 [&_textarea]:font-mono [&_textarea]:text-xs"
            label={t('settings.fsrs.weights.label', { weights: 21 })}
            value={weightsDraft}
            onChange={(e) => setWeightsDraft(e.target.value)}
            placeholder={FSRS6_DEFAULT_WEIGHTS.join(', ')}
          />

          <Toggle
            checked={rescheduleOnSave}
            onChange={setRescheduleOnSave}
            label={t('settings.fsrs.reschedule')}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="btn [@media(pointer:coarse)]:min-h-11"
              disabled={fsrsAction.isPending}
              onClick={() => fsrsAction.mutate({ mode: 'optimize', reschedule: rescheduleOnSave })}
            >
              <Sparkles className="h-4 w-4" />{' '}
              {fsrsAction.isPending
                ? t('settings.fsrs.optimize.pending')
                : t('settings.fsrs.optimize.idle')}
            </button>
            <button
              className="btn-ghost [@media(pointer:coarse)]:min-h-11"
              disabled={fsrsAction.isPending || !weightsDraft.trim()}
              onClick={() =>
                fsrsAction.mutate({
                  mode: 'set',
                  weights: weightsDraft,
                  reschedule: rescheduleOnSave,
                })
              }
            >
              {t('settings.fsrs.apply')}
            </button>
            <button
              className="btn-ghost [@media(pointer:coarse)]:min-h-11"
              disabled={fsrsAction.isPending}
              onClick={() => setResetDialogOpen(true)}
            >
              <RotateCcw className="h-4 w-4" /> {t('settings.fsrs.reset')}
            </button>
          </div>

          {/* Confirmation gate (kit AlertDialog): resetting weights discards the
              personalized fit and — with the toggle above — replays the revlog
              for every reviewed card, so it deserves one explicit confirm. */}
          <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('settings.fsrs.resetDialog.title')}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t('settings.fsrs.resetDialog.body', { weights: 21 })}
                  {rescheduleOnSave ? t('settings.fsrs.resetDialog.rescheduleNote') : ''}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('settings.fsrs.resetDialog.cancel')}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => fsrsAction.mutate({ mode: 'reset', reschedule: rescheduleOnSave })}
                >
                  {t('settings.fsrs.reset')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {fsrsMessage && (
            <p
              className={`text-xs ${fsrsMessage.ok ? 'text-status-success-text' : 'text-status-warning-text'}`}
            >
              {fsrsMessage.text}
            </p>
          )}
        </GlassPanel>
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-reminders"
          className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
        >
          {/* Audit: the long action used to clip at the right viewport edge on
              390px and fought the sentence-case law (it inherited the header's
              CSS uppercase). Short visible label; the full wording lives on
              title/aria; flex-wrap lets the action drop to its own row. */}
          <SectionHeader
            icon={Bell}
            title={t('settings.reminders.heading')}
            className="flex-wrap"
            action={
              <Link
                href="/notifications"
                aria-label={t('settings.reminders.openCenter')}
                title={t('settings.reminders.openCenter')}
                className="normal-case text-xs underline underline-offset-2 text-secondary"
              >
                {t('settings.reminders.perChannel')}
              </Link>
            }
          />
          <p className="text-xs text-tertiary">{t('settings.reminders.intro')}</p>
          <PermissionGate
            permission="notifications"
            reason={t('settings.reminders.permissionReason')}
          />

          <Toggle
            checked={remindersEnabled}
            onChange={setRemindersEnabled}
            label={t('settings.reminders.enabled')}
          />

          {remindersEnabled && (
            <div className="space-y-4 pt-2">
              <div ref={quietHoursRef} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField
                  label={t('settings.reminders.quietStart')}
                  type="time"
                  value={remindersQuietStart}
                  onChange={(e) => setRemindersQuietStart(e.target.value)}
                />
                <TextField
                  label={t('settings.reminders.quietEnd')}
                  type="time"
                  value={remindersQuietEnd}
                  onChange={(e) => setRemindersQuietEnd(e.target.value)}
                />
              </div>

              <div>
                <Slider
                  label={t('settings.reminders.dailyCap')}
                  min={1}
                  max={10}
                  value={remindersDailyCap}
                  onChange={setRemindersDailyCap}
                  format={(v) => t('settings.reminders.format.perDay', { count: v })}
                />
                <p className="mt-1 text-xs text-tertiary">{t('settings.reminders.dailyCapHint')}</p>
              </div>

              <div>
                <div className="label mb-2 block">{t('settings.reminders.triggers')}</div>
                <div ref={triggersRef} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { id: 'daily_review', label: t('settings.reminders.kind.daily_review') },
                    { id: 'streak_saver', label: t('settings.reminders.kind.streak_saver') },
                    {
                      id: 'break_reminder',
                      label: t('settings.reminders.kind.break_reminder', { minutes: 50 }),
                    },
                    {
                      id: 'curriculum_nudge',
                      label: t('settings.reminders.kind.curriculum_nudge', { days: 2 }),
                    },
                  ].map((kind) => (
                    <Toggle
                      key={kind.id}
                      checked={remindersKinds.includes(kind.id)}
                      onChange={(next) => {
                        setRemindersKinds(
                          next
                            ? [...remindersKinds, kind.id]
                            : remindersKinds.filter((k) => k !== kind.id),
                        )
                      }}
                      label={kind.label}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  className="btn-ghost text-xs [@media(pointer:coarse)]:min-h-11"
                  onClick={async () => {
                    setTestNotifMsg(t('settings.reminders.test.sending'))
                    const ok = await deliverNotification({
                      kind: 'daily_review',
                      title: t('settings.reminders.test.title'),
                      body: t('settings.reminders.test.body'),
                      actionUrl: '/settings',
                      priority: 1,
                    })
                    if (ok) {
                      setTestNotifMsg(t('settings.reminders.test.dispatched'))
                    } else {
                      setTestNotifMsg(t('settings.reminders.test.blocked'))
                    }
                  }}
                >
                  {t('settings.reminders.test.send')}
                </button>
                {testNotifMsg && <span className="text-xs text-faint">{testNotifMsg}</span>}
              </div>
            </div>
          )}
        </GlassPanel>
      </MotionSurface>

      {/* ── While the app is open (SET-006 follow-up): the in-app notice channel,
          deliberately separate from the reminder controls above it. ── */}
      <MotionSurface id="settings.page" when="view">
        <InAppNotices />
      </MotionSurface>

      {/* ── Device Permissions (summary → Permission Center) ── */}
      <MotionSurface id="settings.page" when="view">
        <GlassPanel
          as="section"
          radius={18}
          id="settings-permissions"
          className="p-4 scroll-mt-32 space-y-3 md:scroll-mt-24"
        >
          <SectionHeader
            icon={LockKeyhole}
            title={t('settings.permissions.heading')}
            action={
              <Link
                href="/permissions"
                className="btn-secondary inline-flex min-h-[44px] items-center px-3 text-sm"
              >
                {t('settings.permissions.openCenter')}
              </Link>
            }
          />
          <p className="text-xs text-tertiary">{t('settings.permissions.intro')}</p>
          <PermissionSummaryLine />
        </GlassPanel>
      </MotionSurface>

      {/* ── Updates (O1-14): channel + cadence, device-local (audit L7a) ── */}
      <MotionSurface id="settings.page" when="view">
        <UpdatesSettingsSection />
      </MotionSurface>

      {/* ── Keyboard shortcuts (S3-35): the task-shortcut map, per device ── */}
      <MotionSurface id="settings.page" when="view">
        <ShortcutsSection />
      </MotionSurface>

      {/* ── Low-frequency sections (audit L6): collapsed accordion so the page
          scans; the jump chips expand an item before scrolling to it. ── */}
      <MotionSurface id="settings.page" when="view">
        <SimpleModeGate section="advanced">
          <Accordion
            type="multiple"
            value={openAdvanced}
            onValueChange={setOpenAdvanced}
            className="space-y-4"
          >
            <OnlineIdentitySection />
            <PowerToolsSection />
            <AnkiConnectSection />
            <WorldSettingsSection />
          </Accordion>
        </SimpleModeGate>
      </MotionSurface>

      <MotionSurface id="settings.page" when="view">
        {settingsLocked && (
          <Callout tone="warning" title={t('settings.lock.title')}>
            {t('settings.lock.body')}
          </Callout>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => save.mutate(undefined)}
            loading={save.isPending}
            disabled={submitBlock !== null}
          >
            {t('settings.save.button')}
          </Button>
          {submitBlock === 'loading' || submitBlock === 'failed' ? (
            <p className="text-xs text-tertiary" role="status">
              {submitBlock === 'failed'
                ? t('settings.read.blocked.failed')
                : t('settings.read.blocked.loading')}
            </p>
          ) : null}
          <p className="text-xs text-tertiary">{t('settings.save.deviceNote')}</p>
        </div>
        <UnsavedChanges dirty={unsavedKeys} onReset={hydrate} />
      </MotionSurface>
    </div>
  )
}

type IdentityMode = 'device_key' | 'magic_link' | 'offline'

// ── Learner profile (packages/core/src/learner-profile) ─────────────────────

/**
 * localStorage record for the dashboard's undo banner (ProfileTunedBanner).
 * Same shape the onboarding wizard writes — keep both writers in sync.
 */
interface ProfileAppliedRecord {
  changes: ProfileKnobChange[]
  archetypeLabel: string
  previous: { sessionMinutes: number; desiredRetention: number }
  previousProfile?: LearnerProfile | null
}

const PROFILE_APPLIED_KEY = 'lh-profile-applied'

/** Human words for the profile enums (display only — the engine owns the values). */
const CHRONO_WORDS: Record<ProfileChronotype, string> = {
  lark: 'settings.profile.chrono.lark',
  intermediate: 'settings.profile.chrono.intermediate',
  owl: 'settings.profile.chrono.owl',
}
const ATTENTION_WORDS: Record<AttentionStyle, string> = {
  sustained: 'settings.profile.attention.sustained',
  sprints: 'settings.profile.attention.sprints',
  variable: 'settings.profile.attention.variable',
}
const GOAL_WORDS: Record<GoalHorizon, string> = {
  exam: 'settings.profile.goalType.exam',
  skill: 'settings.profile.goalType.skill',
  lifelong: 'settings.profile.goalType.lifelong',
}

const TRAIT_BARS = [
  { key: 'challengeAppetite', labelKey: 'settings.profile.trait.challengeAppetite' },
  { key: 'structureNeed', labelKey: 'settings.profile.trait.structureNeed' },
  { key: 'noveltySeeking', labelKey: 'settings.profile.trait.noveltySeeking' },
] as const

/**
 * "Learner profile" section: shows the applied archetype + traits when one
 * exists (EmptyState + preset picker otherwise), with a preset Sheet that
 * applies exactly like the onboarding wizard (profileFromPreset + applyProfile
 * against the current settings values, PUT learnerProfile + sessionMinutes +
 * desiredRetention) and refreshes the dashboard undo record.
 */
function LearnerProfileSection() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const { toast } = useToast()
  const { data } = useQuery<{ settings: SettingsRow }>({
    queryKey: queryKeys.settings,
    queryFn: () => apiGet<{ settings: SettingsRow }>('/api/settings'),
  })
  const s = data?.settings
  const profile = s?.learnerProfile ?? null
  const [presetOpen, setPresetOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  // Removing the profile overwrites the traits in place, so there is nothing to
  // restore from afterwards: the question is the last chance to stop (spec 16.55).
  const { ask, confirmDialog } = useConfirm()

  const applyPreset = useMutation({
    mutationFn: async (presetId: string) => {
      if (!s) throw new Error(t('settings.profile.error.notLoaded'))
      const next = profileFromPreset(presetId)
      if (!next) throw new Error(t('settings.profile.error.unknownPreset'))
      const changes = applyProfile(next, {
        sessionMinutes: s.sessionMinutes,
        desiredRetention: s.desiredRetention,
      })
      const applied: LearnerProfile = {
        ...next,
        appliedKnobs: knobsToRecord(changes),
        createdAt: new Date().toISOString(),
      }
      const sessionChange = changes.find((c) => c.key === 'sessionMinutes')
      const retentionChange = changes.find((c) => c.key === 'desiredRetention')
      await apiSend('/api/settings', 'PUT', {
        learnerProfile: applied,
        ...(sessionChange ? { sessionMinutes: Number(sessionChange.to) } : {}),
        ...(retentionChange ? { desiredRetention: Number(retentionChange.to) } : {}),
      })
      // Refresh the dashboard undo banner record (ProfileTunedBanner reads it).
      const bannerRecord: ProfileAppliedRecord = {
        changes,
        archetypeLabel: applied.archetypeLabel,
        previous: { sessionMinutes: s.sessionMinutes, desiredRetention: s.desiredRetention },
        // Undo puts the profile back as it was (or clears it when there was none).
        previousProfile: s.learnerProfile ?? null,
      }
      try {
        window.localStorage.setItem(PROFILE_APPLIED_KEY, JSON.stringify(bannerRecord))
      } catch {
        // The banner is cosmetic — the profile itself is persisted server-side.
      }
    },
    onSuccess: () => {
      setPresetOpen(false)
      setMessage(null)
      toast({
        title: t('settings.profile.toast.applied.title'),
        description: t('settings.profile.toast.applied.body'),
        tone: 'success',
      })
      void qc.invalidateQueries({ queryKey: queryKeys.settings })
    },
    onError: (e: Error) => setMessage(writeFailureText(e, 'failure.what.change')),
  })

  const removeProfile = useMutation({
    mutationFn: () => apiSend('/api/settings', 'PUT', { learnerProfile: null }),
    onSuccess: () => {
      setMessage(null)
      toast({ title: t('settings.profile.toast.removed'), tone: 'neutral' })
      void qc.invalidateQueries({ queryKey: queryKeys.settings })
    },
    onError: (e: Error) => setMessage(writeFailureText(e, 'failure.what.change')),
  })

  const presetSheet = (
    <Sheet
      open={presetOpen}
      onClose={() => setPresetOpen(false)}
      title={t('settings.profile.presetSheet.title')}
      footer={
        <Button
          variant="ghost"
          onClick={() => setPresetOpen(false)}
          disabled={applyPreset.isPending}
        >
          {t('settings.profile.cancel')}
        </Button>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {LEARNER_PRESETS.map((preset) => {
          const active = profile?.presetId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset.mutate(preset.id)}
              aria-pressed={active}
              disabled={applyPreset.isPending}
              className={`min-h-[44px] rounded-xl border p-3 text-start transition-colors ${
                active
                  ? 'border-transparent bg-hub-accent/10 text-ac-text ring-2 ring-(--ac-strong)'
                  : 'border-(--glass-border) text-secondary hover:bg-hub-accent/5'
              }`}
            >
              <div className="text-sm font-medium">{preset.label}</div>
              <div className="mt-0.5 text-xs text-tertiary">{preset.blurb}</div>
            </button>
          )
        })}
      </div>
    </Sheet>
  )

  return (
    <GlassPanel
      as="section"
      radius={18}
      id="settings-profile"
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader
        icon={User}
        title={t('settings.profile.heading')}
        action={profile ? <Badge tone="accent">{profile.archetypeLabel}</Badge> : undefined}
      />
      <p className="text-xs text-tertiary">{t('settings.profile.intro')}</p>

      {profile ? (
        <div className="space-y-4">
          {profile.presetId && (
            <p className="text-xs text-tertiary">
              {t('settings.profile.fromPreset', {
                preset:
                  LEARNER_PRESETS.find((p) => p.id === profile.presetId)?.label ?? profile.presetId,
              })}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('settings.profile.focusWindow')}</div>
              <div className="mt-0.5 text-sm font-medium">
                {t(CHRONO_WORDS[profile.traits.chronotype])}
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('settings.profile.attentionStyle')}</div>
              <div className="mt-0.5 text-sm font-medium">
                {t(ATTENTION_WORDS[profile.traits.attentionStyle])}
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">{t('settings.profile.goal')}</div>
              <div className="mt-0.5 text-sm font-medium">
                {t(GOAL_WORDS[profile.traits.goalHorizon])}
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {TRAIT_BARS.map((bar) => (
              <div key={bar.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-secondary">{t(bar.labelKey)}</span>
                  <span className="tabular-nums text-tertiary">
                    {formatAppPercent(profile.traits[bar.key])}
                  </span>
                </div>
                <ProgressBar value={profile.traits[bar.key]} label={t(bar.labelKey)} />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setPresetOpen(true)}>
              {t('settings.profile.switchPreset')}
            </Button>
            <Button
              variant="ghost"
              loading={removeProfile.isPending}
              onClick={async () => {
                const ok = await ask({
                  title: t('settings.profile.removeConfirm.title'),
                  description: t('settings.profile.removeConfirm.body'),
                  confirmLabel: t('settings.profile.remove'),
                  cancelLabel: t('destructive.confirm.cancel'),
                  destructive: true,
                })
                if (ok) removeProfile.mutate()
              }}
            >
              {t('settings.profile.remove')}
            </Button>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title={t('settings.profile.empty.title')}
          action={
            <Button variant="secondary" onClick={() => setPresetOpen(true)}>
              {t('settings.profile.empty.action')}
            </Button>
          }
        >
          {t('settings.profile.empty.body')}
        </EmptyState>
      )}

      {message && (
        <p role="alert" className="text-xs text-danger-text">
          {message}
        </p>
      )}
      {presetSheet}
      {confirmDialog}
    </GlassPanel>
  )
}

const IDENTITY_MODES: ReadonlyArray<{ id: IdentityMode; titleKey: string; descKey: string }> = [
  {
    id: 'offline',
    titleKey: 'settings.online.mode.offline.title',
    descKey: 'settings.online.mode.offline.desc',
  },
  {
    id: 'device_key',
    titleKey: 'settings.online.mode.deviceKey.title',
    descKey: 'settings.online.mode.deviceKey.desc',
  },
  {
    id: 'magic_link',
    titleKey: 'settings.online.mode.magicLink.title',
    descKey: 'settings.online.mode.magicLink.desc',
  },
]

/** GET /api/anki/connect — mapped cards (only the count is shown here). */
interface AnkiMappingsResponse {
  ok: boolean
  count: number
  mappings: Array<{
    cardId: number
    ankiNoteId: number
    ankiCardId: number | null
    syncMode: string
    lastSyncAt: string
  }>
}

/**
 * Read a validated enum choice from localStorage AFTER mount (hydration-safe:
 * the first client render matches the server, which always sees the fallback).
 * Malformed or absent values count as absent. Mirrors ProfileTunedBanner.
 */
function readStoredChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return allowed.includes(raw as T) ? (raw as T) : fallback
  } catch {
    return fallback
  }
}

/**
 * Persist a device-local choice. Storage being unavailable (private mode,
 * quota) must never break the UI — the preference is cosmetic.
 */
function writeStoredChoice(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Device-local preference — ignore storage failures.
  }
}

/**
 * Device-local Quick-HUD presentation style (audit L7a). Deliberately NOT part
 * of the server settings payload — it is a per-device presentation preference
 * and the settings schema change is out of scope for this pass. Key:
 * `lh-quickhud-style`; consumers (e.g. the Quick-HUD launcher) read the same
 * key. Scope: this device only.
 */
const QUICKHUD_STYLE_KEY = 'lh-quickhud-style'
const QUICKHUD_STYLES = ['spotlight', 'tray', 'palette'] as const
type QuickHudStyle = (typeof QUICKHUD_STYLES)[number]

/**
 * Device-local Anki sync mode (audit L7a). Same reasoning as the Quick-HUD
 * style: presentation/device preference, kept in localStorage under
 * `lh-anki-mode` instead of the server settings schema. Scope: this device
 * only; still feeds the AnkiConnect `test_connection` POST below.
 */
const ANKI_MODE_KEY = 'lh-anki-mode'
const ANKI_MODES = ['live_loopback', 'apkg_export', 'mirror_readonly'] as const
type AnkiSyncMode = (typeof ANKI_MODES)[number]

export function OnlineIdentitySection() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const { toast } = useToast()
  const identityQuery = useQuery({
    queryKey: ['online-identity'],
    queryFn: () =>
      apiGet<{
        ok: boolean
        identity: {
          id: number
          mode: 'device_key' | 'magic_link' | 'offline'
          userId: string
          alias: string
          pubKey: string | null
        }
        prefs: {
          showOnLeaderboard: boolean
          allowBuddyRequests: boolean
          sharePresence: boolean
        }
        server: string
      }>('/api/online/identity'),
  })

  /**
   * A read that has not answered is not an identity.
   *
   * The form's state starts at defaults: offline, an empty alias, both preferences on. Drawing
   * the form anyway and letting Update send it writes those defaults over whatever is stored —
   * a failed read that loses the reader's identity instead of only misleading them. So the
   * failure takes the form's place: no fields, no Update button, and the read offered again.
   */
  const identityFailed = identityQuery.isError

  const [mode, setMode] = useState<IdentityMode>('offline')
  const [alias, setAlias] = useState('')
  const [serverUrl, setServerUrl] = useState('')
  const [showLeaderboard, setShowLeaderboard] = useState(true)
  const [allowBuddies, setAllowBuddies] = useState(true)

  useEffect(() => {
    if (identityQuery.data) {
      setMode(identityQuery.data.identity.mode)
      setAlias(identityQuery.data.identity.alias)
      setServerUrl(identityQuery.data.server)
      setShowLeaderboard(identityQuery.data.prefs.showOnLeaderboard)
      setAllowBuddies(identityQuery.data.prefs.allowBuddyRequests)
    }
  }, [identityQuery.data])

  const saveMutation = useMutation({
    mutationFn: () =>
      apiSend('/api/online/identity', 'POST', {
        mode,
        alias: alias.trim() || t('settings.online.defaultAlias'),
        serverUrl: serverUrl.trim() || undefined,
        showOnLeaderboard: showLeaderboard,
        allowBuddyRequests: allowBuddies,
      }),
    onSuccess: () => {
      toast({
        title: t('settings.online.toast.updated.title'),
        description: t('settings.online.toast.updated.body'),
        tone: 'success',
      })
      void qc.invalidateQueries({ queryKey: ['online-identity'] })
    },
    onError: () => {
      toast({ title: t('settings.online.toast.failed'), tone: 'danger' })
    },
  })

  return (
    <AccordionItem
      value="settings-online"
      id="settings-online"
      className="scroll-mt-32 md:scroll-mt-24"
    >
      {/* Audit: on 390px the title used to truncate mid-word ("Online
          Engagement & L") while the trailing badge kept its space. One
          wrapping row: the title grows and wraps at word boundaries, the
          badge drops beneath it when tight, and the chevron stays put. */}
      <AccordionTrigger>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <IconTile icon={Globe} size="sm" />
          <span className="min-w-0 grow break-words">{t('settings.online.heading')}</span>
          {identityFailed ? null : (
            <Badge
              tone={mode === 'device_key' ? 'success' : mode === 'offline' ? 'neutral' : 'accent'}
            >
              {mode === 'device_key'
                ? t('settings.online.badge.deviceKey')
                : mode === 'offline'
                  ? t('settings.online.badge.offline')
                  : t('settings.online.badge.magicLink')}
            </Badge>
          )}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        {identityFailed ? (
          <div className="pt-3">
            <LocalizedLoadFailure
              error={identityQuery.error}
              what={t('failure.what.onlineIdentity')}
              onRetry={() => void identityQuery.refetch()}
            />
          </div>
        ) : (
          <div className="space-y-4 pt-3">
            <p className="text-xs text-faint">{t('settings.online.intro', { percent: 100 })}</p>

            <div className="space-y-3 pt-2">
              {/* Choose-one via ChipPicker (audit C6) — hints carry the mode copy. */}
              <ChipPicker<IdentityMode>
                label={t('settings.online.mode.label')}
                value={mode}
                onChange={setMode}
                items={IDENTITY_MODES.map((opt) => ({
                  value: opt.id,
                  label: t(opt.titleKey),
                  hint: t(opt.descKey),
                }))}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={t('settings.online.alias.label')}
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder={t('settings.online.alias.placeholder')}
                  maxLength={40}
                />
                <TextField
                  label={t('settings.online.server.label')}
                  type="url"
                  className="[&_input]:font-mono [&_input]:text-xs"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="https://learning-hub-engagement.workers.dev"
                />
              </div>

              <div className="space-y-2 pt-1">
                <Toggle
                  checked={showLeaderboard}
                  onChange={setShowLeaderboard}
                  label={t('settings.online.leaderboard')}
                />
                <Toggle
                  checked={allowBuddies}
                  onChange={setAllowBuddies}
                  label={t('settings.online.buddies')}
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <Button
                  variant="ghost"
                  loading={saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                >
                  {t('settings.online.update')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  )
}

function PowerToolsSection() {
  const { t } = useAppTranslator()
  // Audit L7a: the Quick-HUD style used to live only in component state and
  // was lost on reload. It now hydrates from localStorage after mount and
  // writes through on change. Device-local scope (see QUICKHUD_STYLE_KEY).
  const [hudStyle, setHudStyle] = useState<QuickHudStyle>('spotlight')

  useEffect(() => {
    setHudStyle(readStoredChoice(QUICKHUD_STYLE_KEY, QUICKHUD_STYLES, 'spotlight'))
  }, [])

  const changeHudStyle = (next: QuickHudStyle) => {
    setHudStyle(next)
    writeStoredChoice(QUICKHUD_STYLE_KEY, next)
  }

  return (
    <AccordionItem
      value="settings-power-tools"
      id="settings-power-tools"
      className="scroll-mt-32 md:scroll-mt-24"
    >
      <AccordionTrigger>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <IconTile icon={Command} size="sm" />
          <span className="min-w-0 grow break-words">{t('settings.powerTools.heading')}</span>
          <Badge tone="accent">{t('settings.powerTools.badge')}</Badge>
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 pt-3">
          <p className="text-xs text-faint">
            {t('settings.powerTools.introBefore')}{' '}
            <kbd className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-xs text-neutral-200 dark:bg-(--hub-panel-2)">
              Ctrl+Shift+Space
            </kbd>{' '}
            {t('settings.powerTools.introAfter')}
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            <ChipPicker<QuickHudStyle>
              label={t('settings.powerTools.style.label')}
              value={hudStyle}
              onChange={changeHudStyle}
              items={[
                {
                  value: 'spotlight',
                  label: t('settings.powerTools.style.spotlight'),
                  hint: t('settings.powerTools.style.spotlight.hint'),
                },
                {
                  value: 'tray',
                  label: t('settings.powerTools.style.tray'),
                  hint: t('settings.powerTools.style.tray.hint'),
                },
                {
                  value: 'palette',
                  label: t('settings.powerTools.style.palette'),
                  hint: t('settings.powerTools.style.palette.hint'),
                },
              ]}
            />

            <div className="flex flex-col justify-end space-y-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('toggle-quick-hud'))}
                className="btn-ghost flex items-center justify-center gap-2 border border-indigo-500/30 px-4 py-2 text-xs text-indigo-300 [@media(pointer:coarse)]:min-h-11 dark:text-indigo-300"
              >
                <Layout className="h-3.5 w-3.5" /> {t('settings.powerTools.testOpen')}
              </button>
              <div className="flex items-center gap-2 text-xs text-tertiary">
                <Smartphone className="h-3.5 w-3.5" />
                <span>{t('settings.powerTools.androidNote')}</span>
              </div>
            </div>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

function AnkiConnectSection() {
  const { t } = useAppTranslator()
  // Audit L7a: sync mode persisted device-locally (see ANKI_MODE_KEY) instead
  // of evaporating with component state; still feeds the test POST below.
  const [syncMode, setSyncMode] = useState<AnkiSyncMode>('live_loopback')
  const [testStatus, setTestStatus] = useState<string | null>(null)
  const [isTesting, setIsTesting] = useState(false)

  useEffect(() => {
    setSyncMode(readStoredChoice(ANKI_MODE_KEY, ANKI_MODES, 'live_loopback'))
  }, [])

  const changeSyncMode = (next: AnkiSyncMode) => {
    setSyncMode(next)
    writeStoredChoice(ANKI_MODE_KEY, next)
  }

  const ankiQuery = useQuery<AnkiMappingsResponse>({
    queryKey: ['anki-mappings'],
    queryFn: () => apiGet<AnkiMappingsResponse>('/api/anki/connect'),
  })

  const testConnection = async () => {
    setIsTesting(true)
    setTestStatus(t('settings.anki.test.checking'))
    try {
      const res = await apiSend<{ ok: boolean; loopbackUrl: string; status: string }>(
        '/api/anki/connect',
        'POST',
        { action: 'test_connection', syncMode },
      )
      if (res.ok) {
        setTestStatus(t('settings.anki.test.ready', { url: res.loopbackUrl }))
      } else {
        setTestStatus(t('settings.anki.test.unreachable'))
      }
    } catch {
      setTestStatus(t('settings.anki.test.loopbackUnreachable'))
    } finally {
      setIsTesting(false)
    }
  }

  return (
    <AccordionItem
      value="settings-anki"
      id="settings-anki"
      className="scroll-mt-32 md:scroll-mt-24"
    >
      <AccordionTrigger>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <IconTile icon={RefreshCw} size="sm" />
          <span className="min-w-0 grow break-words">{t('settings.anki.heading')}</span>
          <Badge tone="accent">{t('settings.anki.badge')}</Badge>
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 pt-3">
          <p className="text-xs text-faint">{t('settings.anki.intro')}</p>

          <div className="space-y-3 pt-2">
            <ChipPicker<AnkiSyncMode>
              label={t('settings.anki.mode.label')}
              value={syncMode}
              onChange={changeSyncMode}
              items={[
                {
                  value: 'live_loopback',
                  label: t('settings.anki.mode.live.label'),
                  hint: t('settings.anki.mode.live.hint'),
                },
                {
                  value: 'apkg_export',
                  label: t('settings.anki.mode.apkg.label'),
                  hint: t('settings.anki.mode.apkg.hint'),
                },
                {
                  value: 'mirror_readonly',
                  label: t('settings.anki.mode.mirror.label'),
                  hint: t('settings.anki.mode.mirror.hint'),
                },
              ]}
            />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isTesting}
                onClick={testConnection}
                className="btn px-3 py-2 text-xs [@media(pointer:coarse)]:min-h-11"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                {isTesting ? t('settings.anki.test.pending') : t('settings.anki.test.idle')}
              </button>
              {ankiQuery.isError ? (
                <LoadFailure
                  error={ankiQuery.error}
                  what="failure.what.ankiMapping"
                  onRetry={() => void ankiQuery.refetch()}
                />
              ) : (
                <span className="text-xs text-faint">
                  {t('settings.anki.mapped', { count: ankiQuery.data?.count ?? 0 })}
                </span>
              )}
              {testStatus && <span className="text-xs text-secondary">{testStatus}</span>}
            </div>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

type WorldViewMode = 'hybrid' | 'diorama' | 'third_person'
type WorldTimerTheme = 'tree' | 'hourglass' | 'campfire' | 'clockwork' | 'crystal'
type WorldIntegrationMode = 'dedicated' | 'focus_embedded' | 'hud_modal'
type WorldSoundscape = 'birds' | 'rain' | 'fire' | 'wind' | 'none'

/**
 * 3D world settings — save-model decision (audit L7b): these fields keep their
 * own instant-save endpoint (`POST /api/world/settings`, one patch per change)
 * because joining the global Save button would mean hoisting four world states
 * into the page and extending the settings PUT schema — a server-contract
 * change. To make the different model explicit, every save now confirms via
 * toast (the old 2-second "saved" span was easy to miss below the fold).
 */
export function WorldSettingsSection() {
  const { t } = useAppTranslator()
  const { toast } = useToast()
  const [viewMode, setViewMode] = useState<WorldViewMode>('hybrid')
  const [timerTheme, setTimerTheme] = useState<WorldTimerTheme>('tree')
  const [integrationMode, setIntegrationMode] = useState<WorldIntegrationMode>('dedicated')
  const [soundscape, setSoundscape] = useState<WorldSoundscape>('none')
  const [quality, setQuality] = useState<'high' | 'medium' | 'low'>('high')
  const [calmSky, setCalmSky] = useState(false)

  const settingsQuery = useQuery<{
    ok: boolean
    settings: {
      viewMode: WorldViewMode
      timerTheme: WorldTimerTheme
      integrationMode: WorldIntegrationMode
      soundscape: WorldSoundscape
      lowPolyQuality?: 'high' | 'medium' | 'low'
      calmSky?: boolean
    }
  }>({
    queryKey: ['world-settings'],
    queryFn: () => apiGet('/api/world/settings'),
  })

  useEffect(() => {
    if (settingsQuery.data?.settings) {
      const s = settingsQuery.data.settings
      setViewMode(s.viewMode)
      setTimerTheme(s.timerTheme)
      setIntegrationMode(s.integrationMode)
      setSoundscape(s.soundscape)
      if (s.lowPolyQuality) setQuality(s.lowPolyQuality)
      setCalmSky(Boolean(s.calmSky))
    }
  }, [settingsQuery.data])

  const saveSettings = async (patch: Record<string, string | boolean>) => {
    try {
      await apiSend('/api/world/settings', 'POST', patch)
      toast({ title: t('settings.world.toast.saved'), tone: 'success' })
    } catch {
      toast({
        title: t('settings.world.toast.failed.title'),
        description: t('settings.world.toast.failed.body'),
        tone: 'danger',
      })
    }
  }

  const trigger = (
    <AccordionTrigger>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <IconTile icon={TreePine} size="sm" tone="success" />
        <span className="min-w-0 grow break-words">{t('settings.world.heading')}</span>
        <Badge tone="success">{t('settings.world.badge')}</Badge>
      </span>
    </AccordionTrigger>
  )

  // The pickers below are seeded from this read, so without it they would paint the component's
  // own defaults as the stored state and take per-change writes against them. Say the read failed
  // and offer it again, with the section still openable.
  if (settingsQuery.isError) {
    return (
      <AccordionItem
        value="settings-world"
        id="settings-world"
        className="scroll-mt-32 md:scroll-mt-24"
      >
        {trigger}
        <AccordionContent>
          <div className="space-y-4 pt-3">
            <p className="text-xs text-faint">{t('settings.world.intro')}</p>
            <LocalizedLoadFailure
              error={settingsQuery.error}
              what={t('failure.what.settings')}
              onRetry={() => void settingsQuery.refetch()}
            />
          </div>
        </AccordionContent>
      </AccordionItem>
    )
  }

  return (
    <AccordionItem
      value="settings-world"
      id="settings-world"
      className="scroll-mt-32 md:scroll-mt-24"
    >
      {trigger}

      <AccordionContent>
        <div className="space-y-4 pt-3">
          <p className="text-xs text-faint">{t('settings.world.intro')}</p>

          <div className="space-y-4 pt-2">
            <div>
              <div className="label mb-1.5 block">{t('settings.world.camera')}</div>
              <ChipPicker<WorldViewMode>
                label={t('settings.world.camera')}
                value={viewMode}
                onChange={(next) => {
                  setViewMode(next)
                  void saveSettings({ viewMode: next })
                }}
                items={[
                  {
                    value: 'hybrid',
                    label: t('settings.world.camera.hybrid.label'),
                    hint: t('settings.world.camera.hybrid.hint'),
                  },
                  {
                    value: 'diorama',
                    label: t('settings.world.camera.diorama.label'),
                    hint: t('settings.world.camera.diorama.hint'),
                  },
                  {
                    value: 'third_person',
                    label: t('settings.world.camera.thirdPerson.label'),
                    hint: t('settings.world.camera.thirdPerson.hint'),
                  },
                ]}
              />
            </div>

            <div>
              <div className="label mb-1.5 block">{t('settings.world.timerTheme')}</div>
              <ChipPicker<WorldTimerTheme>
                label={t('settings.world.timerTheme')}
                value={timerTheme}
                onChange={(next) => {
                  setTimerTheme(next)
                  void saveSettings({ timerTheme: next })
                }}
                items={[
                  { value: 'tree', label: t('settings.world.theme.tree') },
                  { value: 'hourglass', label: t('settings.world.theme.hourglass') },
                  { value: 'campfire', label: t('settings.world.theme.campfire') },
                  { value: 'clockwork', label: t('settings.world.theme.clockwork') },
                  { value: 'crystal', label: t('settings.world.theme.crystal') },
                ]}
              />
            </div>

            <div>
              <div className="label mb-1.5 block">{t('settings.world.integration')}</div>
              <ChipPicker<WorldIntegrationMode>
                label={t('settings.world.integration')}
                value={effectiveIntegrationMode(integrationMode)}
                onChange={(next) => {
                  setIntegrationMode(next)
                  void saveSettings({ integrationMode: next })
                }}
                items={[
                  {
                    value: 'dedicated',
                    label: t('settings.world.integration.dedicated.label'),
                    hint: t('settings.world.integration.dedicated.hint'),
                  },
                  {
                    value: 'focus_embedded',
                    label: t('settings.world.integration.focusEmbedded.label'),
                    hint: t('settings.world.integration.focusEmbedded.hint'),
                    disabled: true,
                  },
                  {
                    value: 'hud_modal',
                    label: t('settings.world.integration.hudModal.label'),
                    hint: t('settings.world.integration.hudModal.hint'),
                    disabled: true,
                  },
                ]}
              />
            </div>

            <div>
              <div className="label mb-1.5 block">{t('settings.world.quality')}</div>
              <ChipPicker<'high' | 'medium' | 'low'>
                label={t('settings.world.quality')}
                value={quality}
                onChange={(next) => {
                  setQuality(next)
                  void saveSettings({ lowPolyQuality: next })
                }}
                items={[
                  {
                    value: 'high',
                    label: t('settings.world.quality.high'),
                    hint: t('settings.world.quality.high.hint'),
                  },
                  {
                    value: 'medium',
                    label: t('settings.world.quality.medium'),
                    hint: t('settings.world.quality.medium.hint'),
                  },
                  {
                    value: 'low',
                    label: t('settings.world.quality.low'),
                    hint: t('settings.world.quality.low.hint'),
                  },
                ]}
              />
            </div>

            <div>
              <div className="label mb-1.5 block">{t('settings.world.sky')}</div>
              <ChipPicker<'lively' | 'calm'>
                label={t('settings.world.sky')}
                value={calmSky ? 'calm' : 'lively'}
                onChange={(next) => {
                  setCalmSky(next === 'calm')
                  void saveSettings({ calmSky: next === 'calm' })
                }}
                items={[
                  {
                    value: 'lively',
                    label: t('settings.world.sky.lively'),
                    hint: t('settings.world.sky.lively.hint'),
                  },
                  {
                    value: 'calm',
                    label: t('settings.world.sky.calm'),
                    hint: t('settings.world.sky.calm.hint'),
                  },
                ]}
              />
            </div>

            <div>
              <div className="label mb-1.5 block">{t('settings.world.soundscape')}</div>
              <ChipPicker<WorldSoundscape>
                label={t('settings.world.soundscape')}
                value={soundscape}
                onChange={(next) => {
                  setSoundscape(next)
                  void saveSettings({ soundscape: next })
                }}
                items={[
                  { value: 'birds', label: t('settings.world.sound.birds') },
                  { value: 'rain', label: t('settings.world.sound.rain') },
                  { value: 'fire', label: t('settings.world.sound.fire') },
                  { value: 'none', label: t('settings.world.sound.none') },
                ]}
              />
            </div>
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

/**
 * Save-model table (audit L7) — where every setting persists:
 *
 * | Section            | Path                                                              |
 * | ------------------ | ----------------------------------------------------------------- |
 * | AI provider        | global `Save settings` → `PUT /api/settings` (schema-validated)   |
 * | Scheduler/FSRS     | global `Save settings`; FSRS actions via `/api/fsrs/optimize`     |
 * | Theme              | instant (selectTheme → applyThemePreference + PUT settings)       |
 * | Palette            | instant (ThemeSync `setPalette` store)                            |
 * | Haptics            | global `Save settings` (`hapticsEnabled`)                         |
 * | Reminders          | global `Save settings` (quiet hours, cap, kinds)                  |
 * | Learner profile    | instant preset apply → `PUT /api/settings` + undo banner          |
 * | Online identity    | section button → `POST /api/online/identity` + toast              |
 * | Quick-HUD style    | device-local: `localStorage['lh-quickhud-style']` (audit L7a)     |
 * | Anki sync mode     | device-local: `localStorage['lh-anki-mode']` (audit L7a)          |
 * | Updates (O1-14)    | device-local: `localStorage['lh-update-settings']` + core schema  |
 * | 3D world settings  | instant per-change `POST /api/world/settings` + toast (audit L7b) |
 */
