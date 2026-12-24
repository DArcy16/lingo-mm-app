# Lingo MM — Production Static Next.js App

A 100% client-side, installable PWA English learning platform crafted for Myanmar learners (CEFR A1–C2) with `output: "export"`.

## Quick Start & Production Build

```bash
npm install
npm run build
```

This generates the static production bundle in the `out/` directory, ready to deploy to **Vercel**, **Cloudflare Pages**, **Netlify**, **GitHub Pages**, or any static host.

To run locally in development:

```bash
npm run dev
```

## Customization Checklist Before Launch

1. **Payment QR Codes & Details (`src/data/donateConfig.ts`)**:
   - Update `accountName`, `accountNumber`, and `noteMm` in `PAYMENT_METHODS`.
   - Drop your QR PNGs into:
     - `public/images/qr/kbzpay.png`
     - `public/images/qr/wavepay.png`
     - `public/images/qr/ayapay.png`
     - `public/images/qr/cbpay.png`
2. **Optional OneSignal Background Push (`src/lib/notifications.ts`)**:
   - Load the OneSignal Web SDK with your App ID; `syncPushTags(userProgress)` already syncs `nickname`, `last_active_date`, `streak_count`, and `current_level`.
3. **Add More Lessons & Daily Vocab**:
   - Add lesson JSON files in `public/data/lessons/` and register them in `public/data/manifest.json`.
   - Append Daily Vocab packs to `public/data/vocab/a1.json` (and `a2.json`–`c2.json`).
# lingo-mm-app
