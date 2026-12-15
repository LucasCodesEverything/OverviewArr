/* Sample data served when a service's URL is demo:// — lets you try the app without a server. */
import type { JfItem, JfLibrary, JfSession, JfSystemInfo, JfUser } from './api/jellyfin';
import type { NzbConfigEntry, NzbGroup, NzbHistory, NzbLog, NzbStatus } from './api/nzbget';
import type { ArrCalendarItem, ArrHealth, ArrHistoryItem, ArrMedia, ArrQueueItem, ArrStatus } from './api/arr';
import type { SeerrCount, SeerrRequest } from './api/seerr';

const now = Date.now();
const iso = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();
const MIN = 10_000_000 * 60; // ticks per minute

const resume: JfItem[] = [
  { Id: 'r1', Name: 'The Lantern Keeper', Type: 'Episode', SeriesName: 'Harbour Lights', SeriesId: 's1', ParentIndexNumber: 1, IndexNumber: 3, RunTimeTicks: 48 * MIN, UserData: { PlaybackPositionTicks: 31 * MIN, PlayedPercentage: 64 } },
  { Id: 'r2', Name: 'Glass Orbit', Type: 'Movie', ProductionYear: 2025, RunTimeTicks: 128 * MIN, UserData: { PlaybackPositionTicks: 20 * MIN, PlayedPercentage: 16 } },
  { Id: 'r3', Name: 'North Wind', Type: 'Episode', SeriesName: 'Copper Valley', SeriesId: 's2', ParentIndexNumber: 2, IndexNumber: 6, RunTimeTicks: 52 * MIN, UserData: { PlaybackPositionTicks: 14 * MIN, PlayedPercentage: 27 } },
  { Id: 'r4', Name: 'Midnight Signal', Type: 'Movie', ProductionYear: 2024, RunTimeTicks: 104 * MIN, UserData: { PlaybackPositionTicks: 90 * MIN, PlayedPercentage: 87 } },
];

const latest: JfItem[] = [
  { Id: 'l1', Name: 'Harbour Lights', Type: 'Series', DateCreated: iso(-3) },
  { Id: 'l2', Name: 'The Quiet Tide', Type: 'Movie', ProductionYear: 2026, DateCreated: iso(-9) },
  { Id: 'l3', Name: 'Paper Planets', Type: 'Movie', ProductionYear: 2025, DateCreated: iso(-30) },
  { Id: 'l4', Name: 'Copper Valley', Type: 'Series', DateCreated: iso(-50) },
  { Id: 'l5', Name: 'Saltwater Kings', Type: 'Series', DateCreated: iso(-70) },
];

const sessions: JfSession[] = [
  {
    Id: 'sess1',
    UserName: 'lucas',
    Client: 'Jellyfin iOS',
    DeviceName: 'iPhone',
    NowPlayingItem: resume[0],
    PlayState: { PositionTicks: 31 * MIN, IsPaused: false, PlayMethod: 'DirectPlay' },
  },
  {
    Id: 'sess2',
    UserName: 'guest',
    Client: 'Jellyfin Web',
    DeviceName: 'Living room TV',
    NowPlayingItem: resume[1],
    PlayState: { PositionTicks: 20 * MIN, IsPaused: true, PlayMethod: 'Transcode' },
    TranscodingInfo: { VideoCodec: 'h264', AudioCodec: 'aac', Bitrate: 8_000_000 },
  },
];

const users: JfUser[] = [
  { Id: 'u1', Name: 'lucas', LastActivityDate: iso(-0.1), Policy: { IsAdministrator: true } },
  { Id: 'u2', Name: 'guest', LastActivityDate: iso(-0.3) },
  { Id: 'u3', Name: 'kids', LastActivityDate: iso(-48) },
];

const libraries: JfLibrary[] = [
  { Name: 'Movies', CollectionType: 'movies', ItemId: 'lib1', Locations: ['/media/movies'] },
  { Name: 'Shows', CollectionType: 'tvshows', ItemId: 'lib2', Locations: ['/media/shows'] },
  { Name: 'Music', CollectionType: 'music', ItemId: 'lib3', Locations: ['/media/music'] },
];

const system: JfSystemInfo = { ServerName: 'homelab', Version: '10.11.2', OperatingSystem: 'Linux' };

// NZBGet: the queue "downloads" over time so the flow chart moves.
let paused = false;
const deleted = new Set<number>();
const pausedIds = new Set<number>();
const started = Date.now();
const baseQueue = [
  { NZBID: 101, NZBName: 'Harbour.Lights.S01E04.1080p.WEB.h264', Category: 'Series', FileSizeMB: 2400 },
  { NZBID: 102, NZBName: 'The.Quiet.Tide.2026.2160p.WEB-DL', Category: 'Movies', FileSizeMB: 14800 },
  { NZBID: 103, NZBName: 'Copper.Valley.S02E07.720p.HDTV', Category: 'Series', FileSizeMB: 900 },
];

function demoQueue(): NzbGroup[] {
  const elapsed = paused ? 0 : (Date.now() - started) / 1000;
  return baseQueue
    .filter((g) => !deleted.has(g.NZBID))
    .map((g, i) => {
      const done = Math.min(g.FileSizeMB, i === 0 ? 1500 + elapsed * 12 : i === 1 ? 3100 + elapsed * 4 : 0);
      const remaining = g.FileSizeMB - done;
      const isPaused = paused || pausedIds.has(g.NZBID);
      const Status = remaining <= 0 ? 'UNPACKING' : isPaused ? 'PAUSED' : i < 2 ? 'DOWNLOADING' : 'QUEUED';
      return {
        ...g,
        Status,
        DownloadedSizeMB: Math.round(done),
        RemainingSizeMB: Math.round(Math.max(0, remaining)),
        MaxPriority: 0,
        ActiveDownloads: Status === 'DOWNLOADING' ? 4 : 0,
      };
    });
}

const history: NzbHistory[] = [
  { NZBID: 90, Name: 'Saltwater.Kings.S03E01.1080p.WEB', Status: 'SUCCESS/ALL', Category: 'Series', FileSizeMB: 2100, HistoryTime: now / 1000 - 3600, Kind: 'NZB' },
  { NZBID: 91, Name: 'Paper.Planets.2025.1080p.BluRay', Status: 'SUCCESS/ALL', Category: 'Movies', FileSizeMB: 9800, HistoryTime: now / 1000 - 7200, Kind: 'NZB' },
  { NZBID: 92, Name: 'Copper.Valley.S02E06.720p.HDTV', Status: 'FAILURE/PAR', Category: 'Series', FileSizeMB: 880, HistoryTime: now / 1000 - 86400, Kind: 'NZB' },
];

const config: NzbConfigEntry[] = [
  { Name: 'MainDir', Value: '/downloads' },
  { Name: 'Category1.Name', Value: 'Movies' },
  { Name: 'Category1.DestDir', Value: '${MainDir}/Movies' },
  { Name: 'Category2.Name', Value: 'Series' },
  { Name: 'Category2.DestDir', Value: '${MainDir}/Shows' },
  { Name: 'Category3.Name', Value: 'Music' },
  { Name: 'Category3.DestDir', Value: '' },
  { Name: 'Server1.Name', Value: 'Primary' },
  { Name: 'Server1.Host', Value: 'news.example.net' },
  { Name: 'Server1.Port', Value: '563' },
  { Name: 'Server1.Encryption', Value: 'yes' },
  { Name: 'Server1.Connections', Value: '30' },
  { Name: 'Server1.Active', Value: 'yes' },
  { Name: 'Feed1.Name', Value: 'Indexer RSS' },
  { Name: 'Feed1.URL', Value: 'https://indexer.example/rss' },
  { Name: 'Feed1.Interval', Value: '15' },
  { Name: 'DownloadRate', Value: '0' },
  { Name: 'ArticleCache', Value: '500' },
];

const log: NzbLog[] = [
  { ID: 3, Kind: 'INFO', Time: now / 1000 - 60, Text: 'Downloading Harbour.Lights.S01E04.1080p.WEB.h264' },
  { ID: 2, Kind: 'WARNING', Time: now / 1000 - 3000, Text: 'news.example.net: article not found, trying next server' },
  { ID: 1, Kind: 'ERROR', Time: now / 1000 - 86000, Text: 'Copper.Valley.S02E06: par repair failed' },
];


const sonarrQueue: ArrQueueItem[] = [
  { id: 1, title: 'Harbour.Lights.S01E04.1080p.WEB.h264', status: 'downloading', trackedDownloadState: 'downloading', trackedDownloadStatus: 'ok', size: 2400e6, sizeleft: 900e6, timeleft: '00:02:10', downloadClient: 'NZBGet', protocol: 'usenet', series: { title: 'Harbour Lights' }, episode: { seasonNumber: 1, episodeNumber: 4, title: 'Undertow' } },
  { id: 2, title: 'Copper.Valley.S02E07.720p.HDTV', status: 'queued', trackedDownloadState: 'downloading', trackedDownloadStatus: 'ok', size: 900e6, sizeleft: 900e6, downloadClient: 'NZBGet', protocol: 'usenet', series: { title: 'Copper Valley' }, episode: { seasonNumber: 2, episodeNumber: 7, title: 'Ridge Line' } },
  { id: 3, title: 'Saltwater.Kings.S03E02.1080p.WEB', status: 'completed', trackedDownloadState: 'importPending', trackedDownloadStatus: 'ok', size: 2000e6, sizeleft: 0, downloadClient: 'NZBGet', protocol: 'usenet', series: { title: 'Saltwater Kings' }, episode: { seasonNumber: 3, episodeNumber: 2, title: 'Rope and Reef' } },
];

const radarrQueue: ArrQueueItem[] = [
  { id: 11, title: 'The.Quiet.Tide.2026.2160p.WEB-DL', status: 'downloading', trackedDownloadState: 'downloading', trackedDownloadStatus: 'ok', size: 14800e6, sizeleft: 11000e6, timeleft: '00:24:00', downloadClient: 'NZBGet', protocol: 'usenet', movie: { title: 'The Quiet Tide', year: 2026 } },
];

const day = (d: number, h = 20) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  x.setHours(h, 0, 0, 0);
  return x.toISOString();
};

const sonarrCal: ArrCalendarItem[] = [
  { id: 1, title: 'Undertow', airDateUtc: day(0, 21), hasFile: false, seasonNumber: 1, episodeNumber: 4, series: { title: 'Harbour Lights' } },
  { id: 2, title: 'Ridge Line', airDateUtc: day(1, 20), hasFile: false, seasonNumber: 2, episodeNumber: 7, series: { title: 'Copper Valley' } },
  { id: 3, title: 'Low Water', airDateUtc: day(3, 22), hasFile: false, seasonNumber: 3, episodeNumber: 3, series: { title: 'Saltwater Kings' } },
  { id: 4, title: 'The Keeper', airDateUtc: day(-1, 21), hasFile: true, seasonNumber: 1, episodeNumber: 3, series: { title: 'Harbour Lights' } },
];
const radarrCal: ArrCalendarItem[] = [
  { id: 21, title: 'Ember Season', digitalRelease: day(2, 8), hasFile: false, year: 2026 },
  { id: 22, title: 'The Quiet Tide', digitalRelease: day(-2, 8), hasFile: false, year: 2026 },
];

const sonarrLib: ArrMedia[] = [
  { id: 1, title: 'Harbour Lights', year: 2026, monitored: true, status: 'continuing', statistics: { episodeFileCount: 3, episodeCount: 8, sizeOnDisk: 7.2e9, percentOfEpisodes: 37.5 } },
  { id: 2, title: 'Copper Valley', year: 2024, monitored: true, status: 'continuing', statistics: { episodeFileCount: 15, episodeCount: 18, sizeOnDisk: 13e9, percentOfEpisodes: 83 } },
  { id: 3, title: 'Saltwater Kings', year: 2022, monitored: true, status: 'continuing', statistics: { episodeFileCount: 21, episodeCount: 22, sizeOnDisk: 44e9, percentOfEpisodes: 95 } },
  { id: 4, title: 'Fable Street', year: 2019, monitored: false, status: 'ended', tvdbId: 55, statistics: { episodeFileCount: 30, episodeCount: 30, sizeOnDisk: 61e9, percentOfEpisodes: 100 } },
];
const radarrLib: ArrMedia[] = [
  { id: 1, title: 'The Quiet Tide', year: 2026, monitored: true, hasFile: false, tmdbId: 3 },
  { id: 2, title: 'Paper Planets', year: 2025, monitored: true, hasFile: true, sizeOnDisk: 9.8e9, tmdbId: 4 },
  { id: 3, title: 'Glass Orbit', year: 2025, monitored: true, hasFile: true, sizeOnDisk: 12e9 },
  { id: 4, title: 'Ember Season', year: 2026, monitored: true, hasFile: false },
];

const sonarrHealth: ArrHealth[] = [
  { source: 'IndexerStatusCheck', type: 'warning', message: 'Indexers unavailable due to failures for more than 6 hours: NZBIndex' },
];
const hist = (t: string, ev: string, h: number, series?: string, movie?: string): ArrHistoryItem => ({
  id: Math.round(Math.random() * 1e6),
  eventType: ev,
  date: iso(-h),
  sourceTitle: t,
  series: series ? { title: series } : undefined,
  movie: movie ? { title: movie } : undefined,
});

const seerrRequests: SeerrRequest[] = [
  { id: 1, status: 1, type: 'movie', createdAt: iso(-2), requestedBy: { displayName: 'guest' }, media: { tmdbId: 1, mediaType: 'movie', status: 2 }, title: 'Ember Season' },
  { id: 2, status: 2, type: 'tv', createdAt: iso(-5), requestedBy: { displayName: 'lucas' }, media: { tmdbId: 2, mediaType: 'tv', status: 3 }, title: 'Harbour Lights' },
  { id: 3, status: 2, type: 'movie', createdAt: iso(-26), requestedBy: { displayName: 'kids' }, media: { tmdbId: 3, mediaType: 'movie', status: 3 }, title: 'The Quiet Tide' },
  { id: 4, status: 2, type: 'movie', createdAt: iso(-80), requestedBy: { displayName: 'lucas' }, media: { tmdbId: 4, mediaType: 'movie', status: 3 }, title: 'Paper Planets' },
  { id: 5, status: 2, type: 'tv', createdAt: iso(-200), requestedBy: { displayName: 'guest' }, media: { tmdbId: 5, tvdbId: 55, mediaType: 'tv', status: 4 }, title: 'Fable Street' },
];

export const demo = {
  jellyfin: { resume, latest, sessions, users, libraries, system, counts: { MovieCount: 412, SeriesCount: 86, EpisodeCount: 3120, SongCount: 2210 } },
  nzbget: {
    status(): NzbStatus {
      const q = demoQueue();
      const downloading = q.some((g) => g.Status === 'DOWNLOADING');
      return {
        DownloadRate: downloading ? 16.4 * 1024 * 1024 : 0,
        RemainingSizeMB: q.reduce((a, g) => a + g.RemainingSizeMB, 0),
        DownloadedSizeMB: 0,
        DownloadPaused: paused,
        DownloadLimit: 0,
        FreeDiskSpaceMB: 1.81 * 1024 * 1024,
        ThreadCount: 12,
        UpTimeSec: 86400 * 3 + 3600 * 4,
        ServerStandBy: !downloading,
        PostJobCount: q.filter((g) => g.Status === 'UNPACKING').length,
      };
    },
    queue: demoQueue,
    history,
    config,
    log,
    setPaused(p: boolean) {
      paused = p;
    },
    edit(cmd: string, ids: number[]) {
      for (const id of ids) {
        if (cmd === 'GroupDelete' || cmd === 'GroupFinalDelete') deleted.add(id);
        if (cmd === 'GroupPause') pausedIds.add(id);
        if (cmd === 'GroupResume') pausedIds.delete(id);
      }
    },
  },
  sonarr: {
    status: { appName: 'Sonarr', version: '4.0.16' } as ArrStatus,
    health: sonarrHealth,
    queue: sonarrQueue,
    calendar: sonarrCal,
    library: sonarrLib,
    history: [
      hist('Saltwater.Kings.S03E01.1080p.WEB', 'downloadFolderImported', 1, 'Saltwater Kings'),
      hist('Harbour.Lights.S01E04.1080p.WEB.h264', 'grabbed', 0.2, 'Harbour Lights'),
    ],
  },
  radarr: {
    status: { appName: 'Radarr', version: '5.26.2' } as ArrStatus,
    health: [] as ArrHealth[],
    queue: radarrQueue,
    calendar: radarrCal,
    library: radarrLib,
    history: [
      hist('Paper.Planets.2025.1080p.BluRay', 'downloadFolderImported', 2, undefined, 'Paper Planets'),
      hist('The.Quiet.Tide.2026.2160p.WEB-DL', 'grabbed', 0.5, undefined, 'The Quiet Tide'),
    ],
  },
  seerr: {
    count: { total: 4, pending: 1, approved: 3, declined: 0, processing: 2, available: 1 } as SeerrCount,
    requests: seerrRequests,
  },
};
