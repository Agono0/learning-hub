/**
 * A load failure names itself in the reader's language when the caller has a
 * translator (#3548).
 *
 * `LoadFailure` mounts 25 times and called `loadFailureNotice` with no translator,
 * so the title and the recovery sentence were English on every one of them while
 * the retry button beside them was not. The factory now takes the translator and
 * builds both sentences from the catalog the retry label already came from.
 */
import { describe, expect, it } from 'vitest'
import { loadFailureNotice } from '@/lib/load-failure'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'

/** The ar catalog through a `t` with the same interpolation the app's translator does. */
const t = ((key: string, vars?: Record<string, unknown>) => {
  const raw = (ar as Record<string, string>)[key] ?? key
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : raw
}) as never

const offline = Object.assign(new Error('nope'), { code: 'offline' })

describe('loadFailureNotice', () => {
  it('says the title and the recovery in the reader language when given a translator', () => {
    const notice = loadFailureNotice(offline, { what: 'your focus time', online: false, t })
    expect(notice.title).toBe(
      String((ar as Record<string, string>)['s4.el.failure.loadTitle']).replace(
        '{what}',
        'your focus time',
      ),
    )
    expect(notice.title).not.toContain("Couldn't load")
    expect(notice.description).not.toBe('')
    expect(notice.description).not.toBe(notice.title)
  })

  it('keeps the English sentence when there is no translator', () => {
    const notice = loadFailureNotice(offline, { what: 'your focus time', online: false })
    expect(notice.title).toBe("Couldn't load your focus time.")
  })
})
