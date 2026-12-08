# The step-up password

A money write asks for a fresh proof of identity before it writes: marking an invoice paid, reversing
a settlement, voiding or correcting a record, and cancelling, pausing, uncancelling or resuming a
subscription. This is the credential behind that proof, and how to set it, replace it and reset it.

## Before anything else: set it once

**Until a password is set, all five money writes refuse.** Marking an invoice paid, reversing a
settlement, voiding or correcting a record, and cancelling, pausing, uncancelling or resuming a
subscription each answer `stepup.password_not_set` and name the command below in the same reply. That
is not a fault and not a bug report: the gate cannot accept a proof nobody can give, so it says which
step is missing instead of trusting the session cookie the way it used to.

On an install that upgrades into this, run it once:

```
learning-hub auth password
```

Everything outside those five actions works without it. The refusal carries the command in its own
detail, so a person who meets it before reading this page can still act on it.

## Why the CLI sets it and the app only checks it

A step-up proof is a security fact a later gate reads, so it may only be written after something
checked a credential. Setting the password is itself the act that would need a proof, so it does not
happen in the web app: it happens in a terminal, in the same out-of-band way the pairing secret is
issued (`learning-hub auth init`). The app can then check it and nothing else.

## Setting it

```
learning-hub auth password
```

It asks twice and never echoes what you type, on a terminal or through a pipe. Twelve characters
minimum, no composition rules: length is the only thing that reliably buys strength. A password the
policy refuses changes nothing.

## Replacing it

```
learning-hub auth password --replace
```

Same prompt. The row is replaced rather than added, the salt is new, and the previous password stops
working immediately. Proofs already taken keep their five minutes: a proof is about a moment, not
about the password.

## Removing it

```
learning-hub auth password --clear
```

Every money action refuses again with `stepup.password_not_set` until a new one is set. This is the
honest state for an install that would rather have no gate than a shared password.

## Forgetting it

`learning-hub auth password --replace` is the whole reset path, and it needs no old password: whoever
can run the CLI on the machine can already read the database. There is no email, no recovery code and
no security question, because there is no account server to send any of them. **A forgotten password
never leaves a money screen unpayable**, which is the property that matters: the invoice waits, the
CLI is one command away, and the invoice does not expire while you find it.

## What is stored

One row per actor in `auth_passwords` (migration 818): a per-row 16-byte salt, the scrypt output at
N=32768, r=8, p=1, 64 bytes, and the cost string the hash was made with (`scrypt$N$r$p$keylen`).
Verification is `timingSafeEqual`. The cost string lives on the row so a future cost change can verify
old hashes and re-hash on the next success instead of refusing them. The table is device-local and
never syncs: a credential belongs to the device it was set on.

## What it protects, and what it does not

It proves a person who knows the password is at the keyboard. It does not protect against someone who
can already read the database file, and it does not stop a caller who holds a live session from doing
everything that does not need a proof. The five minute window, the per-action key and the three
failures that lock one action for thirty minutes live in `packages/core/src/auth/step-up.ts`.

A passkey and a second factor are the better long-run answers and neither is built: both need an
enrolment screen and a challenge store. The password is what makes the gate usable today, and the
route that verifies it (`POST /api/auth/step-up`) is the one place a second method would be added.
