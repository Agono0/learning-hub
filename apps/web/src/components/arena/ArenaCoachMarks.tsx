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
import { useEffect, useState } from 'react'
import { Heart, Shield, Swords, Trophy, Zap } from 'lucide-react'
import { Badge, Button, Panel } from '@/ui'
import { writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'

const DISMISSED_KEY = 'lh-arena-coach-dismissed'

interface CoachStep {
  /** Message key of the step title, and of its body: the copy lives in the arena lane. */
  titleKey: string
  bodyKey: string
  icon: 'duel' | 'guardian' | 'crit' | 'shield' | 'boss'
}

/** The five steps, as keys: `{min}` in the boss step is the run length that meets a boss. */
const STEPS: CoachStep[] = [
  { titleKey: 'arena.coach.duel.title', bodyKey: 'arena.coach.duel.body', icon: 'duel' },
  {
    titleKey: 'arena.coach.guardian.title',
    bodyKey: 'arena.coach.guardian.body',
    icon: 'guardian',
  },
  { titleKey: 'arena.coach.crit.title', bodyKey: 'arena.coach.crit.body', icon: 'crit' },
  { titleKey: 'arena.coach.shield.title', bodyKey: 'arena.coach.shield.body', icon: 'shield' },
  { titleKey: 'arena.coach.boss.title', bodyKey: 'arena.coach.boss.body', icon: 'boss' },
]

/** A run of this many challenges, or more, faces a boss. */
const BOSS_RUN_MIN = 15

function StepIcon({ icon }: { icon: CoachStep['icon'] }) {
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

/** Read the dismissal flag once on mount (SSR-safe: effect only). */
function useCoachDismissed(): [boolean | null, () => void] {
  const [dismissed, setDismissed] = useState<boolean | null>(null)
  useEffect(() => {
    setDismissed(window.localStorage.getItem(DISMISSED_KEY) === '1')
  }, [])
  const dismiss = () => {
    writeDeviceStorage(DISMISSED_KEY, '1')
    setDismissed(true)
  }
  return [dismissed, dismiss]
}

/** Reopenable trigger for the setup gate. */
export function ArenaCoachReopenButton({ onOpen }: { onOpen: () => void }) {
  const t = useAppTranslator()
  return (
    <Button variant="ghost" onClick={onOpen} data-testid="arena-coach-reopen">
      {t.t('arena.coach.reopen')}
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
  const t = useAppTranslator()
  const [dismissed, dismiss] = useCoachDismissed()
  const [step, setStep] = useState(0)

  // null = not yet read (SSR/first paint): render nothing rather than flash.
  if (dismissed === null) return null
  if (dismissed && !forceOpen) return null

  const current = STEPS[step]!
  const last = step === STEPS.length - 1

  const close = () => {
    dismiss()
    setStep(0)
    onClose?.()
  }

  return (
    <Panel className="p-4" data-testid="arena-coach">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <StepIcon icon={current.icon} />
          <p className="text-sm font-semibold" data-testid="arena-coach-step-title">
            {t.t(current.titleKey)}
          </p>
        </div>
        <Badge tone="neutral" data-testid="arena-coach-progress">
          {t.t('arena.coach.progress', { step: step + 1, total: STEPS.length })}
        </Badge>
      </div>
      <p className="mt-2 text-sm text-secondary" data-testid="arena-coach-step-body">
        {t.t(current.bodyKey, { min: BOSS_RUN_MIN })}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex gap-1" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s.titleKey}
              className={`h-1.5 w-4 rounded-full ${
                i === step ? 'bg-indigo-500' : 'bg-neutral-200 dark:bg-(--hub-border)'
              }`}
            />
          ))}
        </div>
        <div className="ms-auto flex gap-2">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              {t.t('arena.coach.back')}
            </Button>
          ) : null}
          {last ? (
            <Button onClick={close} data-testid="arena-coach-finish">
              {t.t('arena.setup.enter')}
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={close} data-testid="arena-coach-skip">
                {t.t('arena.coach.skip')}
              </Button>
              <Button onClick={() => setStep(step + 1)} data-testid="arena-coach-next">
                {t.t('arena.coach.next')}
              </Button>
            </>
          )}
        </div>
      </div>
    </Panel>
  )
}
