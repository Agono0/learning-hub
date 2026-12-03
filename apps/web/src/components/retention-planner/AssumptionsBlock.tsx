import type { PlannerResult } from '@learning-hub/core'
import { formatAppNumber } from '@/lib/format'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { pct } from './types'
import { formatAppNumber } from '@/lib/format'

export function AssumptionsBlock({ r, truncated }: { r: PlannerResult; truncated: boolean }) {
  const c = r.coverage
  const t = r.timing
  const cal = r.calibration
  const when = formatMoment(new Date(r.asOf), currentAppLocale(), 'date-time') ?? ''
  return (
    <section
      aria-labelledby="rp-assumptions"
      className="space-y-3 text-sm"
      data-testid="rp-assumptions"
    >
      <h2 id="rp-assumptions" className="text-base font-semibold">
        Assumptions
      </h2>
      <ul className="list-disc space-y-1.5 ps-5">
        <li>
          <strong>Baseline</strong> as of {when}: retention in force is {pct(r.currentRetention)} (
          {r.currentSource} setting), weights are{' '}
          {r.weights === 'custom' ? 'your stored custom weights' : 'FSRS-6 defaults'}. Nothing about
          past settings is assumed.
        </li>
        <li>
          <strong>Hypothetical</strong>: the same cards at each tested retention over{' '}
          {r.horizonDays} days, seed {r.seed}. Passes and fails are drawn from the model&apos;s
          recall probability, not from your past grades. One scenario, no confidence interval.
        </li>
        <li>
          <strong>Cards</strong>: simulated {formatAppNumber(c.simulated)} of{' '}
          {formatAppNumber(c.eligible)} eligible Review-state cards (
          {c.selection === 'all-eligible'
            ? 'all of them'
            : `one in every ${c.stride} by id, scaled up x${c.scaleUp.toFixed(2)}`}
          ). Not included: {formatAppNumber(c.excludedNew)} new,{' '}
          {formatAppNumber(c.excludedLearning)} learning, {formatAppNumber(c.excludedRelearning)}{' '}
          relearning, {formatAppNumber(c.excludedSuspended)} suspended, and{' '}
          {formatAppNumber(c.excludedOwnSettings)} in decks with their own retention or weights (the
          global setting does not govern them).
          {truncated
            ? ' The collection is larger than the read limit: only the first 50,000 cards by id were read.'
            : ''}
        </li>
        <li>
          <strong>Pass grades</strong>: Hard {pct(r.passMix.hard)}, Good {pct(r.passMix.good)}, Easy{' '}
          {pct(r.passMix.easy)} of passes (
          {r.passMix.source === 'history'
            ? `from ${r.passMix.n} of your passing reviews`
            : 'default, too little history'}
          ). This is an assumption.
        </li>
        <li>
          <strong>Review time</strong> ({t.source}): {t.secondsOverall.toFixed(1)} s overall.{' '}
          {t.note} Usable {t.usable} of {t.considered} ({Math.round(t.coverage * 100)}%).
        </li>
        <li>
          <strong>Window</strong>: this is the next {r.horizonDays} days from each card&apos;s
          current due date, not steady state. Cards due after that do no work here. Overdue cards
          all land on day 1, which lifts the average. Sampling by id is not proven unbiased, and the
          daily peaks are scaled-up approximations. No accuracy is promised for the whole
          collection. After a lapse, the scheduler&apos;s same-day relearning steps are counted as
          extra reviews at the time for the grade given.
        </li>
        <li>
          <strong>Left out</strong>: cards that start in learning or relearning, new-card
          introduction and its learning steps, easy days, fuzz, future new cards. This is different
          from the same-day relearning steps after a simulated lapse in a Review card, which are
          included (see Window).
        </li>
        <li>
          <strong>Calibration</strong> (measured, not a gate): {cal.note}
          {cal.scored > 0 ? (
            <>
              {' '}
              {cal.scored} scored. Active weights log-loss {cal.activeLogLoss?.toFixed(3)}, RMSE{' '}
              {cal.activeRmse?.toFixed(3)}; default weights log-loss{' '}
              {cal.defaultLogLoss?.toFixed(3)}, RMSE {cal.defaultRmse?.toFixed(3)}.
            </>
          ) : null}
        </li>
        <li>
          <strong>Scheduler calls</strong>: {formatAppNumber(r.schedulerCalls)} made, limit{' '}
          {formatAppNumber(r.maxCalls)}.
        </li>
      </ul>
    </section>
  )
}
