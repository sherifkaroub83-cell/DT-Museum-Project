# Art Museum e-ticket demo

A university demo for DTB902, Project 7: Digital Transformation of an Art Museum.
Except for the Artists section, all artworks, prices, visitors and results are invented. Payment is simulated and no money is taken.

## What it does

- **Visitors (English and Arabic):** timed booking, ticket with QR code, group invitations, evening events, virtual tour, art hunt, stories, souvenir shop with collection at the museum.
- **Artists:** 74 real modern Egyptian artists with sources. Photos are added by a manager, with credit and permission.
- **Staff (Google sign-in and an allowlist):** gate check, ticket desk, results, shop stock, stories and visitor posts, artist photos, print codes, classroom demo.

## How it is built

- React, TypeScript and Tailwind in `src/`; Express in `server.ts` and `server/`; texts and rules used by both in `shared/`.
- The prototype keeps its data in the server's memory, so it needs no database. Every restart begins again with the sample day.
- `DATA_STORE=firestore` saves the data in Firestore instead, through the server only.
- Prices, places and hunt answers are always checked on the server, in Cairo time.
- `server/privatePaths.ts` keeps server code, staff emails and hunt answers out of the browser.
- `server/rateLimit.ts` limits repeated requests. The counts are in memory, so they restart with the server.

## Run and check

```
npm install --legacy-peer-deps
npm run dev      # http://localhost:3000 
npx vitest run   # tests, no Firebase needed
npx tsc --noEmit
```

## Still simulated

Card payment, ticket and receipt emails, and parcel delivery.
