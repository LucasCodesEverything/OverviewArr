import { joinUrl, request } from '../http';
import { isDemo, type Service } from '../types';
import { demo } from '../demo';

export interface ArrImage {
  coverType: string;
  url?: string;
  remoteUrl?: string;
}

export interface ArrQueueItem {
  id: number;
  title: string;
  status: string;
  trackedDownloadState?: string; // downloading | importPending | importing | imported | failedPending | failed | ignored
  trackedDownloadStatus?: string; // ok | warning | error
  statusMessages?: { title: string; messages: string[] }[];
  size: number;
  sizeleft: number;
  timeleft?: string;
  downloadClient?: string;
  downloadId?: string;
  protocol?: string;
  series?: { title: string; images?: ArrImage[] };
  episode?: { seasonNumber: number; episodeNumber: number; title: string };
  movie?: { title: string; year?: number; images?: ArrImage[] };
}

export interface ArrCalendarItem {
  id: number;
  title: string;
  airDateUtc?: string; // sonarr
  inCinemas?: string; // radarr
  digitalRelease?: string;
  physicalRelease?: string;
  hasFile: boolean;
  seasonNumber?: number;
  episodeNumber?: number;
  series?: { title: string; images?: ArrImage[] };
  images?: ArrImage[];
  year?: number;
}

export interface ArrMedia {
  id: number;
  title: string;
  year?: number;
  monitored: boolean;
  status?: string;
  images?: ArrImage[];
  hasFile?: boolean; // radarr
  sizeOnDisk?: number;
  statistics?: { episodeFileCount: number; episodeCount: number; sizeOnDisk: number; percentOfEpisodes: number };
  tvdbId?: number;
  tmdbId?: number;
  overview?: string;
  added?: string;
}

export interface ArrHealth {
  source: string;
  type: 'ok' | 'notice' | 'warning' | 'error';
  message: string;
}

export interface ArrHistoryItem {
  id: number;
  eventType: string;
  date: string;
  sourceTitle: string;
  series?: { title: string };
  movie?: { title: string };
}

export interface ArrStatus {
  appName?: string;
  version: string;
  osName?: string;
}

export function arr(s: Service) {
  const isSonarr = s.type === 'sonarr';
  const headers = { 'X-Api-Key': s.apiKey ?? '', Accept: 'application/json' };
  const get = <T,>(path: string) => request<T>(joinUrl(s.url, `api/v3/${path}`), { headers });
  const send = <T,>(method: string, path: string, body?: unknown) =>
    request<T>(joinUrl(s.url, `api/v3/${path}`), {
      method,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  const d = () => (isSonarr ? demo.sonarr : demo.radarr);

  const api = {
    isSonarr,
    poster(images?: ArrImage[]) {
      const p = images?.find((i) => i.coverType === 'poster');
      if (!p) return undefined;
      if (p.remoteUrl) return p.remoteUrl;
      if (p.url && !isDemo(s)) return joinUrl(s.url, `${p.url}${p.url.includes('?') ? '&' : '?'}apikey=${s.apiKey}`);
      return undefined;
    },
    async status(): Promise<ArrStatus> {
      if (isDemo(s)) return d().status;
      return get('system/status');
    },
    async health(): Promise<ArrHealth[]> {
      if (isDemo(s)) return d().health;
      return get('health');
    },
    async queue(): Promise<ArrQueueItem[]> {
      if (isDemo(s)) return d().queue;
      const inc = isSonarr ? 'includeSeries=true&includeEpisode=true' : 'includeMovie=true';
      return (await get<{ records: ArrQueueItem[] }>(`queue?pageSize=100&${inc}`)).records;
    },
    async calendar(start: Date, end: Date): Promise<ArrCalendarItem[]> {
      if (isDemo(s)) return d().calendar;
      const inc = isSonarr ? '&includeSeries=true' : '';
      return get(`calendar?start=${start.toISOString()}&end=${end.toISOString()}&unmonitored=false${inc}`);
    },
    async library(): Promise<ArrMedia[]> {
      if (isDemo(s)) return d().library;
      return get(isSonarr ? 'series' : 'movie');
    },
    async history(): Promise<ArrHistoryItem[]> {
      if (isDemo(s)) return d().history;
      const inc = isSonarr ? '&includeSeries=true' : '&includeMovie=true';
      return (
        await get<{ records: ArrHistoryItem[] }>(`history?pageSize=40&sortKey=date&sortDirection=descending${inc}`)
      ).records;
    },
    async lookup(term: string): Promise<ArrMedia[]> {
      if (isDemo(s)) return d().library.filter((m) => m.title.toLowerCase().includes(term.toLowerCase()));
      return get(`${isSonarr ? 'series' : 'movie'}/lookup?term=${encodeURIComponent(term)}`);
    },
    async add(media: ArrMedia) {
      if (isDemo(s)) return;
      const [profiles, roots] = await Promise.all([
        get<{ id: number }[]>('qualityprofile'),
        get<{ path: string }[]>('rootfolder'),
      ]);
      if (!profiles.length || !roots.length) throw new Error('Set up a quality profile and root folder first');
      const body = {
        ...media,
        qualityProfileId: profiles[0].id,
        rootFolderPath: roots[0].path,
        monitored: true,
        ...(isSonarr
          ? { seasonFolder: true, languageProfileId: 1, addOptions: { searchForMissingEpisodes: true } }
          : { minimumAvailability: 'released', addOptions: { searchForMovie: true } }),
      };
      await send('POST', isSonarr ? 'series' : 'movie', body);
    },
    async removeFromQueue(id: number, blocklist = false) {
      if (isDemo(s)) return;
      await send('DELETE', `queue/${id}?removeFromClient=true&blocklist=${blocklist}`);
    },
    async command(name: string, extra: Record<string, unknown> = {}) {
      if (isDemo(s)) return;
      await send('POST', 'command', { name, ...extra });
    },
    async test() {
      const st = await api.status();
      return `${st.appName ?? (isSonarr ? 'Sonarr' : 'Radarr')} ${st.version}`;
    },
  };
  return api;
}
