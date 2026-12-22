# Verification

Run pnpm check, pnpm test and pnpm build at the project root. Vitest checks prayer transitions, sunrise exclusion, next-day Fajr continuity, Hanafi Asr, DST in both directions, polar dates, the date line, local search and late Isha.

## Browser regression checks

1. Run pnpm exec playwright install chromium once. Alternatively set CHROMIUM_PATH to a compatible Chromium executable that allows unpacked extensions.
2. Start the production website with pnpm --filter web start.
3. In a second terminal run pnpm qa. QA_URL overrides http://localhost:3000.
4. Inspect qa-output/desktop.png, mobile.png, setup.png, popup.png, settings.png, fr.png, rtl.png, offline.png, tomorrow.png and sky*.png.

The Playwright script loads the real MV3 directory in a temporary profile. It fixes the browser clock for predictable artwork. The app still calculates times locally. It checks desktop at 1440 × 900, mobile at 390 × 844 and the popup at 384 × 576, detects broken images and horizontal page overflow, tests permission denial and simulated Tokyo positioning, selects Paris, changes themes and languages, reloads with stored preferences, and runs the popup offline through midnight.

Compare screenshots against Figma 7:184, 7:380, 5:92, 5:421 and 5:140. Content height varies with translations. Real dates and times, seconds in the countdown, desktop preferences, privacy disclosure, the unavailable store label and additional calculation controls differ from the illustrative frames.

## Manual release checks

- Test the browser-native toolbar permission prompt on a real device. Confirm dismissal, denial, retry and manual selection. Repeat with OS location disabled.
- Review keyboard focus, browser zoom, contrast, screen reader announcements, Arabic navigation, long place names and reduced motion across supported browsers.
- Check regional authority times, high-latitude estimates and calculation choices with local reviewers. The automated checks cover logic and continuity, not religious validation.
