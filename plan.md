# DJ Movies implementation plan

## Scope and implementation approach

DJ Movies will be a dark, premium movie storefront and streaming library built on the initialized React/Express/tRPC/Drizzle starter. The first implementation slice delivers a polished customer-facing experience with a login/create-account gate, dashboard navigation, search and category browsing, movie detail/purchase interactions, customer library, account settings, and an admin workspace shell. The UI uses seeded catalog data for a credible preview while the server and schema are structured for durable customer, movie, purchase, payment, download, and watch-history records.

The site will keep high-impact integrations honest: authentication continues through the starter's Manus OAuth/session contract; purchase UI is ready for server-verified payment fulfillment and M-Pesa/Stripe adapter wiring; protected playback/download actions are represented as entitlement-gated UI until a real video host and provider credentials are configured. No frontend-only payment success is treated as access.

## Project structure

- `client/src/pages/` — authentication gate, customer dashboard, movie details, library, account, and admin pages.
- `client/src/components/` — shared navigation, movie cards, poster treatments, buttons, dialogs, and responsive UI primitives.
- `client/src/lib/` — client-side types, catalog fixtures, formatting helpers, and tRPC client integration.
- `server/` — tRPC routers and server-side access boundaries for catalog, purchases, admin actions, and payment/webhook integration points.
- `drizzle/` — durable schema for users, DJ categories, movies, purchases, payments, downloads, and watch history.
- `client/public/assets/` — project-local artwork generated for the DJ Movies brand and catalog preview.

## Design direction

Three candidate styles:

- **Noir Gold Cinema** — 0.06 probability. Deep charcoal, champagne gold, cinematic poster crops, and precise editorial spacing.
- **Neon Screening Room** — 0.07 probability. Black glass surfaces, electric violet accents, and streaming-app energy.
- **Archive Luxe** — 0.05 probability. Warm paper tones, serif-heavy catalog language, and collector-edition framing.

Chosen direction: **Noir Gold Cinema**.

- **Design Movement:** Contemporary streaming UI fused with film-festival editorial design.
- **Core Principles:** Dramatic contrast, warm metallic accents, clear content hierarchy, and restrained motion.
- **Color Philosophy:** Near-black surfaces make poster art feel luminous; gold signals premium access and reinforces DJ Movies as a curated, not generic, catalog.
- **Layout Paradigm:** A left rail / top utility shell with wide horizontal “programming” rows rather than a centered dashboard grid.
- **Signature Elements:** Gold hairline rules, pill-shaped category chips, and oversized poster cards with subtle radial light.
- **Interaction Philosophy:** Actions should feel like selecting a screening: hover reveals metadata, purchase buttons are unmistakable, and transitions are brief and purposeful.
- **Animation:** 180–260ms ease-out fades and small vertical lifts; no looping decorative motion that competes with poster art.
- **Typography System:** `Space Grotesk` for interface and display headings, `DM Sans` for compact metadata and transactional copy.
- **Brand Essence:** A premium digital screening room for DJ-curated films; curated, confident, cinematic.
- **Brand Voice:** Short, assured, and editorial. Example lines: “Your next favourite screening starts here.” / “Own the cut. Watch it anytime.”
- **Wordmark & Logo:** Compact “DJ” monogram inside a gold rounded-square frame paired with a spaced `MOVIES` wordmark.
- **Signature Brand Color:** `#D7B56D` champagne gold.

## Data and service boundaries

The database schema will be additive and relational. Customer-visible catalog fixtures keep the interface useful if the database is empty, while tRPC procedures are prepared for replacement by real queries. Payment fulfillment must be confirmed by a provider webhook and persisted as a purchase entitlement before full playback/download access is granted. M-Pesa should be integrated through a server-side gateway adapter with secret credentials, not browser code. Large video files should live in secure object/video storage, not GitHub.

## Build workflow

Implement the experience in focused slices, run TypeScript checks and the production build, start the preview server, inspect representative routes, fix actionable diagnostics, and save the finished version as a checkpoint on the canonical project remote.
