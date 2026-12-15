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
  media: { tmdbId: number; mediaType: 'movie' | 'tv'; status: number }; // media.status 5 = available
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

export function seerr(s: Service) {
  const headers = { 'X-Api-Key': s.apiKey ?? '', Accept: 'application/json' };
  const get = <T,>(path: string) => request<T>(joinUrl(s.url, `api/v1/${path}`), { headers });
  const post = <T,>(path: string) =>
    request<T>(joinUrl(s.url, `api/v1/${path}`), { method: 'POST', headers });

  const api = {
    async count(): Promise<SeerrCount> {
      if (isDemo(s)) return demo.seerr.count;
      return get('request/count');
    },
    async requests(filter: 'all' | 'pending' | 'processing' | 'available' = 'all'): Promise<SeerrRequest[]> {
      if (isDemo(s)) return demo.seerr.requests.filter((r) => filter === 'all' || (filter === 'pending' && r.status === 1));
      const res = await get<{ results: SeerrRequest[] }>(`request?take=30&skip=0&sort=added&filter=${filter}`);
      // Requests don't carry titles; look them up (cached per tmdb id).
      return Promise.all(
        res.results.map(async (r) => {
          try {
            const m = await get<{ title?: string; name?: string; posterPath?: string }>(
              `${r.media.mediaType}/${r.media.tmdbId}`,
            );
            return { ...r, title: m.title ?? m.name, posterPath: m.posterPath };
          } catch {
            return r;
          }
        }),
      );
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
