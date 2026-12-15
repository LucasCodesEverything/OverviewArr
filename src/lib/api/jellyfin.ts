import { joinUrl, request } from '../http';
import { isDemo, type Service } from '../types';
import { demo } from '../demo';

export interface JfItem {
  Id: string;
  Name: string;
  Type: string;
  SeriesName?: string;
  SeriesId?: string;
  ParentIndexNumber?: number;
  IndexNumber?: number;
  RunTimeTicks?: number;
  ProductionYear?: number;
  UserData?: { PlaybackPositionTicks?: number; PlayedPercentage?: number };
  ImageTags?: Record<string, string>;
  DateCreated?: string;
}

export interface JfSession {
  Id: string;
  UserName?: string;
  Client?: string;
  DeviceName?: string;
  RemoteEndPoint?: string;
  NowPlayingItem?: JfItem;
  PlayState?: { PositionTicks?: number; IsPaused?: boolean; PlayMethod?: string };
  TranscodingInfo?: { VideoCodec?: string; AudioCodec?: string; Bitrate?: number; IsVideoDirect?: boolean };
}

export interface JfUser {
  Id: string;
  Name: string;
  LastActivityDate?: string;
  Policy?: { IsAdministrator?: boolean; IsDisabled?: boolean };
}

export interface JfLibrary {
  Name: string;
  CollectionType?: string;
  ItemId: string;
  Locations: string[];
}

export interface JfSystemInfo {
  ServerName: string;
  Version: string;
  OperatingSystem?: string;
  HasUpdateAvailable?: boolean;
}

export function jellyfin(s: Service) {
  const headers = {
    'X-Emby-Token': s.apiKey ?? '',
    Authorization: `MediaBrowser Client="OverviewArr", Device="Phone", DeviceId="overviewarr", Version="1.0.0", Token="${s.apiKey ?? ''}"`,
    Accept: 'application/json',
  };
  const get = <T,>(path: string) => request<T>(joinUrl(s.url, path), { headers });
  const post = <T,>(path: string, body?: unknown) =>
    request<T>(joinUrl(s.url, path), {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });

  let userIdPromise: Promise<string | undefined> | undefined;
  const userId = () => {
    userIdPromise ??= api.users().then((u) => (u.find((x) => x.Policy?.IsAdministrator) ?? u[0])?.Id);
    return userIdPromise;
  };

  const api = {
    imageUrl(item: JfItem, kind: 'Primary' | 'Backdrop' = 'Primary', height = 360) {
      if (isDemo(s)) return undefined;
      const id = kind === 'Primary' && item.Type === 'Episode' && item.SeriesId ? item.SeriesId : item.Id;
      return joinUrl(s.url, `Items/${id}/Images/${kind}?fillHeight=${height}&quality=85&api_key=${s.apiKey}`);
    },
    imageHeaders: headers,
    async systemInfo(): Promise<JfSystemInfo> {
      if (isDemo(s)) return demo.jellyfin.system;
      return get('System/Info');
    },
    async users(): Promise<JfUser[]> {
      if (isDemo(s)) return demo.jellyfin.users;
      return get('Users');
    },
    async sessions(): Promise<JfSession[]> {
      if (isDemo(s)) return demo.jellyfin.sessions;
      const all = await get<JfSession[]>('Sessions?activeWithinSeconds=960');
      return all.filter((x) => x.NowPlayingItem);
    },
    async libraries(): Promise<JfLibrary[]> {
      if (isDemo(s)) return demo.jellyfin.libraries;
      return get('Library/VirtualFolders');
    },
    async counts(): Promise<Record<string, number>> {
      if (isDemo(s)) return demo.jellyfin.counts;
      return get('Items/Counts');
    },
    async resume(limit = 12): Promise<JfItem[]> {
      if (isDemo(s)) return demo.jellyfin.resume;
      const uid = await userId();
      const fields = 'Fields=PrimaryImageAspectRatio&EnableImageTypes=Primary';
      try {
        return (await get<{ Items: JfItem[] }>(`UserItems/Resume?userId=${uid}&Limit=${limit}&${fields}`)).Items;
      } catch {
        return (await get<{ Items: JfItem[] }>(`Users/${uid}/Items/Resume?Limit=${limit}&${fields}`)).Items;
      }
    },
    async latest(limit = 16): Promise<JfItem[]> {
      if (isDemo(s)) return demo.jellyfin.latest;
      const uid = await userId();
      try {
        return await get<JfItem[]>(`Items/Latest?userId=${uid}&Limit=${limit}&Fields=DateCreated`);
      } catch {
        return get<JfItem[]>(`Users/${uid}/Items/Latest?Limit=${limit}&Fields=DateCreated`);
      }
    },
    async stopSession(id: string) {
      if (isDemo(s)) return;
      await post(`Sessions/${id}/Playing/Stop`);
    },
    async togglePause(id: string) {
      if (isDemo(s)) return;
      await post(`Sessions/${id}/Playing/PlayPause`);
    },
    async message(id: string, text: string) {
      if (isDemo(s)) return;
      await post(`Sessions/${id}/Message`, { Header: 'OverviewArr', Text: text, TimeoutMs: 8000 });
    },
    async scanLibraries() {
      if (isDemo(s)) return;
      await post('Library/Refresh');
    },
    async test() {
      const info = await api.systemInfo();
      return `${info.ServerName} · Jellyfin ${info.Version}`;
    },
  };
  return api;
}
