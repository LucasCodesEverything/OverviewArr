# OverviewArr

Your whole media stack on one phone screen. OverviewArr connects to **Jellyfin, NZBGet, Sonarr, Radarr and Jellyseerr** and shows what's playing, what's downloading, what's coming up, and how each download moves from request to your library.

Free, with no paywall, no account and no tracking. Your keys stay in the phone's secure storage and are only sent to your own servers.

| Dashboard | Download flow | Menu | NZBGet | Jellyfin |
|---|---|---|---|---|
| ![](docs/screenshots/02-dashboard.png) | ![](docs/screenshots/06-flow.png) | ![](docs/screenshots/07-drawer.png) | ![](docs/screenshots/08-nzb-queue.png) | ![](docs/screenshots/10-jellyfin.png) |

## Features

- **Dashboard**: pending requests, streams, queue size and download speed at a glance, plus Continue watching and Recently added from Jellyfin. Tabs for a combined **Library** (with search), **Calendar** (Sonarr + Radarr, next two weeks) and **Activity** (now playing, downloads, recent grabs and imports).
- **Download flow**: a live flow chart of every item moving through the stack: Requested (Jellyseerr) → Grabbed & queued (Sonarr/Radarr) → Downloading (NZBGet) → Unpacking → Importing → Ready to watch (Jellyfin). NZBGet jobs are matched to their Sonarr/Radarr entries so you see "Harbour Lights S01E04" rather than a release name.
- **Jellyfin**: active streams with pause/stop, direct play vs transcode, libraries with counts and a scan button, users, server info.
- **NZBGet**: queue with search, per-item pause/resume/move-to-top/delete, pause all, add an NZB by link, history with a failed filter, categories, messages, health checks, system status, news servers, RSS feeds and speed limits.
- **Sonarr / Radarr**: queue (remove, blocklist), library with missing/complete filters, search-and-add, calendar, history, health, and one-tap tasks (RSS sync, refresh, search missing).
- **Jellyseerr / Overseerr**: pending and all requests, approve or decline.
- **Side menu** with all your services (add as many as you like, including two of the same kind), reorder them, and **arrange the tabs** inside each service.
- Six colour themes, all free.
- **Demo mode**: tap "Try it with demo data" to explore without a server.

## Running it

```bash
npm install
npx expo start        # scan the QR code with Expo Go on your phone
npx expo start --web  # quick look in a browser (demo data only; real servers block browser CORS)
```

## Shipping to your iPhone (TestFlight via GitHub Actions)

`.github/workflows/ios.yml` works like the ADHD routine planner's: every PR and push to `main` builds an unsigned simulator app to prove it compiles, and pushing a `v*` tag archives, signs and uploads to TestFlight. The native `ios/` project is generated on the runner by `expo prebuild` and never committed.

You can **reuse** these secrets from the routine planner, because they belong to your Apple account and not to one app: `APPLE_TEAM_ID`, `DIST_CERT_P12_BASE64`, `DIST_CERT_P12_PASSWORD`, `ASC_KEY_ID`, `ASC_ISSUER_ID` and `ASC_KEY_P8_BASE64`. Copy them into this repo under Settings → Secrets and variables → Actions.

New for OverviewArr:

1. **App ID**: developer.apple.com → Identifiers → **+** → App IDs → App → explicit Bundle ID `com.lucas.overviewarr`. No extra capabilities are needed.
2. **Provisioning profile**: Profiles → **+** → **App Store Connect** → that App ID → your existing distribution certificate → name it e.g. `OverviewArr AppStore` → download, then `base64 -w0 OverviewArr_AppStore.mobileprovision` → secret **`PROFILE_APP_BASE64`**.
3. **App Store Connect app record**: Apps → **+** → New App → iOS, name "OverviewArr", Bundle ID `com.lucas.overviewarr`, any SKU.
4. **Variables** tab: `BUNDLE_ID_BASE` = `com.lucas.overviewarr` (and optionally `BUILD_NUMBER_OFFSET`).

Then ship:

```bash
git tag v1.0.0
git push origin v1.0.0
```

No tag access? Put `[release]` in a commit (or squash-merge PR title) that lands on `main`, or run the workflow manually on `main`: it ships the version in `app.json` and then creates the `v<version>` tag and GitHub release itself. Bump `version` in `app.json` for the next one.

The release job names any missing secret before doing anything. The version comes from the tag and the build number from the run number. The build shows up in TestFlight after processing (5–30 min). The app declares `ITSAppUsesNonExemptEncryption = NO`, so there's no export-compliance question. For another build of the same version, tag `v1.0.0-2`.

Plain `http://` addresses on your LAN are allowed (`NSAllowsLocalNetworking` on iOS, cleartext traffic on Android).

## Code layout

```
src/app/              routes (expo-router): dashboard, flow, settings, service-form, service/[id], service/[id]/[page]
src/components/       shared UI: Header, TabBar, Drawer, Logo, cards, rows, posters
src/features/         dashboard, flow chart, and per-service screens
src/lib/api/          small typed clients for Jellyfin, NZBGet (JSON-RPC), Sonarr/Radarr (v3) and Jellyseerr (v1)
src/lib/demo.ts       sample data served for demo:// services
src/lib/storage.ts    services in AsyncStorage, secrets in SecureStore
```

Checks: `npx tsc --noEmit`.
