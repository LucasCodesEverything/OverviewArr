import { basicAuth, HttpError, joinUrl, request } from '../http';
import { isDemo, type Service } from '../types';
import { demo } from '../demo';

export interface NzbStatus {
  DownloadRate: number; // bytes/s
  RemainingSizeMB: number;
  DownloadedSizeMB: number;
  DownloadPaused: boolean;
  DownloadLimit: number; // bytes/s, 0 = unlimited
  FreeDiskSpaceMB: number;
  ThreadCount: number;
  UpTimeSec: number;
  ServerStandBy: boolean;
  PostJobCount: number;
}

export type NzbGroupStatus =
  | 'QUEUED'
  | 'PAUSED'
  | 'DOWNLOADING'
  | 'FETCHING'
  | 'PP_QUEUED'
  | 'LOADING_PARS'
  | 'VERIFYING_SOURCES'
  | 'REPAIRING'
  | 'VERIFYING_REPAIRED'
  | 'RENAMING'
  | 'UNPACKING'
  | 'MOVING'
  | 'EXECUTING_SCRIPT'
  | 'PP_FINISHED'
  | string;

export interface NzbGroup {
  NZBID: number;
  NZBName: string;
  Status: NzbGroupStatus;
  Category: string;
  FileSizeMB: number;
  RemainingSizeMB: number;
  DownloadedSizeMB: number;
  MaxPriority: number;
  ActiveDownloads: number;
  DownloadTimeSec?: number;
}

export interface NzbHistory {
  NZBID: number;
  Name: string;
  Status: string; // e.g. SUCCESS/ALL, FAILURE/PAR, DELETED/MANUAL
  Category: string;
  FileSizeMB: number;
  HistoryTime: number; // unix seconds
  Kind: string;
}

export interface NzbLog {
  ID: number;
  Kind: 'INFO' | 'WARNING' | 'ERROR' | 'DETAIL' | 'DEBUG';
  Time: number;
  Text: string;
}

export interface NzbConfigEntry {
  Name: string;
  Value: string;
}

export const isPostProcessing = (status: string) =>
  [
    'PP_QUEUED',
    'LOADING_PARS',
    'VERIFYING_SOURCES',
    'REPAIRING',
    'VERIFYING_REPAIRED',
    'RENAMING',
    'UNPACKING',
    'MOVING',
    'EXECUTING_SCRIPT',
    'PP_FINISHED',
  ].includes(status);

/** Groups numbered config keys, e.g. Category1.Name/Category1.DestDir -> [{Name, DestDir}] */
export function configGroup(cfg: NzbConfigEntry[], prefix: string): Record<string, string>[] {
  const out: Record<number, Record<string, string>> = {};
  const re = new RegExp(`^${prefix}(\\d+)\\.(.+)$`, 'i');
  for (const { Name, Value } of cfg) {
    const m = Name.match(re);
    if (!m) continue;
    (out[+m[1]] ??= {})[m[2]] = Value;
  }
  return Object.keys(out)
    .map(Number)
    .sort((a, b) => a - b)
    .map((k) => out[k]);
}

export function nzbget(s: Service) {
  let rpcId = 1;
  async function call<T>(method: string, params: unknown[] = []): Promise<T> {
    const res = await request<{ result: T; error?: { message: string } }>(joinUrl(s.url, 'jsonrpc'), {
      method: 'POST',
      headers: { Authorization: basicAuth(s.username, s.password), 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method, params }),
    });
    if (res?.error) throw new HttpError(res.error.message);
    return res.result;
  }

  const api = {
    async status(): Promise<NzbStatus> {
      if (isDemo(s)) return demo.nzbget.status();
      return call('status');
    },
    async queue(): Promise<NzbGroup[]> {
      if (isDemo(s)) return demo.nzbget.queue();
      return call('listgroups', [0]);
    },
    async history(): Promise<NzbHistory[]> {
      if (isDemo(s)) return demo.nzbget.history;
      return call('history', [false]);
    },
    async config(): Promise<NzbConfigEntry[]> {
      if (isDemo(s)) return demo.nzbget.config;
      return call('config');
    },
    async log(count = 200): Promise<NzbLog[]> {
      if (isDemo(s)) return demo.nzbget.log;
      return call('log', [0, count]);
    },
    async version(): Promise<string> {
      if (isDemo(s)) return '24.5';
      return call('version');
    },
    async pauseAll() {
      if (isDemo(s)) return demo.nzbget.setPaused(true);
      await call('pausedownload');
    },
    async resumeAll() {
      if (isDemo(s)) return demo.nzbget.setPaused(false);
      await call('resumedownload');
    },
    async setRate(kbPerSec: number) {
      if (isDemo(s)) return;
      await call('rate', [kbPerSec]);
    },
    async editQueue(command: string, ids: number[], param = '') {
      if (isDemo(s)) return demo.nzbget.edit(command, ids);
      await call('editqueue', [command, param, ids]);
    },
    async addUrl(url: string, category = '', paused = false) {
      if (isDemo(s)) return;
      const name = url.split('/').pop()?.split('?')[0] || 'download.nzb';
      const id = await call<number>('append', [name, url, category, 0, false, paused, '', 0, 'SCORE', []]);
      if (id <= 0) throw new HttpError('NZBGet could not add that NZB');
    },
    async test() {
      return `NZBGet ${await api.version()}`;
    },
  };
  return api;
}
