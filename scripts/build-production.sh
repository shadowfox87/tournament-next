#!/bin/sh
# Build a fresh standalone release. All application code must come from this checkout.
set -eu
cd "$(dirname "$0")/.."
export NEXT_TELEMETRY_DISABLED=1
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-https://omega.duelistsunite.org/hub-api}"
pnpm install --frozen-lockfile
pnpm build
cp -R public .next/standalone/
mkdir -p .next/standalone/.next/cache
cp -R .next/static .next/standalone/.next/
echo "Release ready in .next/standalone"
