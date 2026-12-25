<p align="center">
  <img src="docs/images/miqat.png" alt="Miqat • ميقات. Your prayers, always in sight." width="100%">
</p>

<p align="center">
  A calm prayer timer for Chrome and the web.<br>
  Local times, a countdown on your toolbar, and a sky that follows the day.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/phlhknnllheoejpkjdljcgmpikmklflj"><b>Add to Chrome</b></a> &nbsp;·&nbsp;
  <a href="https://miqat.novanode.tn"><b>Open the website</b></a> &nbsp;·&nbsp;
  <a href="#develop"><b>Develop</b></a> &nbsp;·&nbsp;
  <a href="PRIVACY.md"><b>Privacy</b></a> &nbsp;·&nbsp;
  <a href="#license"><b>License</b></a>
</p>

<p align="center">
  <img src="docs/images/themes.png" alt="The Miqat popup in the Palm theme in English, the Sand theme in French and the Night theme in Arabic" width="100%">
</p>

## What it does

- **Keeps the next prayer in sight.** The time left shows on the Chrome icon. Click it for the countdown and today’s schedule.
- **Starts in one tap.** Miqat suggests a city from your time zone. You can also search 70,000 cities or use your location.
- **Fits your practice.** It picks a calculation method for your country. You can choose from 12 methods and switch to Hanafi Asr.
- **Knows Fridays.** Jumu’ah takes Dhuhr’s place, with an optional reminder 30 or 60 minutes before.
- **Reminds you, if you ask.** Notifications are off until you turn them on.
- **Speaks three languages.** English, French and Arabic, with a full right-to-left layout.
- **Stays private.** No account and no ads. Times are calculated on your device. The extension has no tracking and works offline. The website counts visits with Google Analytics only if you agree.

> [!NOTE]
> Calculated times can differ from your mosque’s schedule by a few minutes. Follow your local mosque where they differ.

## Install

[**Add Miqat to Chrome**](https://chromewebstore.google.com/detail/phlhknnllheoejpkjdljcgmpikmklflj) from the Chrome Web Store, then open the Extensions menu and pin it to keep the countdown in view.

To run your own build instead:

1. Follow [Develop](#develop) and run `pnpm build`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select `apps/extension/.output/chrome-mv3`.

## Develop

You need Node 22.14 or later and pnpm 9.15.4.

```sh
pnpm install --frozen-lockfile
pnpm assets
pnpm dev                            # website at http://localhost:3000
pnpm --filter extension dev         # extension with live reload
```

| Command        | What it does                                                             |
| -------------- | ------------------------------------------------------------------------ |
| `pnpm check`   | Checks types                                                             |
| `pnpm test`    | Tests calculations, time zones and city search                           |
| `pnpm build`   | Builds the website and the extension ZIP                                 |
| `pnpm qa`      | Drives both builds in Chromium. See [testing](docs/TESTING.md)           |
| `pnpm artwork` | Recreates the images in this README and the store listing from the build |

The website is a static export on Cloudflare Workers. Run `pnpm --filter web build`, then `pnpm --filter web run deploy` to publish it. The address is set in `apps/web/wrangler.jsonc`.

To change the address in social previews, copy `.env.example` to `apps/web/.env.local` and rebuild.

### Where things live

| Folder            | Contents                                                  |
| ----------------- | --------------------------------------------------------- |
| `apps/extension`  | Chrome extension: popup, toolbar countdown, notifications |
| `apps/web`        | Next.js website                                           |
| `packages/core`   | Prayer calculations and city search                       |
| `packages/ui`     | Interface and themes shared by both apps                  |
| `packages/i18n`   | English, French and Arabic text                           |
| `packages/assets` | Original vector artwork                                   |

The interface follows the [Miqat Figma file](https://www.figma.com/design/iUwqYee78NmdRZbzIN41C6/?node-id=0-1).

<details>
<summary><b>How times are calculated</b></summary>

<br>

Miqat uses [Adhan](https://github.com/batoulapps/adhan-js) for the astronomy and [Luxon](https://moment.github.io/luxon/) for time zones. The city’s time zone decides the date and the displayed time, even when your device is elsewhere.

**Automatic** uses the national convention for Bangladesh, Canada, Egypt, India, Kuwait, Pakistan, Qatar, Saudi Arabia, Singapore, Tunisia, Türkiye, the UAE and the US. Everywhere else uses Muslim World League.

At latitudes of 48° or more, night prayers use one seventh of the night. Where the sun gives no complete schedule, Miqat estimates one from 48.5° at the same longitude.

On Fridays, Jumu’ah uses the calculated start of Dhuhr. Many mosques pray later.

</details>

<details>
<summary><b>How updates arrive</b></summary>

<br>

Chrome looks for new versions in the store every few hours. Miqat installs one by itself while it is closed. If it is open, the popup shows an **Update now** button. **Settings → Updates** checks straight away.

</details>

<details>
<summary><b>Refreshing the city list</b></summary>

<br>

Download `cities5000.zip` from the [GeoNames export](https://download.geonames.org/export/dump/) into the project root and run:

```sh
node scripts/assets.mjs --refresh
```

Commit the updated `packages/core/location/cities.json` and `zones.json`.

</details>

## Contributing

Bug reports, translations and corrections to calculation methods are welcome. Open an [issue](https://github.com/novanode-tn/miqat-prayer-timer/issues) before a large change. Run `pnpm check` and `pnpm test` before a pull request.

## License

Miqat’s code and artwork are free to use, change and share, including commercially, under the [MIT license](LICENSE). Keep the license notice with your copy.

Some included work has its own terms:

| Work                                                                           | License                                                   |
| ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| City data from [GeoNames](https://www.geonames.org/), filtered and reformatted | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Inter and Tajawal fonts                                                        | [SIL Open Font License 1.1](https://openfontlicense.org/) |
| Adhan, Luxon, i18next, React, Next.js                                          | MIT                                                       |

Both builds include the full notices.
