# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: ranked players.** People who already play YGO Omega and come to the Hub between duels to read the meta (statistics, tier lists, deck strength), check their own profile, Rating and match history, browse and copy decks, and follow tournaments. When a product decision splits audiences, this player wins.

Other audiences, in priority order after ranked players:

1. **Newcomers** arriving from search or social posts who want to download the simulator and learn through the wiki. They bring most of the new visits, and with them ad revenue, so they come second.
2. **Creators:** deck builders, wiki writers and tournament entrants who make and share content.
3. **Admins and moderators** using the admin panel (identified decks, series, staples).

## Product Purpose

Omega Hub (next.duelistsunite.org) is the web companion to YGO Omega, the free Yu-Gi-Oh! simulator by Duelists Unite. It is the hub for tournaments, statistics and community around the game: ranked statistics and tier lists, player profiles and leaderboards, tournaments and their calendar, the Deck Builder and saved decks, banlists and their history, the wiki, a messenger, and browser tools (Combo Calculator, Combo Simulator).

Success is measured in visits and, above all, ad revenue. Ads show to free accounts across the site (VIP removes them), so success depends on ranked players making the Hub part of how they play: returning to read the meta and their own numbers, and sharing decks, articles and statistics that bring others in.

## Positioning

Four things a neighbouring Yu-Gi-Oh! site (YGOPRODeck, Master Duel Meta) cannot truthfully copy:

- **Omega's own ranked data.** Statistics and tier lists come from real best-of-three ranked games with a Rating, fitted by the server (omega-server-v3), not from submitted lists.
- **Tied to the simulator.** Profiles, match history, Rating, automatic Swiss tournaments and decks all come from the game, and a deck opens straight in the Deck Builder.
- **Formats and banlists.** About 29 banlists: current TCG/OCG/WCS, Traditional, Genesys at several point caps, Time Wizard formats (GOAT, Edison, HAT and others), Speed, Rush, Duel Links, Master Duel and community formats.
- **Free and community-made.** A free fan project with every card unlocked, not affiliated with Konami.

## Operating Context

- Ranked runs on two ladders, TCG and Genesys. Ranked tiers, lowest to highest: Iron, Bronze, Silver, Gold, Platinum, Diamond, Master, Omega, with no subdivisions.
- One tournament is active at a time, from a schedule of TCG, Genesys and Edison tournaments; the Hub carries each tournament's details.
- The simulator runs on Windows, macOS, Linux, Android and iOS; the Hub links to its download.
- Neighbours outside this product's scope: the game client (Godot), the forum (forum.duelistsunite.org, Discourse), the landing page (omega.duelistsunite.org) and the standalone tools (Card Creator, Banlist Creator). They share the Omega Hub design system but are not described here.
- The site is bilingual: English and Portuguese (next-intl, `messages/`).
- Statistics articles and images follow `docs/STATISTICS_EDITORIAL.md`; omega-server-v3 is the source for every calculation.

## Capabilities and Constraints

- **Free and VIP.** VIP sees no ads and gets the statistics page, charts, a custom bio, cover and socials, and profile visibility controls (match history, Rating per ladder, past seasons, event timeline, deck images, 24-hour delay, history period). Free accounts see ads across the site, a fixed 14-day match history, no timeline, no charts and no customization.
- **Decks.** Saved decks are public, unlisted or private; some are generated from the best players in ranked. Deck variations (up to three archetype or series names) exist only when approved in the admin panel.
- **Wiki.** Articles are block documents (`docs/WIKI_BLOCKS.md`, `docs/WIKI_EDITOR_BLOCKS.md`) with their own cover images; the server enforces the document's rules.
- **Stack.** Next.js (a version with breaking changes: read `AGENTS.md` before writing code), React, Tailwind, next-intl, and the `@omega-hub/ds` design system package. The back end is omega-server-v3 (Node, Postgres).
- **No shop.** A shop is not planned for now.

## Brand Commitments

- Names: YGO Omega (the simulator), Omega Hub (this site), Duelists Unite (the team). The omega mark is the Omega Hub's logo; the game client and the forum have their own logos.
- It is a game site and must feel like one: alive, close to the spirit of the in-game client, not a generic modern web app.
- Two characters carry the personality: KurAI (mocking, masculine, sarcastic) and ShirAI (direct, fair, gentle). Their stickers and reaction lines are used with balance, never in excess.
- Legal: a free fan project, not affiliated with, endorsed or sponsored by Konami; Yu-Gi-Oh! names and card images belong to their owners (`app/terms`, `app/privacy`).

## Evidence on Hand

- Live ranked statistics, tier lists, leaderboards and player profiles from the Omega API.
- Wiki articles, including tier-list articles built from ranked data.
- KurAI and ShirAI sticker sheets and reaction lines, in the design system.
- Terms and privacy pages in English and Portuguese; the site summary in `app/llms.txt`.
- Testimonials, player counts and press are not needed for now. None exist, so none may be invented.

## Product Principles

1. **Ranked players first.** The player checking the meta and their own numbers decides ties.
2. **Every number is Omega's.** Figures come from the server's calculations on Omega's own games and follow the editorial rules; nothing is estimated or made up on the page.
3. **Everything leads back to the game.** Profiles, matches, decks and tournaments connect to each other and to the simulator.
4. **Every format counts.** Genesys, Time Wizard and community formats are first-class, not TCG with footnotes.
5. **A game, with personality in balance.** The site should feel like playing, and the characters add life without taking over.

## Accessibility & Inclusion

- Meet WCAG 2.2 AA across the Hub: contrast, keyboard use, focus, screen-reader names and reduced motion.
- A complete colour-blind mode is a product requirement, not an option: every place that uses colour to carry meaning (win, loss and draw, card frames and types, tiers, banlist limits, charts) must stay readable in it.
- The site ships in English and Portuguese.
