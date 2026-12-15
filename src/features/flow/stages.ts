import type { ArrQueueItem } from '../../lib/api/arr';
import { isPostProcessing } from '../../lib/api/nzbget';
import type { IconName } from '../../components/ui';
import type { Service, ServiceType } from '../../lib/types';
import type { StackSnapshot } from '../dashboard/useStack';

export type StageKey = 'requested' | 'queued' | 'downloading' | 'processing' | 'importing' | 'library';

export interface FlowItem {
  id: string;
  title: string;
  detail?: string;
  progress?: number; // 0-100
  service: Service;
  problem?: string;
}

export interface Stage {
  key: StageKey;
  title: string;
  caption: string;
  icon: IconName;
  types: ServiceType[];
  items: FlowItem[];
}

export const STAGE_DEFS: Omit<Stage, 'items'>[] = [
  { key: 'requested', title: 'Requested', caption: 'Asked for in Jellyseerr', icon: 'hand-left-outline', types: ['seerr'] },
  { key: 'queued', title: 'Grabbed & queued', caption: 'Sonarr/Radarr sent it to the downloader', icon: 'albums-outline', types: ['sonarr', 'radarr', 'nzbget'] },
  { key: 'downloading', title: 'Downloading', caption: 'Pulling articles from Usenet', icon: 'cloud-download-outline', types: ['nzbget'] },
  { key: 'processing', title: 'Unpacking', caption: 'Verify, repair and unpack', icon: 'construct-outline', types: ['nzbget'] },
  { key: 'importing', title: 'Importing', caption: 'Sonarr/Radarr move it into the library', icon: 'folder-open-outline', types: ['sonarr', 'radarr'] },
  { key: 'library', title: 'Ready to watch', caption: 'Added to Jellyfin in the last 2 days', icon: 'play-circle-outline', types: ['jellyfin'] },
];

const norm = (s: string) => s.toLowerCase().replace(/\.nzb$/, '').replace(/[^a-z0-9]+/g, '');

export function queueLabel(q: ArrQueueItem) {
  const st = q.trackedDownloadState;
  if (st === 'importPending') return 'Waiting to import';
  if (st === 'importing') return 'Importing';
  if (st === 'imported') return 'Imported';
  if (st === 'failedPending' || st === 'failed') return 'Failed';
  if (q.status === 'queued' || q.status === 'delay') return 'Queued';
  if (q.status === 'paused') return 'Paused';
  return q.sizeleft && q.size ? `Downloading · ${Math.round((1 - q.sizeleft / q.size) * 100)}%` : 'Downloading';
}

function friendly(q?: ArrQueueItem) {
  if (!q) return undefined;
  if (q.series) {
    const ep = q.episode ? ` S${String(q.episode.seasonNumber).padStart(2, '0')}E${String(q.episode.episodeNumber).padStart(2, '0')}` : '';
    return `${q.series.title}${ep}`;
  }
  if (q.movie) return `${q.movie.title}${q.movie.year ? ` (${q.movie.year})` : ''}`;
  return undefined;
}

/** Sorts everything the stack is doing into the stages of the flow chart. */
export function buildStages(snap: StackSnapshot): Stage[] {
  const by: Record<StageKey, FlowItem[]> = { requested: [], queued: [], downloading: [], processing: [], importing: [], library: [] };

  // Jellyseerr's own "available" flag can lag behind, so also drop requests that
  // Sonarr/Radarr already have on disk and aren't still downloading.
  const queuedTitles = new Set(snap.arrQueue.map((q) => (q.item.series?.title ?? q.item.movie?.title ?? '').toLowerCase()));
  const doneMovies = new Set<number>();
  const doneSeries = new Set<number>();
  for (const { item: m } of snap.arrLibrary) {
    const busy = queuedTitles.has(m.title.toLowerCase());
    if (m.tmdbId && m.hasFile && !busy) doneMovies.add(m.tmdbId);
    if (m.tvdbId && m.statistics && m.statistics.episodeFileCount > 0 && !busy) doneSeries.add(m.tvdbId);
  }

  // Requests still on their way.
  for (const { item: r, service } of snap.seerrRequests) {
    if (r.status === 3 || r.media.status === 4 || r.media.status === 5) continue;
    if (r.media.mediaType === 'movie' && doneMovies.has(r.media.tmdbId)) continue;
    if (r.media.mediaType === 'tv' && r.media.tvdbId && doneSeries.has(r.media.tvdbId)) continue;
    by.requested.push({
      id: `${service.id}:${r.id}`,
      title: r.title ?? `${r.type === 'tv' ? 'Series' : 'Movie'} #${r.media.tmdbId}`,
      detail: r.status === 1 ? `Waiting for approval · ${r.requestedBy?.displayName ?? ''}` : `Approved · ${r.requestedBy?.displayName ?? ''}`,
      service,
    });
  }

  // Arr queue entries, keyed by release name so NZBGet rows can borrow their friendly title.
  const arrByName = new Map<string, { q: ArrQueueItem; service: Service }>();
  for (const { item: q, service } of snap.arrQueue) arrByName.set(norm(q.title), { q, service });
  const claimed = new Set<string>();

  for (const { item: g, service } of snap.nzbQueue) {
    const match = arrByName.get(norm(g.NZBName));
    if (match) claimed.add(norm(g.NZBName));
    const progress = g.FileSizeMB ? (g.DownloadedSizeMB / g.FileSizeMB) * 100 : 0;
    const item: FlowItem = {
      id: `${service.id}:${g.NZBID}`,
      title: friendly(match?.q) ?? g.NZBName,
      detail: `${g.Category || 'No category'} · ${Math.round(g.FileSizeMB / 1024 * 10) / 10} GB${match ? ` · via ${match.service.name}` : ''}`,
      progress,
      service,
    };
    if (isPostProcessing(g.Status)) by.processing.push({ ...item, detail: `${g.Status.replace(/_/g, ' ').toLowerCase()} · ${item.detail}` });
    else if (g.Status === 'DOWNLOADING' || g.Status === 'FETCHING') by.downloading.push(item);
    else by.queued.push({ ...item, detail: `${g.Status === 'PAUSED' ? 'Paused' : 'Queued'} · ${item.detail}` });
  }

  for (const [key, { q, service }] of arrByName) {
    const problem =
      q.trackedDownloadStatus === 'warning' || q.trackedDownloadStatus === 'error'
        ? q.statusMessages?.flatMap((m) => m.messages)[0] ?? 'Needs attention'
        : undefined;
    const st = q.trackedDownloadState;
    const item: FlowItem = {
      id: `${service.id}:${q.id}`,
      title: friendly(q) ?? q.title,
      detail: `${queueLabel(q)} · ${q.downloadClient ?? service.name}`,
      progress: q.size ? (1 - q.sizeleft / q.size) * 100 : undefined,
      service,
      problem,
    };
    if (st === 'importPending' || st === 'importing') by.importing.push(item);
    else if (claimed.has(key)) continue; // already shown via NZBGet
    else if (q.status === 'downloading') by.downloading.push(item);
    else by.queued.push(item);
  }

  const cutoff = Date.now() - 2 * 86400_000;
  for (const { item: i, service } of snap.latest) {
    if (!i.DateCreated || +new Date(i.DateCreated) < cutoff) continue;
    by.library.push({
      id: `${service.id}:${i.Id}`,
      title: i.SeriesName ?? i.Name,
      detail: i.Type === 'Series' ? 'New episodes' : i.ProductionYear ? String(i.ProductionYear) : i.Type,
      service,
    });
  }

  return STAGE_DEFS.map((d) => ({ ...d, items: by[d.key] }));
}
