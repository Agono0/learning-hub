/**
 * `auth` CLI commands (L5): the one place an owner is created on a headless install.
 *
 *   learning-hub auth init [--adopt-actor ID]   print a one-time pairing secret (10 minutes)
 *   learning-hub auth pair-device               one-time secret to sign in another device (owner exists)
 *   learning-hub auth status                    whether an owner is paired
 *   learning-hub auth adopt-legacy --from ID    move pre-auth rows ('local', 'default') to the owner
 *
 * The secret is shown once here, in the terminal of the person who runs the command, and only its
 * hash is stored. They paste it into the pairing screen. Nothing adopts an existing actor unless
 * `--adopt-actor` / `adopt-legacy --from` names it.
 */
import { adoptLegacyActor } from '@learning-hub/db/legacy-actors'
import {
  getOwnerActorId,
  issueDevicePairing,
  issuePairing,
} from '@learning-hub/db/repos/owner-auth'
import { exit } from 'node:process'
import type { RegisteredCommand } from './registry'

function flagValue(args: string[], name: string): string | undefined {
  const i = args.indexOf(name)
  if (i === -1) return undefined
  const v = args[i + 1]
  if (!v || v.startsWith('--')) {
    console.error(`${name} needs a value`)
    exit(1)
  }
  return v
}

function authCommand(args: string[]) {
  const [sub, ...rest] = args
  if (sub === 'status') {
    const owner = getOwnerActorId()
    console.log(owner ? `Owner paired (${owner}).` : 'No owner yet. Run: learning-hub auth init')
    return
  }
  if (sub === 'init') {
    const adopt = flagValue(rest, '--adopt-actor')
    try {
      const p = issuePairing({
        owner: adopt ? { mode: 'adopt', actorId: adopt } : { mode: 'fresh' },
        issuedVia: 'cli',
      })
      console.log(`Pairing secret (shown once, valid until ${p.expiresAt}):\n\n  ${p.secret}\n`)
      console.log('Paste it on the pairing screen. It works once.')
      if (adopt) console.log(`The owner will be the existing actor "${adopt}".`)
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err))
      exit(1)
    }
    return
  }
  if (sub === 'pair-device') {
    try {
      const p = issueDevicePairing({ issuedVia: 'cli' })
      console.log(
        `Device pairing secret (shown once, valid until ${p.expiresAt}):\n\n  ${p.secret}\n`,
      )
      console.log('Paste it on the pairing screen of the other device. It works once.')
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err))
      exit(1)
    }
    return
  }
  if (sub === 'adopt-legacy') {
    const from = flagValue(rest, '--from')
    if (!from) {
      console.error(
        'Usage: learning-hub auth adopt-legacy --from <id>   (for example local or default)',
      )
      exit(1)
    }
    try {
      const r = adoptLegacyActor({ from })
      for (const c of r.changed) console.log(`${c.table}.${c.column}: ${c.rows} row(s) moved`)
      for (const s of r.skipped) console.log(`${s.table}.${s.column}: skipped (${s.reason})`)
      console.log(`Done: "${r.from}" is now the owner.`)
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err))
      exit(1)
    }
    return
  }
  console.error(
    'Usage: learning-hub auth <init [--adopt-actor ID] | pair-device | status | adopt-legacy --from ID>',
  )
  exit(1)
}

export const authCommands: RegisteredCommand[] = [
  {
    name: 'auth',
    description: 'pair the owner or a device (init, pair-device, status, adopt-legacy)',
    usage: '<init|status|adopt-legacy>',
    run: (runArgs) => authCommand(runArgs),
  },
]
