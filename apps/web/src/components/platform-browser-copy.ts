/**
 * The words the browser panel shows (spec 25, T4).
 *
 * The rules live in `platform-browser-facts.ts` and answer with values, flags and the core tokens
 * that name an outcome. This file is the only place those become sentences, and every one of them
 * is a literal `t()` call with the key written out in full, so `gen-surface-catalogs` can see the
 * keys: it cannot see a key held in a variable, and a key it cannot see is a key the surface paints
 * raw.
 *
 * The core tokens are mapped here rather than printed. `unreachableShellMode()` answers
 * `passive-no-new-blocks`, which is a rule's name and not a sentence; the panel used to interpolate
 * it straight into the line, so an Arabic reader was shown the token.
 */
import { browserFacts, type BrowserCase, type BrowserFact } from '@/lib/platform-browser-facts'
import { formatCount } from '@/lib/count-format'

/** The translator the sentence builder takes: a catalog key and its params, out come the words. */
export type BrowserTranslate = (key: string, params?: Record<string, string | number>) => string

/** A fact with its words: the rule key it came from, the label, the answer, and the rule behind it. */
export interface BrowserLine extends BrowserFact {
  label: string
  value: string
}

/** The label and the answer for one fact, in words. */
function factLines(fact: BrowserFact, t: BrowserTranslate): { label: string; value: string } {
  const d = fact.data
  switch (fact.key) {
    case 'install-prompt': {
      const reason =
        d.reason === 'allowed'
          ? t('platform.browser.reason.allowed')
          : d.reason === 'installed'
            ? t('platform.browser.reason.installed')
            : d.reason === 'dismissed'
              ? t('platform.browser.reason.dismissed', {
                  days: Number(d.days),
                  hold: Number(d.hold),
                })
              : t('platform.browser.reason.visits', { min: Number(d.min) })
      return {
        label: t('platform.browser.fact.install-prompt.label'),
        value: t('platform.browser.fact.install-prompt.value', {
          visits: Number(d.visits),
          verdict:
            d.reason === 'allowed'
              ? t('platform.browser.phrase.allowed')
              : t('platform.browser.phrase.refused'),
          reason,
          blocks: d.blocks
            ? t('platform.browser.phrase.blocks')
            : t('platform.browser.phrase.neverBlocks'),
          max: Number(d.max),
        }),
      }
    }
    case 'manifest': {
      // Each size goes through the app's count formatter, so it is written in the reader's numerals -
      // the chosen numbering system, not just the locale - the same way every other count is.
      const sizes = String(d.sizes)
        .split('|')
        .map((size) => formatCount(undefined, Number(size)))
        .join(t('platform.browser.phrase.and'))
      return {
        label: t('platform.browser.fact.manifest.label'),
        value: t('platform.browser.fact.manifest.value', {
          name: String(d.name),
          display: String(d.display),
          sizes,
        }),
      }
    }
    case 'worker':
      return {
        label: d.dev
          ? t('platform.browser.fact.worker.label.dev')
          : t('platform.browser.fact.worker.label.prod'),
        value: t('platform.browser.fact.worker.value', {
          registers: d.registers
            ? t('platform.browser.phrase.registers')
            : t('platform.browser.phrase.doesNotRegister'),
          surface: t('platform.browser.phrase.update.reload-toast'),
          caches: d.caches
            ? t('platform.browser.phrase.cachesAuthenticated')
            : t('platform.browser.phrase.neverCachesAuthenticated'),
        }),
      }
    case 'worker-activation':
      return {
        label: t('platform.browser.fact.worker-activation.label'),
        value: t('platform.browser.fact.worker-activation.value', {
          forced: d.forced
            ? t('platform.browser.phrase.forcesReload')
            : t('platform.browser.phrase.neverForcesReload'),
          surface: t('platform.browser.phrase.critical.update-now-prompt'),
        }),
      }
    case 'offline':
      return {
        label: t('platform.browser.fact.offline.label'),
        value: t('platform.browser.fact.offline.value', {
          outcome: t('platform.browser.phrase.offline.queue-or-clear-offline-state'),
          feature: t('platform.browser.phrase.offline.unavailable-state'),
          page: d.localized
            ? t('platform.browser.phrase.offline.localized')
            : t('platform.browser.phrase.offline.englishOnly'),
        }),
      }
    case 'background-sync':
      return {
        label: t('platform.browser.fact.background-sync.label'),
        value: t('platform.browser.fact.background-sync.value', {
          periodic: d.periodic
            ? t('platform.browser.phrase.periodic.assumed')
            : t('platform.browser.phrase.periodic.neverAssumed'),
          fallback: t('platform.browser.phrase.sync.sync-on-next-open'),
        }),
      }
    case 'push': {
      const removes = String(d.removes)
        .split('|')
        .map((token) =>
          token === 'server-record'
            ? t('platform.browser.phrase.remove.server-record')
            : t('platform.browser.phrase.remove.browser-subscription'),
        )
        .join(t('platform.browser.phrase.and'))
      return {
        label: t('platform.browser.fact.push.label'),
        value: t('platform.browser.fact.push.value', {
          syncs: d.syncs
            ? t('platform.browser.phrase.push.syncs')
            : t('platform.browser.phrase.push.neverSyncs'),
          removes,
        }),
      }
    }
    case 'session-only': {
      const recovery = String(d.recovery)
        .split('|')
        .map((token) =>
          token === 're-authenticate'
            ? t('platform.browser.phrase.recovery.re-authenticate')
            : t('platform.browser.phrase.recovery.re-sync'),
        )
        .join(t('platform.browser.phrase.and'))
      return {
        label: t('platform.browser.fact.session-only.label'),
        value: t('platform.browser.fact.session-only.value', {
          banner: t('platform.browser.phrase.banner.persistent-with-persistence-path'),
          recovery,
          pretends: d.pretends
            ? t('platform.browser.phrase.pretendsData')
            : t('platform.browser.phrase.neverPretendsData'),
        }),
      }
    }
    case 'focus':
      return {
        label: t('platform.browser.fact.focus.label'),
        value: t('platform.browser.fact.focus.value', {
          blocks: d.blocks
            ? t('platform.browser.phrase.focus.blocks')
            : t('platform.browser.phrase.focus.neverBlocks'),
          wakeLock: d.wakeLock
            ? t('platform.browser.phrase.wakeLock.taken')
            : t('platform.browser.phrase.wakeLock.neverTaken'),
        }),
      }
    case 'clipboard':
      return {
        label: t('platform.browser.fact.clipboard.label'),
        value: t('platform.browser.fact.clipboard.value', { seconds: Number(d.seconds) }),
      }
    case 'enhancement':
      return {
        label: t('platform.browser.fact.enhancement.label'),
        value: t('platform.browser.fact.enhancement.value', {
          fsa: d.fsa
            ? t('platform.browser.phrase.required')
            : t('platform.browser.phrase.optional'),
          overlay: d.overlay
            ? t('platform.browser.phrase.required')
            : t('platform.browser.phrase.optional'),
        }),
      }
    case 'scope':
      return {
        label: t('platform.browser.fact.scope.label'),
        value: t('platform.browser.fact.scope.value', {
          target: t('platform.browser.phrase.target.browser-tab'),
          uninstall: d.uninstallDeletes
            ? t('platform.browser.phrase.uninstall.deletes')
            : t('platform.browser.phrase.uninstall.keeps'),
        }),
      }
    case 'extension-blocking':
      return {
        label: d.unpaired
          ? t('platform.browser.fact.extension-blocking.label.unpaired')
          : t('platform.browser.fact.extension-blocking.label.paired'),
        value: d.unpaired
          ? t('platform.browser.fact.extension-blocking.value.unpaired', {
              state: t('platform.browser.phrase.unpaired.pairing-state'),
              mechanism: t('platform.browser.phrase.mechanism.declarative-net-request'),
              shames: d.shames
                ? t('platform.browser.phrase.shames')
                : t('platform.browser.phrase.neverShames'),
            })
          : t('platform.browser.fact.extension-blocking.value.paired', {
              mechanism: t('platform.browser.phrase.mechanism.declarative-net-request'),
              shames: d.shames
                ? t('platform.browser.phrase.shames')
                : t('platform.browser.phrase.neverShames'),
            }),
      }
    case 'extension-history':
      return {
        label: t('platform.browser.fact.extension-history.label'),
        value: t('platform.browser.fact.extension-history.value', {
          records: d.records
            ? t('platform.browser.phrase.records')
            : t('platform.browser.phrase.neverRecords'),
          stale: d.stale
            ? t('platform.browser.phrase.stale.survive')
            : t('platform.browser.phrase.stale.clear'),
        }),
      }
    case 'extension-unreachable':
      return {
        label: t('platform.browser.fact.extension-unreachable.label'),
        value: t('platform.browser.fact.extension-unreachable.value', {
          mode: t('platform.browser.phrase.mode.passive-no-new-blocks'),
          update: d.enforces
            ? t('platform.browser.phrase.update.enforcesBeforeSync')
            : t('platform.browser.phrase.update.resyncsBeforeEnforcing'),
        }),
      }
    case 'tooling':
      return {
        label: t('platform.browser.fact.tooling.label'),
        value: t('platform.browser.fact.tooling.value', {
          source: t('platform.browser.phrase.source.ci-artifacts'),
          cli: d.forks
            ? t('platform.browser.phrase.cli.forks')
            : t('platform.browser.phrase.cli.same'),
        }),
      }
  }
}

/** Every fact with its words, in the order the rules answer them. */
export function browserFactLines(input: BrowserCase, t: BrowserTranslate): BrowserLine[] {
  return browserFacts(input).map((fact) => ({ ...fact, ...factLines(fact, t) }))
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function browserSummary(input: BrowserCase, t: BrowserTranslate): string {
  return [
    t('platform.browser.summary.heading'),
    ...browserFactLines(input, t).map((line) =>
      t('platform.browser.summary.line', {
        label: line.label,
        value: line.value,
        rule: line.rule,
      }),
    ),
  ].join('\n')
}
