#!/usr/bin/env bash
# Run a command up to 3 times with a short backoff. Used for the Playwright browser and apt
# installs: the runner mirrors throttle now and then ("Unable to fetch some archives", exit 100)
# and a second try a few seconds later almost always works.
# Usage: scripts/ci-retry.sh <command> [args...]
set -u
attempts=3
delay=${CI_RETRY_DELAY:-10}
for i in $(seq 1 "$attempts"); do
  if "$@"; then exit 0; fi
  status=$?
  if [ "$i" -eq "$attempts" ]; then
    echo "ci-retry: '$*' failed after $attempts attempts (exit $status)" >&2
    exit "$status"
  fi
  echo "ci-retry: attempt $i failed (exit $status), retrying in ${delay}s" >&2
  sudo apt-get update -o Acquire::Retries=3 >/dev/null 2>&1 || true
  sleep "$delay"
  delay=$((delay * 3))
done
