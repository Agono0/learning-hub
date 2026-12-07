'use client'

/**
 * The weakness radar panel on /curriculum: the ranked weak skills, the leeches, and one calm
 * sentence naming what to practise next.
 *
 * The sentence comes from `weaknessRadar()` in core, which cannot know the reader's language: it
 * arrives as a catalog message (a key and its values), and this panel writes it through the page's
 * translator. The percentage and the lapse count travel as numbers, so the digits follow the
 * stored numerals preference and the count picks its own plural category (Arabic has six).
 *
 * The panel is the page's to show or hide: /curriculum renders it only when the radar found a weak
 * skill or a leech, which is why the "nothing yet" sentence never reaches a reader on this surface.
 */
import type { Translator } from '@learning-hub/core/i18n'
import { renderMessage } from '@learning-hub/core/i18n/message'
// Type only: the route sends what `weaknessRadar()` returns, so the panel reads that shape rather
// than a second copy of it that could drift.
import type { WeaknessRadar } from '@learning-hub/core/weakness'

export interface WeaknessRadarPanelProps {
  radar: WeaknessRadar
  t: Translator
  formatPercent: (fraction: number) => string
}

export function WeaknessRadarPanel({ radar, t, formatPercent }: WeaknessRadarPanelProps) {
  return (
    <div id="weakness-radar" className="panel space-y-2">
      <h2 className="text-sm font-semibold">{t.t('cls.mock.weakness')}</h2>
      <p className="text-xs text-tertiary">{renderMessage(radar.summary, t.t)}</p>
      {radar.skills.length > 0 && (
        <div className="space-y-1.5">
          {radar.skills.map((s) => (
            // A grid, not a row of fixed widths: three fixed boxes (160 + 96 + 40 plus gaps) made
            // the panel's min-content 346 inside a 328 column at 360, which moved the whole document
            // 2px sideways. `minmax(0,1fr)` on the name and `minmax(2rem,min(6rem,24%))` on the bar
            // keep the bar at 96px where there is room and let it give way where there is not.
            <div
              key={s.skillId}
              className="grid grid-cols-[minmax(0,1fr)_minmax(2rem,min(6rem,24%))_2.5rem] items-center gap-2 text-xs"
            >
              <span dir="auto" className="truncate">
                {s.name}
              </span>
              <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                <div
                  className="h-full rounded-full bg-status-success-strong"
                  style={{ width: `${Math.round(s.pKnown * 100)}%` }}
                />
              </div>
              <span className="text-end tabular-nums text-tertiary">
                {formatPercent(s.pKnown)}
              </span>
            </div>
          ))}
        </div>
      )}
      {radar.leeches.length > 0 && (
        <div>
          <p className="label mt-2">{t.t('cls.mock.leeches')}</p>
          <ul className="space-y-1 text-xs">
            {radar.leeches.map((l) => (
              <li key={l.cardId} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">
                  {l.preview ?? t.t('cls.mock.cardRef', { id: l.cardId })}
                </span>
                <span className="shrink-0 text-status-warning-text">
                  {t.t('cls.mock.lapses', { count: l.lapses })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {radar.overconfidentCards > 0 && (
        <p className="text-xs text-status-warning-text">
          {t.t('cls.mock.overconf', { count: radar.overconfidentCards })}{' '}
          <a href="/analytics" className="underline underline-offset-2">
            {t.t('cls.mock.drill')}
          </a>
          .
        </p>
      )}
    </div>
  )
}
