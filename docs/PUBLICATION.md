# Publication checklist

The owner asked for the extension to be published on the Chrome Web Store on 22 December 2026. The website has no hosting yet.

## Extension

- [x] License, third-party notices and privacy policy
- [x] Localized name and description, icons, screenshots and promo tile
- [x] Permission explanations and listing text in [STORE_LISTING.md](STORE_LISTING.md)
- [x] Push `PRIVACY.md` to `main` so the policy link works
- [ ] In desktop Chrome, try the toolbar countdown, the location prompt and the notification prompt
- [ ] Ask a native speaker to review the French and Arabic text
- [ ] Upload the ZIP, complete the privacy form and submit for review

Keep any `.pem` signing key private and out of Git. The store signs its own copy.

## Website

- [ ] Choose hosting and set `SITE_URL`. Check HTTPS, geolocation and the social preview
- [ ] After store approval, set `NEXT_PUBLIC_CHROME_STORE_URL` and rebuild
