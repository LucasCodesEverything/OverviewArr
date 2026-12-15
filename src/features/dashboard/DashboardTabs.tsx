import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, EmptyState, ListRow, Loading, Pill, Poster, Progress, SearchBar, ServiceBadge, SectionTitle, T } from '../../components/ui';
import { arr, jellyfin } from '../../lib/api';
import { dayKey, formatBytes, formatMinutes, relativeTime, ticksToMinutes } from '../../lib/format';
import { SERVICE_META } from '../../lib/serviceMeta';
import { useServices } from '../../lib/services';
import { useTheme } from '../../lib/theme';
import { useQuery } from '../../lib/useQuery';
import type { ArrMedia } from '../../lib/api/arr';
import type { Service } from '../../lib/types';
import { calendarDate, loadCalendar, type StackSnapshot } from './useStack';
import { queueLabel } from '../flow/stages';

export function LibraryTab() {
  const { services } = useServices();
  const [q, setQ] = useState('');
  const sig = services.map((s) => s.id).join();
  const data = useQuery(`lib:${sig}`, async () => {
    const out: { service: Service; libs?: { name: string; type?: string }[]; counts?: Record<string, number>; media?: ArrMedia[] }[] = [];
    await Promise.all(
      services.map(async (s) => {
        try {
          if (s.type === 'jellyfin') {
            const api = jellyfin(s);
            const [libs, counts] = await Promise.all([api.libraries(), api.counts()]);
            out.push({ service: s, libs: libs.map((l) => ({ name: l.Name, type: l.CollectionType })), counts });
          } else if (s.type === 'sonarr' || s.type === 'radarr') {
            out.push({ service: s, media: await arr(s).library() });
          }
        } catch {
          /* shown per-service on its own page */
        }
      }),
    );
    return out.sort((a, b) => services.indexOf(a.service) - services.indexOf(b.service));
  });

  if (data.loading) return <Loading label="Loading libraries…" />;
  const sections = data.data ?? [];
  if (!sections.length)
    return <EmptyState icon="library-outline" title="No libraries" body="Connect Jellyfin, Sonarr or Radarr to browse your libraries." />;

  const term = q.trim().toLowerCase();
  return (
    <>
      <SearchBar value={q} onChange={setQ} placeholder="Search series and movies" />
      {sections.map(({ service, libs, counts, media }) => {
        if (libs && !term) {
          return (
            <View key={service.id} style={{ gap: 10 }}>
              <SectionTitle title={service.name} onPress={() => router.push(`/service/${service.id}`)} />
              <Card>
                {libs.map((l, i) => (
                  <ListRow
                    key={l.name}
                    icon={l.type === 'movies' ? 'film-outline' : l.type === 'tvshows' ? 'tv-outline' : l.type === 'music' ? 'musical-notes-outline' : 'folder-outline'}
                    iconColor={SERVICE_META.jellyfin.color}
                    title={l.name}
                    subtitle={libraryCount(l.type, counts)}
                    last={i === libs.length - 1}
                  />
                ))}
              </Card>
            </View>
          );
        }
        if (!media) return null;
        const list = media.filter((m) => !term || m.title.toLowerCase().includes(term)).sort((a, b) => a.title.localeCompare(b.title));
        if (term && !list.length) return null;
        return (
          <View key={service.id} style={{ gap: 10 }}>
            <SectionTitle
              title={`${service.name}`}
              onPress={() => router.push(`/service/${service.id}`)}
              right={<T muted size={13}>{media.length} {service.type === 'sonarr' ? 'series' : 'movies'}</T>}
            />
            <Card>
              {list.slice(0, term ? 50 : 8).map((m, i, arrList) => (
                <MediaRow key={m.id} m={m} service={service} last={i === arrList.length - 1} />
              ))}
            </Card>
          </View>
        );
      })}
    </>
  );
}

function libraryCount(type: string | undefined, counts?: Record<string, number>) {
  if (!counts) return undefined;
  if (type === 'movies') return `${counts.MovieCount ?? 0} movies`;
  if (type === 'tvshows') return `${counts.SeriesCount ?? 0} series · ${counts.EpisodeCount ?? 0} episodes`;
  if (type === 'music') return `${counts.SongCount ?? 0} songs`;
  return undefined;
}

export function MediaRow({ m, service, last }: { m: ArrMedia; service: Service; last?: boolean }) {
  const { c } = useTheme();
  const api = arr(service);
  const pct = m.statistics ? m.statistics.percentOfEpisodes : m.hasFile ? 100 : 0;
  const sub = m.statistics
    ? `${m.statistics.episodeFileCount}/${m.statistics.episodeCount} episodes · ${formatBytes(m.statistics.sizeOnDisk)}`
    : m.hasFile
      ? `Downloaded · ${formatBytes(m.sizeOnDisk)}`
      : m.monitored
        ? 'Missing · monitored'
        : 'Missing · not monitored';
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border }}>
      <Poster uri={api.poster(m.images)} title={m.title} width={46} />
      <View style={{ flex: 1, justifyContent: 'center', gap: 4 }}>
        <T weight="600" numberOfLines={1}>
          {m.title} {m.year ? <T muted size={13}>({m.year})</T> : null}
        </T>
        <T size={12} muted numberOfLines={1}>
          {sub}
        </T>
        <Progress value={pct} color={pct >= 100 ? c.success : SERVICE_META[service.type].color} height={4} />
      </View>
    </View>
  );
}

export function CalendarTab() {
  const { c } = useTheme();
  const { services, byType } = useServices();
  const arrs = [...byType('sonarr'), ...byType('radarr')];
  const data = useQuery(`cal:${arrs.map((s) => s.id).join()}`, () => loadCalendar(services));
  const groups = useMemo(() => {
    const m = new Map<string, NonNullable<typeof data.data>>();
    for (const e of [...(data.data ?? [])].sort((a, b) => +calendarDate(a.item) - +calendarDate(b.item))) {
      const k = dayKey(calendarDate(e.item));
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()];
  }, [data.data]);

  if (!arrs.length)
    return <EmptyState icon="calendar-outline" title="No calendar yet" body="Connect Sonarr or Radarr to see upcoming episodes and releases." />;
  if (data.loading) return <Loading label="Loading calendar…" />;
  if (!groups.length) return <EmptyState icon="calendar-outline" title="Nothing coming up" body="No episodes or releases in the next two weeks." />;

  const today = dayKey(new Date());
  return (
    <>
      {groups.map(([k, items]) => {
        const d = calendarDate(items[0].item);
        const isToday = k === today;
        return (
          <View key={k} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
              <T size={18} weight="700" color={isToday ? c.accent : undefined}>
                {isToday ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'long' })}
              </T>
              <T muted size={13}>
                {d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
              </T>
            </View>
            <Card>
              {items.map(({ item, service }, i) => {
                const title = item.series?.title ?? item.title;
                const sub = item.series
                  ? `S${item.seasonNumber}E${String(item.episodeNumber).padStart(2, '0')} · ${item.title}`
                  : `Digital release${item.year ? ` · ${item.year}` : ''}`;
                const past = calendarDate(item) < new Date();
                return (
                  <View
                    key={service.id + item.id}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: c.border }}
                  >
                    <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: SERVICE_META[service.type].color }} />
                    <View style={{ flex: 1 }}>
                      <T weight="600" numberOfLines={1}>
                        {title}
                      </T>
                      <T size={12} muted numberOfLines={1}>
                        {sub}
                      </T>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <T size={12} muted>
                        {item.airDateUtc ? calendarDate(item).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}
                      </T>
                      {item.hasFile ? (
                        <Pill label="Downloaded" color={c.success} />
                      ) : past ? (
                        <Pill label="Missing" color={c.danger} />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </Card>
          </View>
        );
      })}
    </>
  );
}

export function ActivityTab({ snap }: { snap: StackSnapshot }) {
  const { c } = useTheme();
  const nothing = !snap.sessions.length && !snap.nzbQueue.length && !snap.arrQueue.length && !snap.arrHistory.length;
  if (nothing) return <EmptyState icon="pulse-outline" title="All quiet" body="Streams, downloads and imports appear here as they happen." />;
  const history = [...snap.arrHistory].sort((a, b) => +new Date(b.item.date) - +new Date(a.item.date)).slice(0, 15);
  return (
    <>
      {snap.sessions.length > 0 && (
        <>
          <SectionTitle title="Now playing" />
          <Card>
            {snap.sessions.map(({ item: s, service }, i) => {
              const it = s.NowPlayingItem!;
              const pct = it.RunTimeTicks ? ((s.PlayState?.PositionTicks ?? 0) / it.RunTimeTicks) * 100 : 0;
              return (
                <Pressable key={s.Id} onPress={() => router.push(`/service/${service.id}`)} style={{ padding: 14, gap: 8, borderBottomWidth: i === snap.sessions.length - 1 ? 0 : 1, borderBottomColor: c.border }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ServiceBadge type="jellyfin" size={26} />
                    <View style={{ flex: 1 }}>
                      <T weight="600" numberOfLines={1}>
                        {it.SeriesName ? `${it.SeriesName} · ${it.Name}` : it.Name}
                      </T>
                      <T size={12} muted numberOfLines={1}>
                        {s.UserName} on {s.DeviceName} · {s.PlayState?.IsPaused ? 'Paused' : s.PlayState?.PlayMethod === 'Transcode' ? 'Transcoding' : 'Direct play'}
                      </T>
                    </View>
                    <T size={12} muted>
                      {formatMinutes(ticksToMinutes((it.RunTimeTicks ?? 0) - (s.PlayState?.PositionTicks ?? 0)))} left
                    </T>
                  </View>
                  <Progress value={pct} color={SERVICE_META.jellyfin.color} />
                </Pressable>
              );
            })}
          </Card>
        </>
      )}
      {(snap.nzbQueue.length > 0 || snap.arrQueue.length > 0) && (
        <>
          <SectionTitle title="Downloads" onPress={() => router.push('/flow')} />
          <Card>
            {snap.nzbQueue.map(({ item: g, service }, i) => {
              const pct = g.FileSizeMB ? (g.DownloadedSizeMB / g.FileSizeMB) * 100 : 0;
              return (
                <Pressable key={service.id + g.NZBID} onPress={() => router.push(`/service/${service.id}`)} style={{ padding: 14, gap: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <ServiceBadge type="nzbget" size={26} />
                    <T weight="600" numberOfLines={1} style={{ flex: 1 }}>
                      {g.NZBName}
                    </T>
                    <T size={12} muted>
                      {Math.round(pct)}%
                    </T>
                  </View>
                  <Progress value={pct} color={SERVICE_META.nzbget.color} />
                </Pressable>
              );
            })}
            {snap.arrQueue.map(({ item: q, service }, i) => (
              <ListRow
                key={service.id + q.id}
                icon={SERVICE_META[service.type].icon as never}
                iconColor={SERVICE_META[service.type].color}
                title={q.series?.title ?? q.movie?.title ?? q.title}
                subtitle={`${queueLabel(q)} · ${service.name}`}
                onPress={() => router.push(`/service/${service.id}`)}
                last={i === snap.arrQueue.length - 1}
              />
            ))}
          </Card>
        </>
      )}
      {history.length > 0 && (
        <>
          <SectionTitle title="Recent events" />
          <Card>
            {history.map(({ item: h, service }, i) => (
              <ListRow
                key={service.id + h.id}
                icon={h.eventType === 'grabbed' ? 'download-outline' : h.eventType.includes('Imported') ? 'checkmark-circle-outline' : h.eventType.includes('ailed') ? 'close-circle-outline' : 'ellipse-outline'}
                iconColor={h.eventType.includes('ailed') ? c.danger : SERVICE_META[service.type].color}
                title={h.series?.title ?? h.movie?.title ?? h.sourceTitle}
                subtitle={`${eventName(h.eventType)} · ${relativeTime(h.date)}`}
                last={i === history.length - 1}
              />
            ))}
          </Card>
        </>
      )}
    </>
  );
}

export function eventName(e: string) {
  const map: Record<string, string> = {
    grabbed: 'Grabbed',
    downloadFolderImported: 'Imported',
    downloadFailed: 'Download failed',
    episodeFileDeleted: 'File deleted',
    movieFileDeleted: 'File deleted',
    episodeFileRenamed: 'Renamed',
    movieFileRenamed: 'Renamed',
    downloadIgnored: 'Ignored',
  };
  return map[e] ?? e.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
}
