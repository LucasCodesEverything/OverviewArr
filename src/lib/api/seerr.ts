import { joinUrl, request } from '../http';
import { isDemo, type Service } from '../types';
import { demo } from '../demo';

export interface SeerrCount {
  total: number;
  pending: number;
  approved: number;
  declined: number;
  processing: number;
  available: number;
}

export interface SeerrRequest {
  id: number;
  status: number; // 1 pending, 2 approved, 3 declined
  type: 'movie' | 'tv';
  createdAt: string;
  requestedBy?: { displayName?: string };
  media: { tmdbId: number; tvdbId?: number; mediaType: 'movie' | 'tv'; status: number }; // media.status 4 partly, 5 fully available
  title?: string;
  posterPath?: string;
}

export const SEERR_STATUS: Record<number, string> = { 1: 'Pending', 2: 'Approved', 3: 'Declined' };
export const SEERR_MEDIA_STATUS: Record<number, string> = {
  1: 'Unknown',
  2: 'Pending',
  3: 'Processing',
  4: 'Partially available',
  5: 'Available',
};

/** A request still on its way: not declined and its media not (partly) available yet. */
export const isOpenRequest = (r: SeerrRequest) => r.status !== 3 && r.media.status !== 4 && r.media.status !== 5;

// Titles never change, so look each one up once per app session.
const titleCache = new Map<string, { title?: string; posterPath?: string }>();

export function seerr(s: Service) {
  const headers = { 'X-Api-Key': s.apiKey ?? '', Accept: 'application/json' };
  const get = <T,>(path: string) => request<T>(joinUrl(s.url, `api/v1/${path}`), { headers });
  const post = <T,>(path: string) =>
    request<T>(joinUrl(s.url, `api/v1/${path}`), { method: 'POST', headers });

  // Requests don't carry titles; look them up once per tmdb id.
  const withTitles = (list: SeerrRequest[]) =>
    Promise.all(
      list.map(async (r) => {
        const key = `${s.url}|${r.media.mediaType}/${r.media.tmdbId}`;
        let m = titleCache.get(key);
        if (!m) {
          try {
            const res = await get<{ title?: string; name?: string; posterPath?: string }>(
              `${r.media.mediaType}/${r.media.tmdbId}`,
            );
            m = { title: res.title ?? res.name, posterPath: res.posterPath };
            titleCache.set(key, m);
          } catch {
            return r;
          }
        }
        return { ...r, ...m };
      }),
    );

  const api = {
    async count(): Promise<SeerrCount> {
      if (isDemo(s)) return demo.seerr.count;
      return get('request/count');
    },
    async requests(filter: 'all' | 'pending' | 'processing' | 'available' = 'all'): Promise<SeerrRequest[]> {
      if (isDemo(s)) return demo.seerr.requests.filter((r) => filter === 'all' || (filter === 'pending' && r.status === 1));
      const res = await get<{ results: SeerrRequest[] }>(`request?take=30&skip=0&sort=added&filter=${filter}`);
      return withTitles(res.results);
    },
    /** Requests still waiting: pending approval, or approved and not yet available. */
    async open(): Promise<SeerrRequest[]> {
      if (isDemo(s)) return demo.seerr.requests.filter(isOpenRequest);
      const [pending, processing] = await Promise.all(
        (['pending', 'processing'] as const).map((f) =>
          get<{ results: SeerrRequest[] }>(`request?take=50&skip=0&sort=added&filter=${f}`).then((r) => r.results),
        ),
      );
      const byId = new Map([...pending, ...processing].map((r) => [r.id, r]));
      return withTitles([...byId.values()].filter(isOpenRequest));
    },
    poster(path?: string) {
      return path ? `https://image.tmdb.org/t/p/w342${path}` : undefined;
    },
    async approve(id: number) {
      if (isDemo(s)) return;
      await post(`request/${id}/approve`);
    },
    async decline(id: number) {
      if (isDemo(s)) return;
      await post(`request/${id}/decline`);
    },
    async test() {
      const st = await (isDemo(s) ? Promise.resolve({ version: '2.7.0' }) : get<{ version: string }>('status'));
      return `Jellyseerr ${st.version}`;
    },
  };
  return api;
}
