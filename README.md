# Collective Memory — Community Guide Website

A beginner-friendly community website for the **Collective Memory mini app on Farcaster**, built while active in the Farcaster community.

Collective Memory lets people post "memories" (photos, videos and moments), stake on them, join daily challenges, and earn from the value the community gives their content. This site explains all of it — what Collective Memory is, why people use it, and exactly how a new user gets started, step by step.

## What is inside

- **Beginner guide** — how to add a memory, join daily challenges, stake, and cash out, explained in order with screenshots and diagrams
- **Live community wall** — latest and most-valued memories by category and city (travel, fitness, food, fashion, animals, and 30+ more)
- **Economy explainers** — staking ranges, earning factors, CMQR tiers, withdrawal limits and offramp fees, each with its own diagram
- **CM Bot chat** — an AI assistant (Netlify Function) that answers questions about the app
- **Live feed** — server-side fetch of the newest daily-challenge posts and winners from collectivememory.ai

## Tech stack

- Single-page static site (`index.html`) with custom CSS/JS — no build step
- **Netlify** hosting + Netlify Functions (`chat`, `cm-feed`, `preview`)
- **Supabase** for community content/admin data (browser client, Row-Level Security)
- AI chat via Anthropic/OpenAI-compatible API, key kept server-side in environment variables

## Running locally

```bash
# any static server works
npx serve .
```

For the Netlify Functions and AI chat:

```bash
npm i -g netlify-cli
netlify dev
# set AI_API_KEY in your environment (never commit it)
```

## Configuration

In `index.html`, set your own Supabase project values:

```js
var SUPABASE_URL = "https://YOUR-PROJECT.supabase.co",
    SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
```

The anon key is browser-safe only with Row-Level Security enabled. AI keys belong in Netlify environment variables (`AI_API_KEY`, optional `AI_PROVIDER`, `AI_MODEL`, `AI_BASE_URL`) — see `netlify/functions/chat.js`.

## Author

Built by **Kashif Rahmotullah Tashin** for the Collective Memory community on Farcaster.
