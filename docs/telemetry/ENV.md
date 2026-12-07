# Telemetry environment variables

Everything here is optional. An app with none of these set is a working app that sends nothing:
each half is inert on its own, and `TELEMETRY_OFF` turns both off at once. Nothing in this file
requires a deploy to change — every value is a Config Var.

The two services themselves are self-hosted (GlitchTip, Umami), so "where it runs" is a URL you
give the app, not a vendor it talks to. Section 11 of `PLAN.md` has the hosting options and what
each costs.

## Order to set them in

1. Deploy GlitchTip and Umami first. Until they exist there is nothing to point at.
2. In GlitchTip: create the org, two projects (`learning-hub-web`, `learning-hub-server`), copy
   each project's DSN.
3. In Umami: create the website, copy its website id (a UUID).
4. `heroku config:set` the variables below, in any order, then deploy the app.
5. Check: one error in each GlitchTip project, one pageview in Umami's realtime view, one custom
   event.

## Variables

### GlitchTip (errors)

| Variable | Used by | What it is for | If it is missing |
| --- | --- | --- | --- |
| `GLITCHTIP_DSN` | Next server, headless REST server, worker | the DSN of the **server** project: `https://<key>@<host>/<project id>` | server errors are a console line and nothing else |
| `NEXT_PUBLIC_GLITCHTIP_DSN` | browser bundle | the DSN of the **web** project. Public by design: a DSN is a write key, and it cannot read anything | the browser posts to the existing proxy endpoint instead, and the proxy forwards |
| `GLITCHTIP_ENVIRONMENT` | both | `production`, `staging`, or anything you want to filter by | `production` |
| `GLITCHTIP_RELEASE` | both | the version an issue is filed against. Set it to `$HEROKU_RELEASE_VERSION` so a release is a Heroku release | the app version from `package.json` |
| `GLITCHTIP_TRACES_SAMPLE_RATE` | Next server | fraction of API requests that become a transaction, `0`–`1`. Start at `0.01` | `0` (no transactions; errors still send) |

A DSN is not a secret in the way a token is: it can only write events to one project. Treat it as
public and never paste a GlitchTip **auth token** here — that one can read.

### Umami (analytics)

| Variable | Used by | What it is for | If it is missing |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_UMAMI_HOST` | browser | origin of the Umami instance, `https://stats.example.com` (no trailing slash needed) | no analytics at all |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | browser | the website's id, a UUID | no analytics at all |
| `UMAMI_HOST` | Next server | same origin, for events that only exist on the server | no server-side events; the browser half still works |
| `UMAMI_WEBSITE_ID` | Next server | same website id | same |

Both halves are needed for a half to work: a host without an id, or an id without a host, is one
problem line at boot and an inert service, not a request to nowhere.

### Both

| Variable | What it does | If it is missing |
| --- | --- | --- |
| `TELEMETRY_OFF` | `1` turns every telemetry request off, whatever else is set | unset; both halves follow their own variables |

`TELEMETRY_OFF=1` is the kill switch. It needs no redeploy of GlitchTip or Umami, and it is the
first thing to set if a collector misbehaves.

## What is never sent, whatever is configured

- no request or response bodies, no headers, no cookies, no authorization
- no email, name, handle or any other identifier beyond the public id or the per-device id
- no card, note, chat or message text
- no query strings (they are stripped from every path, in both tools)
- no user id at all unless the public id is already exposed to the client

## What the app logs at boot

One line, and it never contains a value:

```
telemetry: errors on (production), analytics on
telemetry: off (TELEMETRY_OFF)
telemetry: errors off, analytics off; ignored: UMAMI_HOST is not an http(s) URL
```

If that line says `ignored`, the variable was set but unusable, and the text says which one and
why — never what it was set to.
