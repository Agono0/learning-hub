'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import dynamic from 'next/dynamic'
import {
  Coins,
  Compass,
  Flame,
  Hourglass,
  Landmark,
  Maximize2,
  Minimize2,
  PawPrint,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  TreePine,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { sessionOutcome } from '@/lib/world-session'
import { formatAppNumber } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { usePalette } from '@/components/ThemeSync'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  IconButton,
  PageHeader,
  Panel,
  Skeleton,
  Tabs,
  useToast,
} from '@/ui'
import { plainFailureReason } from '@/lib/plain-error'
import { isEquippableCategory, ownedItemNote, slotOf } from '@learning-hub/core/world'
import { ChipPicker } from '@/components/ui/chip-picker'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import type { WorldCanvasHandle } from '@/ui/WorldCanvas'
import { WorldExplorerPanel } from '@/components/world/WorldExplorerPanel'
import { WorldLedgerExport } from '@/components/world/WorldLedgerExport'
import type { LandmarkId } from '@/lib/three/WorldLandmarkModel'
import { showStillWorld, useEInk } from '@/lib/use-e-ink'
import { writeFailureText } from '@/lib/write-failure'

// three.js is heavy — load the canvas chunk after first paint (same pattern as
// the knowledge graph's react-force-graph-2d, per ENGINE-REFERENCE).
const WorldCanvas = dynamic(() => import('@/ui/WorldCanvas').then((m) => m.WorldCanvas), {
  ssr: false,
  loading: () => <WorldLoading />,
})

/** The canvas chunk's own loading state: a component, so the line resolves through the catalog. */
function WorldLoading() {
  const { t } = useAppTranslator()
  return (
    <div className="grid h-full w-full place-items-center text-sm text-faint">
      {t('s4.el.world.loading')}
    </div>
  )
}

// The preview modal brings the three.js item stage with it. It opens on a click, so the
// route should not pay for the library on load: same pattern as the canvas above.
const ItemPreviewModal = dynamic(
  () => import('@/ui/ItemPreviewModal').then((m) => m.ItemPreviewModal),
  {
    ssr: false,
    loading: () => null,
  },
)

interface WorldState {
  avatar: {
    characterId: string
    equippedHead: string | null
    equippedHand: string | null
    equippedCompanion: string | null
    equippedSkin: string
    unlockedCharacters: string[]
    unlockedItems: string[]
    unlockedTrees: string[]
  }
  balance: number
  plots: Array<{
    id: number
    treeType: string
    growthStage: string
    posX: number
    posY: number
    posZ: number
    durationMinutes: number
    createdAt: string
  }>
  settings: {
    viewMode: 'diorama' | 'third_person' | 'hybrid'
    timerTheme: 'tree' | 'hourglass' | 'campfire' | 'clockwork' | 'crystal'
    integrationMode: 'dedicated' | 'focus_embedded' | 'hud_modal'
    soundscape: 'none' | 'birds' | 'rain' | 'fire' | 'wind'
    lowPolyQuality: 'high' | 'medium' | 'low'
    calmSky?: boolean
    treeTint?: string
  }
}

interface MarketItem {
  id: string
  category: 'character' | 'accessory' | 'tree' | 'timer_theme' | 'companion' | 'decor'
  name: string
  description: string
  priceCoins: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  isDefault: boolean
  previewProps?: Record<string, unknown> | null
}

/**
 * The shop category's word, for the filter chips and the card's category badge.
 *
 * A literal call per category rather than a map of key strings: a key read out of a map is
 * invisible to the subset generator, which then drops it and paints `s4.el.world.category.tree`
 * on the badge in both locales.
 */
function categoryLabel(
  t: (key: string, params?: Record<string, string | number>) => string,
  category: MarketItem['category'] | 'all',
): string {
  switch (category) {
    case 'all':
      return t('s4.el.world.category.all')
    case 'character':
      return t('s4.el.world.category.character')
    case 'companion':
      return t('s4.el.world.category.companion')
    case 'accessory':
      return t('s4.el.world.category.accessory')
    case 'tree':
      return t('s4.el.world.category.tree')
    case 'decor':
      return t('s4.el.world.category.decor')
    case 'timer_theme':
      return t('s4.el.world.category.timerTheme')
  }
}

/**
 * The category's word from the catalog, one literal call per category.
 *
 * The subset generator only sees a literal, so `t(CATEGORY_LABEL_KEY[category])` left every one of
 * these keys out of the surface it builds, and the badge painted a raw dotted key.
 */
function categoryLabel(t: (key: string) => string, category: string): string {
  switch (category) {
    case 'all':
      return t('s4.el.world.category.all')
    case 'character':
      return t('s4.el.world.category.character')
    case 'companion':
      return t('s4.el.world.category.companion')
    case 'accessory':
      return t('s4.el.world.category.accessory')
    case 'tree':
      return t('s4.el.world.category.tree')
    case 'decor':
      return t('s4.el.world.category.decor')
    case 'timer_theme':
      return t('s4.el.world.category.timerTheme')
    default:
      return category
  }
}

const CATEGORY_FILTERS = [
  { key: 'all' },
  { key: 'character' },
  { key: 'companion' },
  { key: 'accessory' },
  { key: 'tree' },
  { key: 'decor' },
  { key: 'timer_theme' },
] as const

/** The view mode's own name, for the canvas overlay. */
const VIEW_MODE_LABEL_KEY: Record<'diorama' | 'third_person' | 'hybrid', string> = {
  diorama: 's4.el.world.viewMode.diorama',
  third_person: 's4.el.world.viewMode.third_person',
  hybrid: 's4.el.world.viewMode.hybrid',
}

const CATEGORY_ICON: Record<MarketItem['category'], typeof User> = {
  character: User,
  companion: PawPrint,
  accessory: ShoppingBag,
  tree: TreePine,
  decor: Landmark,
  timer_theme: Hourglass,
}

/** Rarity-tinted card glow — echoes the 3D preview pedestal ring. */
const RARITY_CARD: Record<MarketItem['rarity'], string> = {
  common: 'border-(--glass-border) hover:border-indigo-400/60',
  rare: 'border-sky-500/30 hover:border-sky-400/60',
  epic: 'border-indigo-500/30 hover:border-indigo-400/60',
  legendary: 'border-amber-500/30 hover:border-amber-400/60',
}

const RARITY_THUMB: Record<MarketItem['rarity'], string> = {
  common: 'from-slate-700/40 to-slate-900 text-secondary',
  rare: 'from-sky-600/25 to-slate-900 text-status-info-text',
  epic: 'from-indigo-600/25 to-slate-900 text-indigo-300',
  legendary: 'from-amber-500/25 to-slate-900 text-status-warning-text',
}

export default function WorldPage() {
  const { t } = useAppTranslator()
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkId | null>(null)
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const [activeTab, setActiveTab] = useState<'world' | 'market' | 'plots'>('world')
  const [worldState, setWorldState] = useState<WorldState | null>(null)
  const [catalog, setCatalog] = useState<MarketItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [marketError, setMarketError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [categoryFilter, setCategoryFilter] =
    useState<(typeof CATEGORY_FILTERS)[number]['key']>('all')
  const [previewItem, setPreviewItem] = useState<MarketItem | null>(null)

  // Timer state
  const [plannedMinutes, setPlannedMinutes] = useState(25)
  // The species for the next block (spec 07/MKT-39402 rule 3); empty means the first unlocked.
  const [treeChoice, setTreeChoice] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [timerRunning, setTimerRunning] = useState(false)
  const [selectedTheme, setSelectedTheme] = useState<
    'tree' | 'hourglass' | 'campfire' | 'clockwork' | 'crystal'
  >('tree')
  const [viewMode, setViewMode] = useState<'diorama' | 'third_person' | 'hybrid'>('hybrid')
  const [soundscape, setSoundscape] = useState<'none' | 'birds' | 'rain' | 'fire' | 'wind'>('none')
  // The ticker callback outlives the render that created it, so the claim reads
  // the count from a ref (spec 07/MKT-39800): a state read there was frozen at 0.
  const heartbeatsRef = useRef(0)

  const canvasRef = useRef<WorldCanvasHandle | null>(null)
  // The app palette drives the world's sky/light mood (calm → morning, midnight → night…).
  const palette = usePalette()
  const isEInk = useEInk()
  const [sceneOnEInk, setSceneOnEInk] = useState(false)
  const [buying, setBuying] = useState<string | null>(null)

  useEffect(() => {
    if (activeTab === 'world') {
      setSelectedLandmark(null)
      setSceneStatus('loading')
    }
  }, [activeTab])

  // Fetch world state & catalog
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reloadKey
    let mounted = true
    async function loadData() {
      setLoadError(false)
      setMarketError(false)
      // Two independent reads (spec 07/MKT-39802): a shop failure no longer
      // drops a good forest state, and each failure is named on its own.
      const [stateOutcome, marketOutcome] = await Promise.allSettled([
        apiGet<WorldState & { ok: boolean }>('/api/world/state'),
        apiGet<{ catalog: MarketItem[]; ok: boolean }>('/api/world/market'),
      ])
      if (!mounted) return
      if (stateOutcome.status === 'fulfilled' && stateOutcome.value?.ok) {
        const stateRes = stateOutcome.value
        setWorldState(stateRes)
        setSelectedTheme(stateRes.settings.timerTheme)
        setViewMode(stateRes.settings.viewMode)
        setSoundscape(stateRes.settings.soundscape)
      } else {
        console.error('Failed to load world state:', stateOutcome)
        setLoadError(true)
      }
      if (marketOutcome.status === 'fulfilled' && marketOutcome.value?.ok) {
        setCatalog(marketOutcome.value.catalog)
      } else {
        console.error('Failed to load marketplace:', marketOutcome)
        setMarketError(true)
      }
      if (mounted) setLoading(false)
    }
    loadData()
    return () => {
      mounted = false
    }
  }, [reloadKey])

  // Timer ticker
  useEffect(() => {
    if (!timerRunning) return

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        // Pure updater: completion runs from the effect below, never in here
        // (spec 07/MKT-39801), so a double-invoked updater cannot claim twice.
        return prev <= 1 ? 0 : prev - 1
      })
    }, 1000)

    // Heartbeat ticker for anti-cheat verification
    const hb = setInterval(() => {
      heartbeatsRef.current += 1
    }, 60000)

    return () => {
      clearInterval(timer)
      clearInterval(hb)
    }
  }, [timerRunning])

  // Finish the block once the clock reaches zero while it is running.
  useEffect(() => {
    if (!timerRunning || secondsLeft > 0) return
    setTimerRunning(false)
    void handleSessionComplete()
  }, [timerRunning, secondsLeft])

  // Update canvas progress
  const totalSeconds = plannedMinutes * 60
  const progress = Math.max(0, Math.min(1, (totalSeconds - secondsLeft) / totalSeconds))

  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.setProgress(progress)
    }
  }, [progress])

  const { toast } = useToast()

  const unlockedDecor = useMemo(
    () => worldState?.avatar.unlockedItems.filter((id) => id.startsWith('decor_')) ?? [],
    [worldState?.avatar.unlockedItems],
  )

  async function handleSessionComplete() {
    try {
      // 1. Submit verified focus session for study coins
      const res = await apiSend<{
        valid: boolean
        coinsAwarded: number
        balance: number
        reason: string
      }>('/api/world/verify/focus', 'POST', {
        plannedMinutes,
        actualSeconds: plannedMinutes * 60,
        heartbeatsCount: Math.max(1, heartbeatsRef.current),
        completedWithoutExit: true,
      })

      const outcome = sessionOutcome(res)

      // 2. Plant a tree in the 3D forest, only for a verified block
      if (outcome.plantTree) {
        const owned = worldState?.avatar.unlockedTrees ?? []
        const treeSpecies = owned.includes(treeChoice) ? treeChoice : owned[0] || 'tree_oak'
        await apiSend('/api/world/plots', 'POST', {
          treeType: treeSpecies,
          durationMinutes: plannedMinutes,
        })
      }

      // 3. Refresh world state
      const stateRes = await apiGet<WorldState & { ok: boolean }>('/api/world/state')
      if (stateRes && stateRes.ok) {
        setWorldState(stateRes)
      }

      toast({
        title: outcome.title,
        description: outcome.description,
        tone: outcome.tone,
      })
    } catch (err) {
      console.error('Session complete error:', err)
      toast({
        title: t('s4.el.world.toast.saveBlockFailed'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    }
  }

  function handleStartTimer() {
    // A finished block starts a fresh one instead of completing again at once.
    if (secondsLeft <= 0) {
      setSecondsLeft(plannedMinutes * 60)
      heartbeatsRef.current = 0
    }
    setTimerRunning(true)
  }

  function handlePauseTimer() {
    setTimerRunning(false)
  }

  function handleResetTimer() {
    setTimerRunning(false)
    setSecondsLeft(plannedMinutes * 60)
    heartbeatsRef.current = 0
  }

  function handleSelectDuration(mins: number) {
    setPlannedMinutes(mins)
    setSecondsLeft(mins * 60)
    setTimerRunning(false)
    heartbeatsRef.current = 0
  }

  async function handlePurchase(itemId: string) {
    // One press at a time per item: the button is off while a purchase is in flight (MKT-38701).
    if (buying === itemId) return
    setBuying(itemId)
    try {
      const res = await apiSend<{
        ok: boolean
        balance: number
        avatar: WorldState['avatar']
        error?: string
      }>('/api/world/market', 'POST', { itemId })

      if (res && res.ok && worldState) {
        setWorldState({
          ...worldState,
          avatar: res.avatar,
          balance: res.balance,
        })
      }
    } catch (err) {
      toast({
        title: t('s4.el.world.toast.purchaseFailed'),
        description: plainFailureReason(err),
        tone: 'danger',
      })
    } finally {
      setBuying(null)
    }
  }

  /** A failed equip is told to the learner, same tone as Purchase failed (spec 07/MKT-38901). */
  function equipFailed(err: unknown) {
    toast({ title: t('s4.el.world.toast.equipFailed'), description: plainFailureReason(err), tone: 'danger' })
  }

  async function handleEquipCharacter(charId: string) {
    try {
      const res = await apiSend<{ ok: boolean; avatar: WorldState['avatar'] }>(
        '/api/world/avatar',
        'POST',
        { characterId: charId },
      )
      if (res && res.ok && worldState) {
        setWorldState({ ...worldState, avatar: res.avatar })
      }
    } catch (err) {
      console.error('Failed to equip character:', err)
      equipFailed(err)
    }
  }

  async function handleEquipCompanion(companionId: string | null) {
    try {
      const res = await apiSend<{ ok: boolean; avatar: WorldState['avatar'] }>(
        '/api/world/avatar',
        'POST',
        { equippedCompanion: companionId },
      )
      if (res && res.ok && worldState) {
        setWorldState({ ...worldState, avatar: res.avatar })
      }
    } catch (err) {
      console.error('Failed to equip companion:', err)
      equipFailed(err)
    }
  }

  async function handleEquipAccessory(slot: 'head' | 'hand', accessoryId: string | null) {
    try {
      const res = await apiSend<{ ok: boolean; avatar: WorldState['avatar'] }>(
        '/api/world/avatar',
        'POST',
        {
          ...(slot === 'head' ? { equippedHead: accessoryId } : { equippedHand: accessoryId }),
        },
      )
      if (res && res.ok && worldState) {
        setWorldState({ ...worldState, avatar: res.avatar })
      }
    } catch (err) {
      console.error('Failed to equip accessory:', err)
      equipFailed(err)
    }
  }

  /** Dispatch an equip action based on the item's category. */
  async function handleEquipItem(item: MarketItem) {
    if (item.category === 'character') return handleEquipCharacter(item.id)
    if (item.category === 'companion') return handleEquipCompanion(item.id)
    if (item.category === 'accessory') {
      // The catalog slot decides, not the id text (spec 07/MKT-38903).
      const slot = slotOf(item)
      if (slot === 'head' || slot === 'hand') return handleEquipAccessory(slot, item.id)
      return equipFailed(new Error(t('s4.el.world.equipNoSlot', { name: item.name })))
    }
  }

  /** Saves a world setting; a failed save is told to the learner (spec 07/MKT-40000). */
  function saveWorldSetting(patch: Record<string, string>, label: string, rollback?: () => void) {
    apiSend('/api/world/settings', 'POST', patch).catch((err: unknown) => {
      rollback?.()
      toast({
        title: t('s4.el.world.toast.saveSettingFailed', { setting: label }),
        description: `${rollback ? t('s4.el.world.toast.saveSettingRollback') : t('s4.el.world.toast.saveSettingSession')} ${writeFailureText(
          err,
          'failure.what.change',
        )}`,
        tone: 'danger',
      })
    })
  }

  function handleTreeTint(hex: string) {
    const previous = worldState?.settings.treeTint ?? ''
    const set = (value: string) =>
      setWorldState((w) => (w ? { ...w, settings: { ...w.settings, treeTint: value } } : w))
    set(hex)
    saveWorldSetting({ treeTint: hex }, t('s4.el.world.setting.leafColor'), () => set(previous))
  }

  async function handleChangeTheme(theme: typeof selectedTheme) {
    setSelectedTheme(theme)
    if (canvasRef.current) {
      canvasRef.current.setTimerTheme(theme)
    }
    saveWorldSetting({ timerTheme: theme }, t('s4.el.world.setting.timerTheme'))
  }

  async function handleChangeViewMode(mode: typeof viewMode) {
    setViewMode(mode)
    if (canvasRef.current) {
      canvasRef.current.setViewMode(mode)
    }
    saveWorldSetting({ viewMode: mode }, t('s4.el.world.setting.viewMode'))
  }

  const isItemUnlocked = (item: MarketItem): boolean =>
    Boolean(
      item.isDefault ||
      (item.category === 'character' && worldState?.avatar.unlockedCharacters.includes(item.id)) ||
      ((item.category === 'accessory' ||
        item.category === 'companion' ||
        item.category === 'decor') &&
        worldState?.avatar.unlockedItems.includes(item.id)) ||
      (item.category === 'tree' && worldState?.avatar.unlockedTrees.includes(item.id)),
    )

  const isItemEquipped = (item: MarketItem): boolean =>
    Boolean(
      (item.category === 'character' && worldState?.avatar.characterId === item.id) ||
      (item.category === 'companion' && worldState?.avatar.equippedCompanion === item.id) ||
      (item.category === 'accessory' &&
        (worldState?.avatar.equippedHead === item.id ||
          worldState?.avatar.equippedHand === item.id)),
    )

  const filteredCatalog =
    categoryFilter === 'all' ? catalog : catalog.filter((i) => i.category === categoryFilter)

  // The countdown reads in the stored numerals: two digits each, no grouping.
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    const pad = (n: number) =>
      formatAppNumber(n, { minimumIntegerDigits: 2, useGrouping: false })
    return `${pad(m)}:${pad(s)}`
  }

  // GSAP moment: the Study Coins balance counts up when the world loads
  // (SSR-safe — the final number renders normally; reduced-motion keeps it).
  const balance = worldState?.balance ?? 0
  const balanceRef = useGsapCountUp(balance)

  if (loading) {
    return (
      <div className="space-y-6" aria-hidden="true">
        <Skeleton className="h-16 w-full max-w-xl" />
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 w-full md:col-span-2" />
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title={t('s4.page.world.title')}
          subtitle={t('s4.page.world.subtitle')}
        />
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-status-warning-text font-medium">
            <Coins className="w-5 h-5 text-status-warning-text" />
            <span ref={balanceRef} className="tabular-nums">
              {formatAppNumber(balance)}
            </span>
            <span className="text-xs text-status-warning-text/80 uppercase tracking-wider font-semibold">
              {t('s4.el.world.coins')}
            </span>
          </div>
        </div>
      </div>

      {(loadError || marketError) && (
        <Callout tone="danger" title={t('s4.el.world.unavailable')}>
          <div className="space-y-2">
            <p>
              {loadError && marketError
                ? t('s4.el.world.unavailableBoth')
                : loadError
                  ? t('s4.el.world.unavailableState')
                  : t('s4.el.world.unavailableMarket')}
            </p>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              {t('s4.el.world.tryAgain')}
            </Button>
          </div>
        </Callout>
      )}

      <Tabs
        label={t('s4.el.world.tabs.label')}
        value={activeTab}
        onChange={(next) => setActiveTab(next)}
        items={[
          { key: 'world', label: t('s4.el.world.tabs.world') },
          { key: 'market', label: t('s4.el.world.tabs.market') },
          {
            key: 'plots',
            label: t('s4.el.world.tabs.plots', { count: worldState?.plots.length ?? 0 }),
          },
        ]}
      />

      {activeTab === 'world' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main 3D Canvas Viewport */}
          <div className="dark lg:col-span-2 relative h-[480px] lg:h-[640px] self-start bg-slate-900 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
            {showStillWorld(isEInk, sceneOnEInk) ? (
              <div className="grid h-full w-full place-items-center p-6 text-center">
                <div className="max-w-sm space-y-3">
                  <p className="text-sm text-secondary">
                    {t('s4.el.world.stillWorld', {
                      trees: worldState?.plots.length ?? 0,
                      coins: worldState?.balance ?? 0,
                    })}
                  </p>
                  <button
                    type="button"
                    className="btn-ghost rounded-lg border border-(--glass-border) px-3 py-1.5 text-xs"
                    onClick={() => setSceneOnEInk(true)}
                  >
                    {t('s4.el.world.show3d')}
                  </button>
                </div>
              </div>
            ) : (
              <WorldCanvas
                ref={canvasRef}
                enableLandmarks
                onLandmarkSelect={setSelectedLandmark}
                onSceneStatus={setSceneStatus}
                viewMode={viewMode}
                timerTheme={selectedTheme}
                characterId={worldState?.avatar.characterId}
                equippedHead={worldState?.avatar.equippedHead}
                equippedHand={worldState?.avatar.equippedHand}
                equippedCompanion={worldState?.avatar.equippedCompanion}
                equippedSkin={worldState?.avatar.equippedSkin}
                soundscape={soundscape}
                lowPolyQuality={worldState?.settings.lowPolyQuality ?? 'high'}
                calmSky={worldState?.settings.calmSky ?? false}
                treeTint={worldState?.settings.treeTint ?? ''}
                mood={palette}
                plantedPlots={worldState?.plots}
                unlockedDecor={unlockedDecor}
                progress={progress}
              />
            )}

            {/* In-Canvas Top Overlay Controls */}
            <div className="absolute top-4 start-4 end-4 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/50 text-xs text-slate-300">
                <Compass className="w-4 h-4 text-status-success-text" />
                <span className="capitalize">
                  {t('s4.el.world.viewModeLabel', { mode: t(VIEW_MODE_LABEL_KEY[viewMode]) })}
                </span>
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                <button
                  onClick={() =>
                    handleChangeViewMode(viewMode === 'diorama' ? 'third_person' : 'diorama')
                  }
                  className="btn-ghost !text-slate-100 bg-slate-900/80 backdrop-blur-md border border-slate-700/50 text-xs px-2.5 py-1.5 flex items-center rounded-lg"
                >
                  {viewMode === 'diorama' ? (
                    <Maximize2 className="w-3.5 h-3.5 me-1" />
                  ) : (
                    <Minimize2 className="w-3.5 h-3.5 me-1" />
                  )}
                  {viewMode === 'diorama'
                    ? t('s4.el.world.thirdPerson')
                    : t('s4.el.world.orbit')}
                </button>
                <IconButton
                  label={
                    soundscape === 'none'
                      ? t('s4.el.world.enableSound')
                      : t('s4.el.world.muteSound')
                  }
                  onClick={() => {
                    // Saved like the theme and view mode; a failed save puts the old value back (spec 07/MKT-39302).
                    const previous = soundscape
                    const next = previous === 'none' ? 'birds' : 'none'
                    setSoundscape(next)
                    saveWorldSetting({ soundscape: next }, t('s4.el.world.setting.soundscape'), () =>
                      setSoundscape(previous),
                    )
                  }}
                  className="border border-slate-700/50 bg-slate-900/80 backdrop-blur-md"
                >
                  {soundscape === 'none' ? (
                    <VolumeX className="w-3.5 h-3.5 text-faint" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-status-success-text" />
                  )}
                </IconButton>
              </div>
            </div>

            {/* In-Canvas Bottom Floating HUD */}
            <div className="absolute bottom-4 start-4 end-4 pointer-events-none flex justify-center">
              <div className="pointer-events-auto flex items-center gap-4 bg-slate-900/90 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-700/60 shadow-xl">
                <div className="text-3xl font-mono font-bold tracking-wider text-status-success-text">
                  {formatTime(secondsLeft)}
                </div>

                <div className="flex items-center gap-2">
                  {!timerRunning ? (
                    <button
                      onClick={handleStartTimer}
                      className="btn bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs px-3 py-2 flex items-center gap-1 rounded-lg [@media(pointer:coarse)]:min-h-11"
                    >
                      <Play className="w-4 h-4 me-1.5" /> {t('s4.el.world.start')}
                    </button>
                  ) : (
                    <button
                      onClick={handlePauseTimer}
                      className="btn-ghost border border-amber-500/50 text-status-warning-text text-xs px-3 py-2 flex items-center gap-1 rounded-lg [@media(pointer:coarse)]:min-h-11"
                    >
                      <Pause className="w-4 h-4 me-1.5" /> {t('s4.el.world.pause')}
                    </button>
                  )}
                  <IconButton
                    label={t('s4.el.world.resetTimer')}
                    onClick={handleResetTimer}
                    className="border border-slate-700 text-faint"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </IconButton>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Controls & Settings */}
          <div className="space-y-6">
            <WorldExplorerPanel
              selected={selectedLandmark}
              status={sceneStatus}
              onSelect={setSelectedLandmark}
              onFocus={(id) => {
                if (!canvasRef.current?.focusLandmark(id)) setSceneStatus('unavailable')
              }}
              onReset={() => {
                canvasRef.current?.clearLandmarkFocus()
                setSelectedLandmark(null)
              }}
            />
            <Panel
              title={
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-status-warning-text" />{' '}
                  {t('s4.el.world.panel.timerTheme')}
                </div>
              }
            >
              <ChipPicker<string>
                className="mt-3"
                label={t('s4.el.world.chip.timerThemeLabel')}
                items={[
                  { id: 'tree', label: t('s4.el.world.theme.tree'), icon: <TreePine /> },
                  { id: 'hourglass', label: t('s4.el.world.theme.hourglass'), icon: <Hourglass /> },
                  { id: 'campfire', label: t('s4.el.world.theme.campfire'), icon: <Flame /> },
                  { id: 'clockwork', label: t('s4.el.world.theme.clockwork'), icon: <Compass /> },
                  { id: 'crystal', label: t('s4.el.world.theme.crystal'), icon: <Sparkles /> },
                ].map(({ id, label, icon }) => ({ value: id, label, icon }))}
                value={selectedTheme}
                onChange={(theme) => handleChangeTheme(theme as typeof selectedTheme)}
              />
            </Panel>

            <Panel
              title={
                <div className="flex items-center gap-2">
                  <TreePine className="w-5 h-5 text-status-success-text" />{' '}
                  {t('s4.el.world.panel.sprints')}
                </div>
              }
            >
              <ChipPicker<string>
                className="mt-3"
                label={t('s4.el.world.chip.sprintLabel')}
                items={[
                  { label: t('s4.el.world.sprint.pomodoro'), mins: 25 },
                  { label: t('s4.el.world.sprint.deep'), mins: 50 },
                  { label: t('s4.el.world.sprint.sprint'), mins: 15 },
                  { label: t('s4.el.world.sprint.power'), mins: 60 },
                ].map((dur) => ({ value: String(dur.mins), label: dur.label }))}
                value={String(plannedMinutes)}
                onChange={(v) => handleSelectDuration(Number(v))}
              />
              {(worldState?.avatar.unlockedTrees.length ?? 0) > 1 && (
                <ChipPicker<string>
                  className="mt-3"
                  label={t('s4.el.world.chip.treeForBlock')}
                  items={(worldState?.avatar.unlockedTrees ?? []).map((id) => ({
                    value: id,
                    label: catalog.find((c) => c.id === id)?.name ?? id,
                  }))}
                  value={
                    worldState?.avatar.unlockedTrees.includes(treeChoice)
                      ? treeChoice
                      : (worldState?.avatar.unlockedTrees[0] ?? '')
                  }
                  onChange={setTreeChoice}
                />
              )}
              <p className="text-xs text-faint mt-3 leading-relaxed">
                {t('s4.el.world.sprints.note', { coins: 30 })}
              </p>
            </Panel>

            <Panel
              title={
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-400" /> {t('s4.el.world.panel.scholar')}
                </div>
              }
            >
              <div className="space-y-3 mt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-faint">{t('s4.el.world.field.character')}</span>
                  <span className="font-semibold text-strong capitalize">
                    {worldState?.avatar.characterId.replace('char_', '')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-faint">{t('s4.el.world.field.headwear')}</span>
                  <span className="font-semibold text-strong capitalize">
                    {worldState?.avatar.equippedHead
                      ? worldState.avatar.equippedHead.replace('head_', '').replace('_', ' ')
                      : t('s4.el.world.none')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-faint">{t('s4.el.world.field.handheld')}</span>
                  <span className="font-semibold text-strong capitalize">
                    {worldState?.avatar.equippedHand
                      ? worldState.avatar.equippedHand.replace('hand_', '')
                      : t('s4.el.world.none')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-faint">{t('s4.el.world.field.companion')}</span>
                  {worldState?.avatar.equippedCompanion ? (
                    <button
                      className="font-semibold text-status-success-text capitalize"
                      onClick={() => handleEquipCompanion(null)}
                      title={t('s4.el.world.dismissCompanion')}
                    >
                      {worldState.avatar.equippedCompanion.replace('comp_', '')} ×
                    </button>
                  ) : (
                    <span className="font-semibold text-strong capitalize">
                      {t('s4.el.world.none')}
                    </span>
                  )}
                </div>
                <button
                  className="btn-ghost w-full rounded-lg border border-(--glass-border) py-2 mt-2 text-xs h-6 [@media(pointer:coarse)]:min-h-11"
                  onClick={() => setActiveTab('market')}
                >
                  <ShoppingBag className="w-3.5 h-3.5 me-1.5" /> {t('s4.el.world.openMarket')}
                </button>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {activeTab === 'market' && (
        <div className="space-y-5">
          {/* Category filters — kit ChipPicker (choose-one) */}
          <ChipPicker<(typeof CATEGORY_FILTERS)[number]['key']>
            label={t('s4.el.world.chip.marketCategory')}
            items={CATEGORY_FILTERS.map((f) => {
              const count =
                f.key === 'all'
                  ? catalog.length
                  : catalog.filter((i) => i.category === f.key).length
              return { value: f.key, label: `${categoryLabel(t, f.key)} (${formatAppNumber(count)})` }
            })}
            value={categoryFilter}
            onChange={setCategoryFilter}
          />

          {filteredCatalog.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="h-8 w-8" />}
              title={t('s4.el.world.marketEmptyTitle')}
            >
              {t('s4.el.world.marketEmptyBody')}
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((item) => {
                const Icon = CATEGORY_ICON[item.category] ?? Sparkles
                const isUnlocked = isItemUnlocked(item)
                const isEquipped = isItemEquipped(item)
                const canAfford = (worldState?.balance ?? 0) >= item.priceCoins

                return (
                  <div
                    key={item.id}
                    className={`border ${RARITY_CARD[item.rarity]} rounded-2xl overflow-hidden flex flex-col bg-white dark:bg-(--hub-panel) shadow-sm transition-colors`}
                  >
                    {/* Thumbnail — tap to open the 3D preview portal */}
                    <button
                      onClick={() => setPreviewItem(item)}
                      className={`relative h-28 w-full bg-gradient-to-br ${RARITY_THUMB[item.rarity]} flex items-center justify-center group cursor-pointer`}
                      aria-label={t('s4.el.world.previewAria', { name: item.name })}
                    >
                      <Icon className="w-10 h-10 opacity-70 group-hover:scale-110 transition-transform" />
                      <span className="absolute bottom-2 end-2 rounded bg-slate-950/60 px-1.5 py-0.5 text-xs uppercase tracking-wider font-bold opacity-80">
                        {item.rarity}
                      </span>
                      <span className="absolute bottom-2 start-2 rounded bg-slate-950/60 px-1.5 py-0.5 text-xs uppercase tracking-wider font-bold opacity-80">
                        {categoryLabel(t, item.category)}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-semibold text-strong">{item.name}</h3>
                        <p className="text-xs leading-relaxed text-faint">{item.description}</p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-(--glass-border) pt-2">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-status-warning-text">
                          <Coins className="w-4 h-4" />
                          {item.priceCoins === 0 ? t('s4.el.world.free') : formatAppNumber(item.priceCoins)}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setPreviewItem(item)}
                            className="btn-ghost rounded-lg border border-(--glass-border) px-2.5 py-1.5 text-xs"
                          >
                            {t('s4.el.world.preview')}
                          </button>
                          {isEquipped ? (
                            <Badge tone="success">{t('s4.el.world.equipped')}</Badge>
                          ) : isUnlocked ? (
                            item.category !== 'tree' &&
                            item.category !== 'decor' &&
                            item.category !== 'timer_theme' ? (
                              <button
                                className="btn-ghost rounded-lg border border-(--glass-border) px-3 py-1.5 text-xs"
                                onClick={() => handleEquipItem(item)}
                              >
                                {t('s4.el.world.equip')}
                              </button>
                            ) : (
                              <Badge tone="neutral">{t('s4.el.world.owned')}</Badge>
                            )
                          ) : (
                            <button
                              disabled={!canAfford || buying === item.id}
                              onClick={() => handlePurchase(item.id)}
                              className="btn rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-500 disabled:opacity-50"
                            >
                              {canAfford
                                ? t('s4.el.world.buy')
                                : t('s4.el.world.needMore', {
                                    count: item.priceCoins - (worldState?.balance ?? 0),
                                  })}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'plots' && (
        <div className="space-y-4">
          {worldState?.plots.length === 0 ? (
            <EmptyState
              title={t('s4.el.world.plotsEmptyTitle')}
              icon={<TreePine className="w-12 h-12 text-tertiary" />}
            >
              <p>{t('s4.el.world.plotsEmptyBody')}</p>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {worldState?.plots.map((plot) => (
                <div key={plot.id} className="panel space-y-2 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-status-success-text font-medium text-sm capitalize">
                      {plot.treeType.replace('tree_', '').replace('_', ' ')}
                    </span>
                    <Badge tone="success">{plot.growthStage}</Badge>
                  </div>
                  <div className="text-xs text-faint">
                    {t('s4.el.world.plot.duration', { count: plot.durationMinutes })}
                  </div>
                  <div className="text-xs text-tertiary">
                    {t('s4.el.world.plot.planted', {
                      date: formatMoment(new Date(plot.createdAt), currentAppLocale(), 'date') ?? '',
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <WorldLedgerExport />

      <ItemPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        isUnlocked={previewItem ? isItemUnlocked(previewItem) : false}
        isEquipped={previewItem ? isItemEquipped(previewItem) : false}
        treeTint={worldState?.settings.treeTint ?? ''}
        onTreeTintChange={handleTreeTint}
        equippable={previewItem ? isEquippableCategory(previewItem.category) : true}
        ownedNote={previewItem ? ownedItemNote(previewItem.category) : null}
        canAfford={
          previewItem
            ? (worldState?.balance ?? 0) >= previewItem.priceCoins && buying === null
            : false
        }
        shortfall={
          previewItem ? Math.max(0, previewItem.priceCoins - (worldState?.balance ?? 0)) : 0
        }
        onBuy={(itemId) => handlePurchase(itemId)}
        onEquip={(itemId) => {
          const item = catalog.find((c) => c.id === itemId)
          if (item) void handleEquipItem(item)
        }}
      />
    </div>
  )
}
