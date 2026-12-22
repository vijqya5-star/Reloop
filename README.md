# ReLoop

> Sort it. Reuse it. Share it. Reloop it.
> Know exactly where it goes, and give it a second life.

ReLoop is a mobile-first, animated eco-tech sustainability platform built with React, Vite, Tailwind CSS v4, Framer Motion, Recharts, Leaflet/OpenStreetMap, and an Express + TypeScript backend with server-side AI vision scanning and hybrid safety rules.

## Quick start

```bash
npm install
npm run dev
```

The Express + Vite server listens on `http://localhost:3000`.

## Build & Production

```bash
npm run build
npm start
```

## Centralized Brand Configuration

All brand strings, tagline, domain, support email, and theme defaults live in one file: **`src/config/brand.js`**.  
Owners/admins can also preview live name, tagline, and accent changes inside **Settings > Branding**, with a one-click **Reset to default**.

## Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-side Gemini API key (automatically injected in AI Studio). |
| `AI_PROVIDER` | AI provider identifier (default `gemini`). |
| `AI_API_KEY` | Optional override key for the configured AI provider. |
| `AI_MODEL` | Vision/text model name (default `gemini-helium`). |
| `MAX_UPLOAD_MB` | Per-photo upload limit enforced on client and Express/multer (default `15`, max `25`). |
| `FIREBASE_PROJECT_ID` | Optional Firebase project ID to switch from local demo persistence to Firestore. |
| `STRIPE_SECRET_KEY` | Optional hosted payment provider key for Maker Shop live checkout. |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature secret for server-verified orders. |

## Feature Status: Working vs. Demo-Only

| Feature | Status |
| --- | --- |
| **Smart Sort AI Photo Scanner** (HEIC convert, EXIF strip, 2048px resize, 15 MB limit, multi-item JSON schema + Zod validation, hybrid safety override) | **Working (Server-side AI when key configured; honest labeled demo sample fallback)** |
| **Smart Waste Search** (260+ offline items, voice search, aliases, greasy pizza box split rule, region bin guidance) | **Fully Working (100% offline)** |
| **Sort Game** (drag/tap animated opening-lid bins, score, confetti) | **Fully Working** |
| **Pickup Schedule** (Today/Week/Month views, recurring streams, pause/skip, missed record, real `.ics` export) | **Fully Working locally** (Reminders/bulk requests are demo-only) |
| **Donation Hub & OpenStreetMap Drop-off Map** (3-step flow, safety checklist, Leaflet map with no API key) | **Interactive Demo Data** (No live NGO backend) |
| **Reuse Ideas & Real-Life Problem Solver** (12 human-written scenarios incl. carpenter wood treatment check, Material Matcher, optional AI custom planner) | **Fully Working** (AI planner requires server key) |
| **Reuse Marketplace & Wanted Board** | **Interactive Demo Data** (Local state / in-memory fallback) |
| **Maker Shop** (16 products, 6 makers, Fair Price Helper, demo bag) | **Demo-Only** (No real payments or orders) |
| **Impact & Score** (Transparent formula, user-entered kg, Recharts chart, Loop Tree) | **Fully Working locally** (Sample starting entries labeled Demo data) |
| **Eco Assistant** | **Working via server AI** (Honest labeled demo assistant fallback offline) |
| **Community & Teacher Mode** (Challenges, RSVP, printable worksheets) | **Interactive Demo Data** |
| **PWA & Offline Support** (Manifest, service worker, PNG icons, offline banner) | **Fully Working** |

## Connecting Real Services

- **Database & Auth**: Provision Firebase Firestore + Auth, deploy `firestore.rules`, and wire user collections to replace local/in-memory storage.
- **Maps**: Uses **OpenStreetMap + Leaflet** out of the box with zero API keys required.
- **Payments**: Connect Stripe Checkout + webhook signature verification on the backend; never store card or bank details.
