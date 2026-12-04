# THOR AI

Private online-first AI assistant project for Android and Windows.

## Build the apps

The source package is stored as `thor-ai-source.tar.gz.b64` so GitHub Actions can unpack it and build both targets without requiring a local Android or Windows build environment.

1. Open the **Actions** tab in this repository.
2. Select **Build THOR AI Apps**.
3. Choose **Run workflow**.
4. When both jobs finish, open the workflow run and download:
   - `THOR-AI-Android-APK`
   - `THOR-AI-Windows-EXE`

A push to `main` also starts a build automatically. GitHub Actions usage limits apply.

## App setup

- Uses the existing Supabase project for account sign-in and the private `council` Edge Function.
- OpenRouter free-model routing is the default; availability and rate limits depend on the provider.
- Gemini is available only if its server-side secret is configured.
- Provider API keys stay on the server. Never put secret keys in the app or commit them here.
- The Android output is a debug APK for testing, not a Play Store release-signed package.
- The Windows output is an x64 installer.

## Safety and privacy

THOR AI is an educational assistant, not an unrestricted NSFW service. It can discuss difficult and sensitive subjects in an age-appropriate, informative way, but it must not provide instructions that facilitate real-world harm or illegal abuse. Keep this repository private if you want the source to remain private.

Build workflow note: the Android runner installs only platform-tools; the obsolete SDK `tools` package is intentionally excluded.
