# Miqat V1
1. Inspect Figma page 0:1. Export identity, local skies and controls. Set up pnpm packages.
2. Build and test a city-zone schedule with local geocoding and shared translations.
3. Integrate popup, setup and preferences in MV3.
4. Build the responsive site, live preview, FAQ, privacy and metadata.
5. Verify builds, screenshots, offline use and edge cases. Package locally only.

See TASKS.md for status.

## Local implementation completed

- The design pass covered Figma identity, popup, local skies, onboarding and web layouts. 69 original SVG exports are stored in packages/assets.
- The shared engine, GeoNames index and i18next resources feed both React surfaces. CSS variables and regular CSS implement the themes and responsive layouts.
- WXT built the MV3 popup and ZIP. Next.js generated the website and social preview.
- Eight Vitest tests, TypeScript and production Chromium checks passed. Browser screenshots are in qa-output. See docs/TESTING.md for coverage and manual follow-up.
- See docs/PUBLICATION.md.

## Screenshot follow-up

Prioritize the French wide-screen night view and the city picker, then apply consistent styling to Settings and the language menu. Use the shared controls on the site and extension. Verify with visible browser scrollbars, keyboard input and a French Hammam Sousse session.
