#!/usr/bin/env bash
# Writes the .env file that Babel reads when it builds the JavaScript bundle, and stops the
# build early if a key is missing. A release without a key still builds, but then purchases
# or analytics are silently dead in the shipped app.
#
# Usage: scripts/ci/write-release-env.sh android|ios
set -euo pipefail

platform="${1:?usage: write-release-env.sh android|ios}"
root="${CM_BUILD_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"

# Every variable that goes into the app. Add new ones here.
names=(
  UNTIL_GOOGLE_WEB_CLIENT_ID
  UNTIL_POSTHOG_API_KEY
  UNTIL_POSTHOG_HOST
  REVENUECAT_API_KEY_IOS
  REVENUECAT_API_KEY_ANDROID
)

fail() {
  echo "ERROR: $1" >&2
  exit 1
}

require() {
  [ -n "${!1:-}" ] || fail "$1 is empty. Add it on codemagic.io: UNTIL > Environment variables."
}

# RevenueCat store keys: Android starts with goog_, iOS with appl_. A test_ key crashes a release.
require_store_key() {
  require "$1"
  case "${!1}" in
    "$2"*) ;;
    *) fail "$1 must start with $2 (use the public app store key, never a test_ or secret key)." ;;
  esac
}

require UNTIL_GOOGLE_WEB_CLIENT_ID
require UNTIL_POSTHOG_API_KEY
case "$platform" in
  android) require_store_key REVENUECAT_API_KEY_ANDROID goog_ ;;
  ios) require_store_key REVENUECAT_API_KEY_IOS appl_ ;;
  *) fail "unknown platform '$platform'" ;;
esac

: "${UNTIL_POSTHOG_HOST:=https://us.i.posthog.com}"

for name in "${names[@]}"; do
  printf '%s=%s\n' "$name" "${!name:-}"
done >"$root/.env"

echo "Wrote .env for $platform (values are not printed)."
