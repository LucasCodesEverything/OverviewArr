import { arr, jellyfin, nzbget, seerr } from '../../lib/api';
import type { ArrQueueItem, ArrCalendarItem, ArrHistoryItem, ArrMedia } from '../../lib/api/arr';
import type { JfItem, JfSession } from '../../lib/api/jellyfin';
import type { NzbGroup, NzbHistory, NzbStatus } from '../../lib/api/nzbget';
import type { SeerrCount, SeerrRequest } from '../../lib/api/seerr';
import type { Service } from '../../lib/types';

export interface Tagged<T> {
  service: Service;
  item: T;
}

export interface StackSnapshot {
  sessions: Tagged<JfSession>[];
  resume: Tagged<JfItem>[];
  latest: Tagged<JfItem>[];
  nzbStatus: Tagged<NzbStatus>[];
  nzbQueue: Tagged<NzbGroup>[];
  nzbHistory: Tagged<NzbHistory>[];
  arrQueue: Tagged<ArrQueueItem>[];
  arrHistory: Tagged<ArrHistoryItem>[];
  arrLibrary: Tagged<ArrMedia>[];
  seerrCount: Tagged<SeerrCount>[];
  seerrRequests: Tagged<SeerrRequest>[];
  errors: { service: Service; message: string }[];
}

type Part = keyof Omit<StackSnapshot, 'errors'>;

// Whole Sonarr/Radarr libraries are big; the flow chart polls every few seconds, so
// refresh them at most once a minute.
const LIBRARY_TTL = 60_000;
const libraryCache = new Map<string, { at: number; data: Promise<ArrMedia[]> }>();
function cachedLibrary(s: Service) {
  const key = s.id + s.url;
  const hit = libraryCache.get(key);
  if (hit && Date.now() - hit.at < LIBRARY_TTL) return hit.data;
  const data = arr(s).library();
  libraryCache.set(key, { at: Date.now(), data });
  data.catch(() => libraryCache.delete(key));
  return data;
}

/**
 * Pulls everything the dashboard and flow chart need from every connected service at once.
 * One failing service never blanks the others; its error is listed instead.
 */
export async function loadStack(services: Service[], parts: Part[]): Promise<StackSnapshot> {
  const snap: StackSnapshot = {
    sessions: [],
    resume: [],
    latest: [],
    nzbStatus: [],
    nzbQueue: [],
    nzbHistory: [],
    arrQueue: [],
    arrHistory: [],
    arrLibrary: [],
    seerrCount: [],
    seerrRequests: [],
    errors: [],
  };
  const want = new Set(parts);
  const jobs: Promise<void>[] = [];
  const add = <T,>(svc: Service, key: Part, p: Promise<T | T[]>) =>
    jobs.push(
      p.then(
        (res) => {
          const list = Array.isArray(res) ? res : [res];
          (snap[key] as Tagged<T>[]).push(...list.map((item) => ({ service: svc, item })));
        },
        (e: Error) => {
          if (!snap.errors.some((x) => x.service.id === svc.id)) snap.errors.push({ service: svc, message: e.message });
        },
      ),
    );

  for (const s of services) {
    if (s.type === 'jellyfin') {
      const api = jellyfin(s);
      if (want.has('sessions')) add(s, 'sessions', api.sessions());
      if (want.has('resume')) add(s, 'resume', api.resume());
      if (want.has('latest')) add(s, 'latest', api.latest());
    } else if (s.type === 'nzbget') {
      const api = nzbget(s);
      if (want.has('nzbStatus')) add(s, 'nzbStatus', api.status());
      if (want.has('nzbQueue')) add(s, 'nzbQueue', api.queue());
      if (want.has('nzbHistory')) add(s, 'nzbHistory', api.history());
    } else if (s.type === 'sonarr' || s.type === 'radarr') {
      const api = arr(s);
      if (want.has('arrQueue')) add(s, 'arrQueue', api.queue());
      if (want.has('arrHistory')) add(s, 'arrHistory', api.history());
      if (want.has('arrLibrary')) add(s, 'arrLibrary', cachedLibrary(s));
    } else if (s.type === 'seerr') {
      const api = seerr(s);
      if (want.has('seerrCount')) add(s, 'seerrCount', api.count());
      if (want.has('seerrRequests')) add(s, 'seerrRequests', api.open());
    }
  }
  await Promise.all(jobs);
  return snap;
}

export async function loadCalendar(services: Service[], days = 14) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 1);
  const end = new Date(start);
  end.setDate(end.getDate() + days + 1);
  const out: Tagged<ArrCalendarItem>[] = [];
  await Promise.all(
    services
      .filter((s) => s.type === 'sonarr' || s.type === 'radarr')
      .map((s) =>
        arr(s)
          .calendar(start, end)
          .then((items) => out.push(...items.map((item) => ({ service: s, item }))))
          .catch(() => {}),
      ),
  );
  return out;
}

export const calendarDate = (i: ArrCalendarItem) => new Date(i.airDateUtc ?? i.digitalRelease ?? i.physicalRelease ?? i.inCinemas ?? 0);
