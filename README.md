# CakeTogether

CakeTogether is a virtual celebration platform for bringing people together around a personalized cake.

## Phase 1 — Foundation

The current phase provides a responsive landing page, Next.js, TypeScript, Tailwind, validated environment access, and a cached Mongoose connection helper for MongoDB Atlas. The cake illustration on the landing page is decorative; the interactive Three.js cake belongs to Phase 3.

## Phase 2 — Authentication and dashboard

Auth.js uses JWT sessions. Registered accounts are stored in MongoDB with bcrypt password hashes; guest sessions use a generated identity and do not create a database record. The dashboard requires a session. Configure `MONGODB_URI` and a random `AUTH_SECRET` of at least 32 characters in `.env.local` before registering or logging in. Guest sign-in does not require MongoDB.

Password reset delivery and social sign-in are not configured.

## Phase 3 — 3D cake studio

Open `/create` to use the React Three Fiber studio. It builds tiered cakes from Three.js geometry and updates the scene when shape, flavor, frosting, layers, decorations, candles, message, or theme changes. Orbit controls support pointer and touch rotation/zoom. Undo, redo, reset, and validated browser-local drafts are included. Drafts are copied into MongoDB when a celebration is created.

## Phase 4 — Celebration rooms

The setup form creates a MongoDB celebration record from the local cake draft and redirects to an unguessable room link. The room supports guest identities, optional passwords, host approval, room locking, participant limits, surprise reveal, host/collaborative cutting mode selection, and a saved participant list. The dashboard lists up to 20 rooms the current user has created or joined.

## Phase 5 — Cake cutting

The room guides an authorized participant through lighting candles, blowing them out, and making a swipe gesture across the cake to cut. Server actions enforce the sequence and cutting permissions, and persist candle/cut state. The knife moves through the scene, the cake is rebuilt with a wedge removed, the actual 3D wedge moves away, and a small sparkle effect follows. Cut state survives refresh.

## Phase 6 — Live rooms

Ably provides room scoped presence and invalidation events. The browser receives a short lived token from `/api/ably/token` after the server checks the session and room membership. Browser tokens can subscribe and enter presence but cannot publish. Server actions persist state in MongoDB first, then publish a room update; clients refresh from MongoDB so it remains authoritative. If Ably is unavailable, room changes remain saved and the UI reports that a refresh may be needed. Configure `ABLY_API_KEY` in `.env.local` and in the Vercel project environment to enable live updates. The Ably API key is server only.

## Phase 7 — Social features

Approved participants can add validated wishes and send rate-limited emoji reactions. Wishes and the latest reactions are stored with the celebration record and room update events prompt connected clients to refresh. Hosts can select wishes and save a memory recap with the cake, approved participant list, selected wishes, reaction counts and save date. Saved memories are available at `/celebrate/[celebrationId]/memory` to the host and approved participants. Invitation sharing supports copy, the device share sheet where available and WhatsApp; room pages expose Open Graph invitation text. QR code generation and celebration recording are not implemented.

## Phase 8 — Security and quality

Room details are hidden for private, password protected, and approval gated rooms until a viewer is the host or an approved participant. Room actions validate identifiers and payloads on the server. MongoDB-backed fixed-window rate limits cover login attempts, registration, room creation/joining, Ably token requests, wishes, and reactions; subjects are stored as hashes and expired buckets use a TTL index. Baseline response headers block framing and restrict browser capabilities. Unit tests cover room viewing and member-only access rules. Run `npm test`, `npm run lint`, and `npm run build`. Database-backed integration, Ably multiplayer, and Playwright end-to-end checks still need configured MongoDB/Ably services and a browser test setup.

## Phase 9 — Deployment

The project is pushed to the public GitHub repository `Bhavesh-Honorius/Lets-Celebrate` on `main`. `.github/workflows/ci.yml` runs tests, lint, and build on pushes and pull requests. No Vercel project is connected yet. Production needs `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`, and `ABLY_API_KEY` configured in Vercel. See [DEPLOYMENT.md](./DEPLOYMENT.md) for setup and verification steps. Do not mark the app deployed until the services are configured and two-client room behavior is verified.

## Run locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

## Planned architecture

- Next.js App Router and TypeScript for the application and route handlers.
- MongoDB Atlas for persisted celebration state.
- Mongoose connection helper at `src/lib/mongodb.ts`; it connects only when called and `MONGODB_URI` is configured.
- Zod server environment validation at `src/lib/env.ts`.
- Ably for room scoped real time events and presence.
- Server authorized actions for host controls and celebration state changes.
- React Three Fiber for the interactive cake studio and celebration room.
- Vercel for deployment; no permanent WebSocket server.

## Environment

Copy `.env.example` to `.env.local`, then configure `MONGODB_URI`, `AUTH_SECRET`, and `ABLY_API_KEY` for persistent authenticated rooms with live updates. Keep real credentials out of source control. Guest login can run without MongoDB, but room creation and room access need Atlas.

## Current phase status

- Done: Phase 1 landing page and frontend foundation.
- Done: Phase 2 email/password registration and login, guest sessions, JWT session handling, sign-out, and a protected dashboard.
- Done: Phase 3 interactive 3D cake studio, camera controls, live customization, undo/redo, and local draft persistence.
- Done: Phase 4 room setup, MongoDB persistence, unique room links, guest joining, access controls, approval, locking, and a dashboard room list.
- Done: Phase 5 candle lighting/extinguishing, permission-checked cutting gesture, knife animation, geometry-based slice separation, and persisted cut state.
- Done: Phase 6 Ably scoped token authorization, room update notifications, online presence, and refresh from server-authoritative MongoDB state.
- In progress: Phase 7 wishes, emoji reactions, host-selected memory recap, and invitation sharing are implemented; QR code invitations and video recap remain pending.
- In progress: Phase 8 room authorization, rate limits, security headers, and unit permission tests are implemented; service-backed integration and end-to-end testing remain pending.
- In progress: Phase 9 code is pushed to GitHub; Vercel connection and production deployment are pending. No Atlas or Ably production credentials are configured.
- Done: MongoDB connection and environment validation foundations (no live Atlas credentials configured).
- Pending: QR code invitations, celebration video recap, password reset email delivery, optional social sign-in, and deployment. Live Ably behavior needs a configured `ABLY_API_KEY` to validate against the service.
