'use client'

/**
 * ArenaCoachMarks — first-visit orientation for the 3D Review Arena.
 *
 * Five short steps explain what the arena is (the real review queue dressed
 * as a duel) and how its combat feedback reads (strikes, crits, shields,
 * bosses, the daily modifier). Dismissal persists in localStorage; a
 * "How the arena works" button on the setup gate reopens the card anytime.
 *
 * Honesty rule: every step describes the arena as a presentation layer over
 * real reviews — never as a separate game with its own economy.
 */
import { useEffect, useRef, useState } from 'react'
import { Heart, Shield, Swords, Trophy, Zap } from 'lucide-react'
import { Panel, Button } from '@/ui'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { ARENA_TIP_DISMISSED_KEY, useTipPrefs } from '@/lib/tip-prefs'
import { StepGroup, useStepFlow } from '@/components/cognitive/FlowFrame'
import {
  effectiveTipMotion,
  shouldSpeakTip,
  showReplayControl,
  skipLabelKey,
  spokenTip,
  tipBodyKey,
  tipTitleKey,
} from '@learning-hub/core/tips/prefs'

/**
 * The tip card's wording is catalog text in two styles (short and detailed, from the onboarding tip
 * settings), so the steps carry an id and an icon; the words come from the catalog.
 */
const STEPS = [
  { id: 'duel', icon: 'duel' },
  { id: 'guardian', icon: 'guardian' },
  { id: 'crit', icon: 'crit' },
  { id: 'shield', icon: 'shield' },
  { id: 'boss', icon: 'boss' },
] as const

type StepIconId = (typeof STEPS)[number]['icon']

function StepIcon({ icon }: { icon: StepIconId }) {
  const cls = 'h-5 w-5'
  switch (icon) {
    case 'duel':
      return <Swords className={cls} aria-hidden="true" />
    case 'guardian':
      return <Heart className={cls} aria-hidden="true" />
    case 'crit':
      return <Zap className={cls} aria-hidden="true" />
    case 'shield':
      return <Shield className={cls} aria-hidden="true" />
    case 'boss':
      return <Trophy className={cls} aria-hidden="true" />
  }
}

/** Read the dismissal flag once on mount (SSR-safe: effect only); a tip reset clears it live. */
function useCoachDismissed(): [boolean | null, () => void] {
  const [dismissed, setDismissed] = useState<boolean | null>(null)
  useEffect(() => {
    const read = () => setDismissed(readDeviceStorage(ARENA_TIP_DISMISSED_KEY) === '1')
    read()
    window.addEventListener('lh-tips-reset', read)
    return () => window.removeEventListener('lh-tips-reset', read)
  }, [])
  const dismiss = () => {
    writeDeviceStorage(ARENA_TIP_DISMISSED_KEY, '1')
    setDismissed(true)
  }
  return [dismissed, dismiss]
}

/** Reopenable trigger for the setup gate. Not offered when the replay option is off. */
export function ArenaCoachReopenButton({ onOpen }: { onOpen: () => void }) {
  const prefs = useTipPrefs()
  const { t } = useAppTranslator()
  if (!showReplayControl(prefs)) return null
  return (
    <Button variant="ghost" onClick={onOpen} data-testid="arena-coach-reopen">
      {t('tips.replayButton')}
    </Button>
  )
}

export function ArenaCoachMarks({
  forceOpen = false,
  onClose,
}: {
  /** Reopened from the gate button: show even after dismissal. */
  forceOpen?: boolean
  onClose?: () => void
}) {
  const [dismissed, dismiss] = useCoachDismissed()
  const { flow, back, forward, reset } = useStepFlow(STEPS.length)
  const prefs = useTipPrefs()
  const reducedMotion = useReducedMotion()
  const { t } = useAppTranslator()
  const spoken = useRef<string | null>(null)

  const current = STEPS[flow.step - 1]!
  const visible = dismissed !== null && (!dismissed || forceOpen)
  const title = t(tipTitleKey(current.id))
  const body = t(tipBodyKey(current.id, prefs.wording))

  // Audio is opt in and uses the device voice; one utterance per step shown, never repeated on re-render.
  useEffect(() => {
    if (!visible) {
      spoken.current = null
      return
    }
    const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
    if (!shouldSpeakTip(prefs.audio, canSpeak)) return
    const marker = `${current.id}:${prefs.wording}`
    if (spoken.current === marker) return
    spoken.current = marker
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(spokenTip(title, body)))
    return () => window.speechSynthesis.cancel()
  }, [visible, prefs.audio, prefs.wording, current.id, title, body])

  // null = not yet read (SSR/first paint): render nothing rather than flash.
  if (!visible) return null

  const close = () => {
    dismiss()
    reset()
    onClose?.()
  }
  const motion = effectiveTipMotion(prefs.motion, reducedMotion)

  return (
    <Panel
      className={`p-4${motion === 'fade' ? ' animate-fade-in' : ''}`}
      data-testid="arena-coach"
      data-motion={motion}
      role="region"
      aria-label={t('tips.arena.region')}
    >
      <StepGroup
        flow={flow}
        onBack={back}
        onNext={forward}
        onFinish={close}
        finishLabel={t('tips.arena.finish')}
        extra={{
          id: 'cancel',
          label: t(skipLabelKey(prefs.skipWording)),
          onClick: close,
          testId: 'arena-coach-skip',
        }}
      >
        <div className="flex items-center gap-2">
          <StepIcon icon={current.icon} />
          <p className="text-sm font-semibold" data-testid="arena-coach-step-title">
            {title}
          </p>
        </div>
        <p
          className="text-sm text-secondary"
          data-testid="arena-coach-step-body"
          aria-live="polite"
        >
          {body}
        </p>
      </StepGroup>
    </Panel>
  )
}
