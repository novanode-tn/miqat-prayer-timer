# Miqat • ميقات

Your prayers, always in sight.

Miqat runs as a Next.js App Router website and a WXT React Chrome popup. Both consume the same TypeScript source under packages. No account, remote script, geocoding API key or application backend is required.

## Run locally

Use Node 22.14 or later and pnpm 9.15.4. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm assets
pnpm dev
```

Visit http://localhost:3000. The website opens with calculated times for Tunis. Select the city above the countdown to change it. The popup starts with location setup. Browser language is detected once preferences are initialized. Use the sliders button for settings, then scroll for calculation options.

For extension development run `pnpm --filter extension dev` after generating assets. For release builds run

```sh
pnpm check
pnpm test
pnpm build
pnpm --filter web start
```

Open chrome://extensions, enable developer mode, choose Load unpacked and select `apps/extension/.output/chrome-mv3`. The distributable is `apps/extension/.output/extension-1.0.0-chrome.zip`. Extract the ZIP first if loading from the archive. The generated web production output lives in apps/web/.next.

Copy .env.example to apps/web/.env.local to customize the canonical origin for social metadata and the Chrome listing. Leave NEXT_PUBLIC_CHROME_STORE_URL empty until an approved listing exists. A disabled coming-soon label is shown until then. Rebuild after changing either variable.

## Design and code

- [Approved Figma page](https://www.figma.com/design/iUwqYee78NmdRZbzIN41C6/?node-id=0-1) contains identity 1:2, theme screens 5:16, skies 5:17, setup 5:419 and web frames 7:184 and 7:380. Original vector exports in packages/assets use frame IDs and layer names. Identical files are stored once.
- packages/ui contains shared React views, semantic CSS tokens and the timer hook. Plain CSS handles responsive layout, transitions and reduced motion. The desktop and mobile afternoon use the approved panoramas. Other periods scale the six-sky source illustrations. Turning off dynamic wallpaper fixes the afternoon sky.
- packages/i18n and packages/config provide i18next resources and local preferences. The website uses localStorage and Chrome uses chrome.storage.local. Storage is separate for each surface.
- packages/core/prayers combines Adhan and Luxon. Calculations default to Muslim World League with standard Asr and 24-hour display. The selected IANA zone controls calendar rollover and display even if the device is elsewhere. The timer considers adjacent solar days, skips sunrise and updates from the system clock. The next Fajr replaces the Fajr row with a tomorrow label after Isha.
- At absolute latitudes of 48° or more the engine uses one seventh of the night. Elsewhere it uses the middle of the night. When a full ordered schedule is unavailable it estimates using 48.5° in the same hemisphere at the same longitude. These are estimates. Consult the local mosque for local practice.
- All fonts are self-hosted. Fontsource Inter and Tajawal licenses are copied into each build. The only required extension permission is storage. The optional geolocation permission is requested by the location button.

## City data and privacy

Derived from the [GeoNames cities5000 download](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The included 70,266 records are population-sorted, reduced to city, country, coordinates, time zone and selected Latin and Arabic aliases. Alias coverage varies. The app loads this index when needed. Device coordinates only select the nearest listed city on-device. Calculations and storage use that city's center. Near a border or in a small town, confirm the selected city and country. The browser or OS controls the positioning process.

To refresh, download cities5000.zip from the linked directory into the repository root and run `node scripts/assets.mjs --refresh`. Keep the generated packages/core/location/cities.json in source control. Routine builds work from that snapshot.

See [QA](docs/TESTING.md), [release checklist](docs/PUBLICATION.md), [plan](PLAN.md) and [task status](TASKS.md).
