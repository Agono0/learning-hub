/**
 * `auth` CLI commands (L5): the one place an owner is created on a headless install.
 *
 *   learning-hub auth init [--adopt-actor ID]   print a one-time pairing secret (10 minutes)
 *   learning-hub auth pair-device               one-time secret to sign in another device (owner exists)
 *   learning-hub auth status                    whether an owner is paired
 *   learning-hub auth adopt-legacy --from ID    move pre-auth rows ('local', 'default') to the owner
 *   learning-hub auth password [--clear]        set, replace or remove the password a money action asks for
 *
 * `auth password` is the out-of-band half of step-up (#8506). The web app can check a password but
 * cannot set one: setting it is the act that would need a proof, so it happens here, in the terminal
 * of the person who can already run this CLI - the same out-of-band route `auth init` uses for the
 * pairing secret. It is also the reset path: a forgotten password is one command away, and no money
 * screen is ever permanently unpayable.
 *
 * The secret is shown once here, in the terminal of the person who runs the command, and only its
 * hash is stored. They paste it into the pairing screen. Nothing adopts an existing actor unless
 * `--adopt-actor` / `adopt-legacy --from` names it.
 */
import { adoptLegacyActor } from '@learning-hub/db/legacy-actors'
import {
  clearPassword,
  hasPassword,
  setPassword,
} from '@learning-hub/db/repos/auth-password'
import {
  getOwnerActorId,
  issueDevicePairing,
  issuePairing,
} from '@learning-hub/db/repos/owner-auth'
import { readSync } from 'node:fs'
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

/**
 * Read one line with the echo off, for a password.
 *
 * On a terminal the input is put in raw mode so the characters are never printed and never reach the
 * scrollback, and Enter, Backspace and Ctrl-C are handled here because raw mode takes them away from
 * the shell. On a pipe (a script, a test) there is nothing to hide from, so the line is read as it
 * comes. Blocking on purpose: the command has nothing else to do, and an async readline would make
 * this file's command asynchronous for one prompt.
 */
function readHiddenLine(question: string): string {
  process.stdout.write(question)
  const isTTY = Boolean(process.stdin.isTTY)
  const bytes: number[] = []
  const one = Buffer.alloc(1)
  if (isTTY) process.stdin.setRawMode(true)
  try {
    for (;;) {
      let read = 0
      try {
        read = readSync(0, one, 0, 1, null)
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code
        // No data yet on a non-blocking stdin: wait a moment instead of spinning a core.
        if (code === 'EAGAIN') {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10)
          continue
        }
        if (code === 'EOF') break
        throw err
      }
      if (read === 0) break
      const byte = one[0] as number
      if (byte === 10 || byte === 13) break
      if (isTTY && byte === 3) {
        process.stdout.write('\n')
        exit(1)
      }
      if (isTTY && (byte === 127 || byte === 8)) {
        bytes.pop()
        continue
      }
      bytes.push(byte)
    }
  } finally {
    if (isTTY) process.stdin.setRawMode(false)
    process.stdout.write('\n')
  }
  return Buffer.from(bytes).toString('utf8')
}

/** The password subcommand: set, replace or clear. Never prints what was typed. */
function passwordCommand(rest: string[]) {
  const owner = getOwnerActorId()
  if (!owner) {
    console.error('No owner yet. Run: learning-hub auth init, then pair a browser.')
    exit(1)
  }
  if (rest.includes('--clear')) {
    const removed = clearPassword(owner)
    console.log(
      removed
        ? 'Password removed. Every money action refuses until you set one again.'
        : 'There was no password to remove.',
    )
    return
  }
  if (hasPassword(owner) && !rest.includes('--replace')) {
    console.error(
      'A password is already set. Run: learning-hub auth password --replace   (or --clear to remove it)',
    )
    exit(1)
  }
  const first = readHiddenLine('New password: ')
  const second = readHiddenLine('Again: ')
  if (first !== second) {
    console.error('The two entries do not match. Nothing changed.')
    exit(1)
  }
  try {
    const result = setPassword({ actorId: owner, password: first })
    console.log(result.replaced ? 'Password replaced.' : 'Password set.')
    console.log(
      'A money action asks for it once, and accepts that answer for five minutes on that one action.',
    )
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
    exit(1)
  }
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
  if (sub === 'password') {
    passwordCommand(rest)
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
    'Usage: learning-hub auth <init [--adopt-actor ID] | pair-device | status | password [--replace|--clear] | adopt-legacy --from ID>',
  )
  exit(1)
}

export const authCommands: RegisteredCommand[] = [
  {
    name: 'auth',
    description:
      'pair the owner or a device, and set the step-up password (init, pair-device, status, password, adopt-legacy)',
    usage: '<init|status|password|adopt-legacy>',
    run: (runArgs) => authCommand(runArgs),
  },
]
