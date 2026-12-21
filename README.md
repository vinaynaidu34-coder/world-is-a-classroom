# World Is a Classroom

Batch 1 is a local-only expedition command center for a multi-month, UNESCO- and culture-focused journey. It includes Overview, Itinerary, Places & Experiences, Journal, Budget, Research Library, Settings, and this help documentation.

## What is functional

- Create, edit, filter, and delete destinations and activities in a chronological itinerary.
- Add and manage six kinds of places/experiences with provenance URLs and explicit verification states.
- Write journal entries with dates, locations, tags, text, and optional external image URLs.
- Set a target budget and manage expense/income records; totals remain separate by currency.
- Save research notes with sourced facts visually separated from personal observations.
- Edit expedition status, dates, and day counts on Overview.
- Export every section to versioned JSON, validate and restore a backup after confirmation, and reset local data after confirmation.
- Persist user data in browser localStorage. The initial notebook contains no fabricated records, costs, bookings, or completed activities.

## Run locally

Bun is used by the project; equivalent npm commands also work.

```sh
bun install
bun run dev
```

Open the local URL printed by Vite. Run checks with:

```sh
bun run test
bun run lint
bun run build
```

## Deploy on a free static host

The app is configured as a browser-only static single-page app. It has no server functions, database, authentication, secrets, or required external APIs.

1. Run `bun run build`.
2. Publish the generated `dist/client` directory on a static host's free tier.
3. Configure SPA fallback so unknown paths serve `/index.html`. `public/_redirects` is copied into the build for hosts that support that convention, including Netlify's free static hosting.
4. Test navigation, a record edit, refresh persistence, and a JSON export on the deployed origin.

No hosting account or plan is created by this repository. A host's free-tier terms and limits can change; review them before deploying. Do not add a paid function, database, map key, or build add-on: Batch 1 does not need one.

## GitHub Pages deployment

The repository includes a GitHub Actions workflow that builds the static SPA and publishes `dist/client` to GitHub Pages. The Vite base path and TanStack Router base path are configured for the repository URL.

To enable it once, open **Settings → Pages** in the GitHub repository and select **GitHub Actions** as the build and deployment source. Then push to `main` (or run the workflow manually from the Actions tab). The site URL will be:

`https://vinaynaidu34-coder.github.io/world-is-a-classroom/`

The workflow uses Bun and GitHub's Pages actions; it does not require a paid hosting service. The first deployment is not considered live until the Actions run succeeds and the URL loads. GitHub Pages is static hosting: this app's Batch 1 browser-local data stays in each browser and does not sync between devices.

## Back up and restore

1. Open **Settings → Download JSON backup** and store the file somewhere trusted.
2. To move browsers or devices, open Settings there and choose **Choose JSON backup**.
3. The app validates the versioned file and asks before replacing the current notebook.

Backups contain notebook text and image URLs, not the images themselves. They are not encrypted by the app. Export regularly: clearing browser data or using another browser/profile/device does not carry localStorage over.

## Data and verification rules

- UNESCO and other place records begin **Unverified**. Marking a UNESCO record verified requires a source URL; the app does not certify designations.
- Research confidence remains visible. Verified and cross-checked notes require a source URL; sourced facts and personal observations are separate fields.
- Budget remaining = target + income − expenses **in the target currency only**. Other currencies are listed separately without exchange-rate conversion.
- “Booked” and “Completed” are user-controlled labels, never seeded claims.

## Known limitations / future batches

Not connected in Batch 1: accounts, sync, collaboration, cloud backup, image/file upload, live maps, geocoding, routing, booking imports, automatic UNESCO verification, currency rates, or installable/offline-first support. These are future-batch capabilities, not simulated features.

Browser localStorage can be cleared or unavailable and has browser-specific limits. External journal images can disappear or require network access. The app is a personal planning notebook, not a store for sensitive identity, payment, or health information.

## Stack

TanStack Start (static SPA mode), React, TypeScript, Tailwind CSS, Radix UI/shadcn components, Lucide icons, Zod, and Vitest. All runtime libraries and assets are free/open-source; no paid services or dependencies are enabled.