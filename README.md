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

For a standalone install build with EAS: `npx eas build -p ios` or `-p android`.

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
