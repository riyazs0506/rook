# ROOK Heritage Wear — frontend

*A shirt for every day.* · ஒவ்வொரு நாளுக்கும் ஒரு சட்டை

A complete, frontend-only demonstration of the ROOK storefront, the Digital Closet and the ROOK Studio admin. There is no backend, no database, no API, no real payment, no email and no push delivery. Everything runs on local sample data, mock services and browser storage.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build + service worker
npm run preview    # serve the build (to test the PWA and offline mode)
```

`npm run assets` regenerates the 3D shirt model, the app icons and the sitemap.

## What's inside

| Area | Where |
|---|---|
| Storefront | `/`, `/shop`, `/collections`, `/product/:slug`, `/rook-box`, `/cart`, `/checkout`, `/wishlist` |
| Digital Closet | `/my-closet` (Overview, My Shirts, Collections, Weekly Planner, Saved Boxes) |
| Account (mock) | `/account/login`, `/account/register`, `/account/forgot-password`, `/account/*` |
| Notification centre | `/account/notifications` (plus the bell dropdown in the header) |
| Email previews | `/account/email-previews` and `/rook-studio/emails` |
| ROOK Studio (admin) | `/rook-studio` and 14 modules |

**Demo account:** on the sign-in page, choose **Use the demo account**. Any email and any password of 6 or more characters also works. Nothing is stored on a server.

**Demo coupons:** `ROOKFIRST` (10% off over ₹999) and `MAKER100` (₹100 off over ₹1,999).

## Where things live

- **Prices:** `src/data/pricing.ts` is the single pricing file (₹699 / ₹1,999 / ₹2,999 / ₹3,699 / ₹4,999). ROOK Studio can override it, but only in the current browser.
- **Products:** `src/data/products.ts` (24 sample shirts).
- **Other sample data:** `src/data/samples.ts` (customers, orders, reviews, notifications and analytics, all clearly fictional).
- **Brand marks:** `src/components/brand/paths.ts`. These were extracted from Rook-Brand-Kit.pdf and must never be redrawn.
- **3D model:** `public/models/rook-shirt.glb`. It is generated procedurally by `scripts/build-shirt-glb.mjs` and re-skinned per product at runtime.
- **Storage:**
  - Cart, wishlist, closet, account, notifications and orders are kept in localStorage.
  - The Studio catalogue and settings are kept in IndexedDB.
  - To reset everything, use **Account → Notification preferences → Reset all demo data**, or **ROOK Studio → Settings → Reset all demo data**.

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/ui (Radix), Framer Motion, Three.js, React Three Fiber and Drei, React Router 7, Zustand, React Hook Form with Zod, Recharts, Lucide React, vite-plugin-pwa with Workbox, and idb-keyval.
