# Omega Hub production

Use the **production** branch for the public Hub. It includes the tournament and wiki designs from 646f0a3 with the Hub wordmark, partner footer, profile links and production API settings. Keep player names linked to profiles and deck selection on a separate control. The main image workflow is independent. A push to this branch does not switch live traffic.

## Rebuild

Use a fresh Linux checkout with Node 24 and pnpm 11.1.2. Build on a worker with disk-backed scratch space. The build needs network access for dependencies and Google fonts.

```sh
sh scripts/build-production.sh
```

The script builds with Webpack, checks TypeScript and assembles `.next/standalone` with public and static assets. The default public API base is `https://omega.duelistsunite.org/hub-api`. Override NEXT_PUBLIC_API_URL before building for staging. Set NEXT_PUBLIC_SITE_URL to the public site origin if it differs from https://omega.duelistsunite.org. The server uses it to identify the Hub to the card API. Leave NEXT_PUBLIC_UPLOADS_URL unset to reproduce the current image host list. Keep credentials out of the checkout and build arguments.

The pinned pnpm dependency patch extends the upstream image fetch timeout. It is applied automatically during installation. Tournament profile links, translations, home branding, icons, sharing image and partner footer all come from this tree. Never edit compiled server chunks.

## Verify and release

1. Stage the standalone directory under a fresh release name. Keep the previous release and its immutable static assets available while open tabs drain.
2. Launch `node server.js` from that directory on the private application network. Use Node 24, PORT=5173, HOSTNAME=0.0.0.0, NODE_ENV=production, NODE_OPTIONS=--max-old-space-size=340 and API_INTERNAL_URL=http://du-hub-api:3000. Set NEXT_PUBLIC_API_URL to the same value as at build time. The runtime uses 0.5 CPU, 510 MiB memory, a non-root user, a read-only root and writable .next/server/app, .next/cache and /tmp.
   Mount `.next/cache` on writable disk owned by the runtime user. The old 65 MiB tmpfs filled up with card lookups and image variants. The app caps optimized images at 256 MiB and the memory cache at 16 MiB. Expire old fetch entries on the host. Keep the previous release's static assets available to open tabs.
3. Run `node scripts/check-production.mjs http://candidate:5173` from that network. The checks need the real public tournament history for events 1449 and 1444. Check the home, calendar and profile pages before changing the upstream.
4. Back up the ingress configuration, update only the Omega frontend upstream, validate nginx and reload. Run `node scripts/check-production.mjs https://omega.duelistsunite.org` and the mobile and desktop checks in du-shared/tests/tournament-profiles.cjs. If a check fails, restore the old upstream and reload. Retire the previous container only after verification.

The Hub API, OAuth and databases are separate services. The ingress still routes /statistics, /leaderboard, /players, /tournament and the two ranked tier lists to the public reports maintained in [du-shared](https://github.com/shadowfox87/du-shared). Native tournament details at /tournament/{id} and profiles at /profile/{id} are served here.
