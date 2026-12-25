# Verification

Run pnpm check, pnpm test and pnpm build at the project root. Vitest checks prayer transitions, sunrise exclusion, next-day Fajr continuity, Hanafi Asr, DST in both directions, polar dates, the date line, local search and late Isha, Jumu’ah on Fridays in the city’s time zone and its reminder.

## Browser regression checks

1. Run pnpm exec playwright install chromium once. Alternatively set CHROMIUM_PATH to a compatible Chromium executable that allows unpacked extensions.
2. Start the production website with pnpm --filter web start.
3. In a second terminal run pnpm qa. QA_URL overrides http://localhost:3000. Run node scripts/qa.mjs website or node scripts/qa.mjs extension for one half.
4. Inspect the screenshots in qa-output.

The script runs the website and the real MV3 build side by side in temporary profiles. It fixes the page clock for predictable artwork. The website half checks 1440 × 900, 390 × 844 and wide layouts, broken images, overflow, permission denial, simulated Tokyo positioning, city search, themes, languages and stored preferences. The extension half checks the suggested city, the location tab, the toolbar countdown and its setting, Arabic alignment, offline use and midnight rollover.

scripts/qa-alerts.mjs checks notifications: sent at prayer time, silent when off and skipped when more than ten minutes late. It also checks the Jumu’ah reminder, and that a waiting update installs itself when Miqat is closed and from the button when it is open. Chrome’s update event is simulated, because only the store can send a real one. It uses a temporary copy of the build with the notification permission already granted, because automation cannot accept that prompt.

Compare screenshots against Figma 7:184, 7:380, 5:92, 5:421 and 5:140. Content height varies with translations. Real dates and times, seconds in the countdown, desktop preferences, privacy disclosure and additional calculation controls differ from the illustrative frames.

## Manual release checks

- Test the location and notification prompts from the toolbar popup in desktop Chrome. Confirm dismissal, denial, retry and manual selection. Repeat with OS location disabled.
- Review keyboard focus, browser zoom, contrast, screen reader announcements, Arabic navigation, long place names and reduced motion across supported browsers.
- Check regional authority times, high-latitude estimates and calculation choices with local reviewers. The automated checks cover logic and continuity, not religious validation.

## Screenshot regression coverage

The Chromium run enables visible scrollbars. Review night-wide.png at 1690 CSS pixels, language.png, city-fr.png, search-scroll.png, settings-fr.png and settings-scroll.png in qa-output. The test checks the initial French suggestions for Hammam Sousse, moves focus to the end of a longer search, scrolls settings with the mouse wheel, picks Arabic with the keyboard and dismisses the popup language selector with Escape.
