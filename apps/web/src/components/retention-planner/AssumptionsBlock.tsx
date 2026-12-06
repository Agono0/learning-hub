import { type PlannerResult } from '@learning-hub/core/retention-planner/model'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { pct } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './retention-planner-lane-catalogs'

/** The catalog strings mark emphasis with **double stars**; render it, never print the stars. */
function Emphasis({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\*\*(.+?)\*\*/g)
        .map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}
    </>
  )
}

export function AssumptionsBlock({ r, truncated }: { r: PlannerResult; truncated: boolean }) {
  const { t } = useAppTranslator()
  const c = r.coverage
  const timing = r.timing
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
          <Emphasis
            text={t('l6.retention.assume.cards', {
              simulated: c.simulated,
              eligible: c.eligible,
              selection:
                c.selection === 'all-eligible'
                  ? 'all of them'
                  : `one in every ${c.stride} by id, scaled up x${c.scaleUp.toFixed(2)}`,
              excludedNew: c.excludedNew,
              excludedLearning: c.excludedLearning,
              excludedRelearning: c.excludedRelearning,
              excludedSuspended: c.excludedSuspended,
              excludedOwnSettings: c.excludedOwnSettings,
            })}
          />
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
          <strong>Review time</strong> ({timing.source}): {timing.secondsOverall.toFixed(1)} s
          overall. {timing.note} Usable {timing.usable} of {timing.considered} (
          {Math.round(timing.coverage * 100)}%).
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
          <Emphasis
            text={t('l6.retention.assume.calls', {
              schedulerCalls: r.schedulerCalls,
              maxCalls: r.maxCalls,
            })}
          />
        </li>
      </ul>
    </section>
  )
}
