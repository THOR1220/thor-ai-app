# THOR AI — Dual-Engine Android + Windows App

THOR AI uses the existing Supabase project and authenticated `council` Edge Function. Each normal request is sent to **Gemini and OpenRouter concurrently**. When both respond, Gemini performs the synthesis step and THOR returns one coordinated answer. If one provider is unavailable, THOR uses the available response and reports which provider failed. If neither responds, the request fails clearly.

## Providers and secrets

Configure these server-side Supabase Edge Function secrets:
- `GEMINI_API_KEY`
- `OPENROUTER_API_KEY`

Optional existing web-search capability:
- `FIRECRAWL_API_KEY`

Do not put provider API keys in the frontend, source repository, or app package. AIMLAPI is not used. The OpenRouter free router may have changing availability, rate limits, or model routing; free access is not guaranteed.

## Existing Supabase project

- Project: `clbfsrjkfntohjwtazuh`
- Edge Function: `council`
- Existing Auth and `council` tables are preserved.
- Existing response constraints already permit `gemini`, `openrouter`, and `coordinator`.
- JWT verification remains enabled.

The Edge Function source is in `supabase/functions/council/index.ts`. Deploy only after reviewing the change and confirming the required secrets are configured. The app uses the public Supabase publishable key; provider secrets stay server-side.

## Build

```bash
npm install
npm run build
```

Android and Windows builds are available through the GitHub Actions workflow in `.github/workflows/build-apps.yml`. The Android output is a debug APK; Windows output is an x64 NSIS installer.

## UI assets

- `public/images/thor-background.jpg` — user-supplied green Thor background.
- `public/images/thor-logo.webp` — user-supplied yellow/orange Thor portrait logo.

No replacement or stock imagery is used.
