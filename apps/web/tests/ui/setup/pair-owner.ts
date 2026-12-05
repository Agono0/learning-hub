/**
 * Gives the UI smoke browser a real owner session, through the same pairing code the CLI uses.
 * Runs against the throwaway clone only (LEARNING_HUB_DB), then writes a Playwright storageState
 * file holding the session cookie. There is no bypass: the app sees an ordinary paired browser.
 */
import { writeFileSync } from 'node:fs'
import {
  createVerifiedSession,
  getOwnerActorId,
  initDb,
  issuePairing,
  redeemPairing,
} from '@learning-hub/db'

const out = process.argv[2]
if (!out) throw new Error('usage: pair-owner.ts <storage-state-path>')

async function main() {
  const db = await initDb({ path: process.env.LEARNING_HUB_DB })
  let token: string
  let expiresAt: string
  let actorId: string
  const existing = getOwnerActorId({ db })
  if (existing) {
    actorId = existing
    const s = createVerifiedSession(
      { actorId: existing, kind: 'browser', deviceLabel: 'ui-smoke' },
      { db },
    )
    token = s.token
    expiresAt = s.expiresAt
    actorId = existing
  } else {
    const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
    const r = redeemPairing(
      { secret: issued.secret, kind: 'browser', deviceLabel: 'ui-smoke' },
      { db },
    )
    if (!r.ok) throw new Error(`ui-smoke pairing failed: ${r.refusal}`)
    token = r.token
    expiresAt = r.expiresAt
    actorId = r.actorId
  }
  const state = {
    cookies: [
      {
        name: 'lh_session',
        value: encodeURIComponent(token),
        domain: 'localhost',
        path: '/',
        expires: Math.floor(Date.parse(expiresAt) / 1000),
        httpOnly: true,
        secure: false,
        sameSite: 'Strict',
      },
    ],
    origins: [],
  }
  writeFileSync(out, JSON.stringify(state))
  // A spec that has to name the acting account in a body reads it from here.
  writeFileSync(`${out}.actor`, actorId)
}
void main()
