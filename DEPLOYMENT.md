# Vercel deployment

The app uses the standard Next.js App Router build and needs no custom `vercel.json`. This checkout has not been connected to GitHub or Vercel. A production deployment also needs real MongoDB Atlas and Ably credentials.

## 1. Push the project to GitHub

Create a repository named `caketogether`, then initialize this folder as a Git repository, commit the project, add the GitHub remote, and push the production branch. Keep `.env.local` out of Git; `.gitignore` already excludes `.env*` while retaining `.env.example`.

## 2. Import it into Vercel

Import the GitHub repository in Vercel. Keep the project root at the repository root and use the detected Next.js framework and default build command (`npm run build`). Use Node.js 20.19 or newer. Vercel creates preview deployments for other branches and production deployments from the configured production branch.

## 3. Add environment variables

Set these in Vercel Project Settings → Environment Variables. Use the production scope for the live site and Preview scope for test deployments. Redeploy after changing values.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string for a least-privilege application database user |
| `AUTH_SECRET` | Random secret of at least 32 characters; generate a different value from development |
| `AUTH_URL` | The public HTTPS deployment URL, then update it if the production domain changes |
| `ABLY_API_KEY` | Private Ably API key with server-side publish and token-auth permissions; never use a `NEXT_PUBLIC_` prefix |

Cloudinary variables are optional and unused by the current app. Social OAuth and email delivery are not configured.

## 4. Configure Atlas network access

Use a MongoDB Atlas application user with only the needed database permissions. Vercel functions use dynamic outbound IP addresses by default. If the Atlas project requires an IP allowlist, configure an appropriate Vercel egress option before restricting Atlas to fixed addresses; Vercel documents static egress IPs for Pro and Enterprise plans. Do not assume a fixed Vercel IP range or expose the database to unrestricted access as a shortcut.

## 5. Validate the deployment

After deploying with all variables configured, verify registration and login, create and join a room from two separate browser sessions, confirm presence and synchronized cake actions, post wishes and reactions, save and open a memory, then check the room and cake experience at desktop and mobile viewport sizes. Confirm the deployment uses HTTPS and add a production domain in Vercel when ready.

## Current blockers

- No Git repository or remote is configured in this folder.
- No `vercel` CLI is installed and no Vercel project is linked.
- `.env.local` is absent; no MongoDB Atlas URI or Ably API key is configured.
- The build and local permission tests pass, but production service and multi-browser checks still need credentials and a deployed environment.
