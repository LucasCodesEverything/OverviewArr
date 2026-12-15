import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, EmptyState, ErrorNote, ListRow, Loading, Pill, Poster, Progress, SearchBar, T } from '../../components/ui';
import { arr } from '../../lib/api';
import type { ArrMedia } from '../../lib/api/arr';
import { dayKey, formatBytes, relativeTime } from '../../lib/format';
import { SERVICE_META } from '../../lib/serviceMeta';
import { useTheme } from '../../lib/theme';
import { useQuery } from '../../lib/useQuery';
import type { Service } from '../../lib/types';
import { MediaRow, eventName } from '../dashboard/DashboardTabs';
import { calendarDate } from '../dashboard/useStack';
import { queueLabel } from '../flow/stages';

export function ArrQueue({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = arr(service);
  const color = SERVICE_META[service.type].color;
  const [openId, setOpenId] = useState<number>();
  const q = useQuery(`arr-queue:${service.id}`, () => api.queue(), 5000);
  if (q.loading) return <Loading label="Loading queue…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const list = q.data ?? [];
  if (!list.length) return <EmptyState icon="arrow-down-circle-outline" title="Queue is empty" body={`Nothing is being downloaded for ${service.name} right now.`} />;
  return (
    <Card>
      {list.map((it, i) => {
        const pct = it.size ? (1 - it.sizeleft / it.size) * 100 : 0;
        const warn = it.trackedDownloadStatus === 'warning' || it.trackedDownloadStatus === 'error';
        const title = it.series ? it.series.title : it.movie?.title ?? it.title;
        const open = openId === it.id;
        return (
          <Pressable key={it.id} onPress={() => setOpenId(open ? undefined : it.id)} style={{ padding: 14, gap: 8, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: c.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T weight="700" numberOfLines={1} style={{ flex: 1 }}>
                {title}
              </T>
              {warn && <Pill label="Needs attention" color={c.warning} icon="warning" />}
            </View>
            {it.episode && (
              <T size={13} muted numberOfLines={1}>
                S{it.episode.seasonNumber}E{String(it.episode.episodeNumber).padStart(2, '0')} · {it.episode.title}
              </T>
            )}
            <T size={12} muted numberOfLines={open ? 3 : 1}>
              {it.title}
            </T>
            <Progress value={pct} color={color} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T size={12} muted>
                {queueLabel(it)} · {it.downloadClient ?? it.protocol}
              </T>
              <T size={12} muted>
                {formatBytes(it.size - it.sizeleft)} / {formatBytes(it.size)}
                {it.timeleft ? ` · ${it.timeleft}` : ''}
              </T>
            </View>
            {open && (
              <>
                {it.statusMessages?.flatMap((m) => m.messages).map((m) => (
                  <T key={m} size={12} color={c.warning}>
                    {m}
                  </T>
                ))}
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Button small variant="danger" icon="trash" title="Remove" onPress={() => api.removeFromQueue(it.id).then(q.refresh)} />
                  <Button small variant="ghost" icon="ban" title="Remove & blocklist" onPress={() => api.removeFromQueue(it.id, true).then(q.refresh)} />
                </View>
              </>
            )}
          </Pressable>
        );
      })}
    </Card>
  );
}

export function ArrLibrary({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = arr(service);
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'missing' | 'complete'>('all');
  const [lookup, setLookup] = useState<ArrMedia[]>();
  const [searching, setSearching] = useState(false);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const q = useQuery(`arr-lib:${service.id}`, () => api.library());
  if (q.loading) return <Loading label="Loading library…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const all = q.data ?? [];
  const complete = (m: ArrMedia) => (m.statistics ? m.statistics.percentOfEpisodes >= 100 : !!m.hasFile);
  const list = all
    .filter((m) => !term || m.title.toLowerCase().includes(term.toLowerCase()))
    .filter((m) => filter === 'all' || (filter === 'complete' ? complete(m) : !complete(m)))
    .sort((a, b) => a.title.localeCompare(b.title));
  const noun = api.isSonarr ? 'series' : 'movies';

  const searchNew = async () => {
    setSearching(true);
    try {
      setLookup(await api.lookup(term));
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <SearchBar value={term} onChange={(t) => { setTerm(t); setLookup(undefined); }} placeholder={`Search ${noun}`} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'missing', 'complete'] as const).map((f) => (
          <Button key={f} small variant={filter === f ? 'primary' : 'ghost'} title={f[0].toUpperCase() + f.slice(1)} onPress={() => setFilter(f)} />
        ))}
      </View>
      {list.length > 0 ? (
        <Card>
          {list.map((m, i) => (
            <MediaRow key={m.id} m={m} service={service} last={i === list.length - 1} />
          ))}
        </Card>
      ) : (
        <EmptyState icon="search-outline" title={`No ${noun} found`} body={term ? `Search for "${term}" to add it.` : undefined} />
      )}
      {term.length > 1 && (
        <Button title={`Find "${term}" to add`} variant="ghost" icon="add-circle-outline" loading={searching} onPress={searchNew} />
      )}
      {lookup && (
        <Card>
          {lookup.length === 0 && <T muted style={{ padding: 14 }}>No matches.</T>}
          {lookup.slice(0, 10).map((m, i) => {
            const inLib = all.some((x) => (m.tvdbId && x.tvdbId === m.tvdbId) || (m.tmdbId && x.tmdbId === m.tmdbId) || x.title === m.title) || added.has(i);
            return (
              <View key={i} style={{ flexDirection: 'row', gap: 12, padding: 12, borderBottomWidth: 1, borderBottomColor: c.border, alignItems: 'center' }}>
                <Poster uri={api.poster(m.images)} title={m.title} width={46} />
                <View style={{ flex: 1 }}>
                  <T weight="600" numberOfLines={1}>
                    {m.title} {m.year ? `(${m.year})` : ''}
                  </T>
                  <T size={12} muted numberOfLines={2}>
                    {m.overview ?? ''}
                  </T>
                </View>
                {inLib ? (
                  <Pill label="In library" color={c.success} />
                ) : (
                  <Button
                    small
                    title="Add"
                    icon="add"
                    onPress={async () => {
                      await api.add(m);
                      setAdded(new Set(added).add(i));
                      q.refresh();
                    }}
                  />
                )}
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}

export function ArrCalendar({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = arr(service);
  const q = useQuery(`arr-cal:${service.id}`, () => {
    const start = new Date();
    start.setDate(start.getDate() - 3);
    const end = new Date();
    end.setDate(end.getDate() + 21);
    return api.calendar(start, end);
  });
  if (q.loading) return <Loading label="Loading calendar…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const list = [...(q.data ?? [])].sort((a, b) => +calendarDate(a) - +calendarDate(b));
  if (!list.length) return <EmptyState icon="calendar-outline" title="Nothing scheduled" />;
  const today = dayKey(new Date());
  return (
    <Card>
      {list.map((it, i) => {
        const d = calendarDate(it);
        return (
          <ListRow
            key={it.id}
            icon={it.hasFile ? 'checkmark-circle' : d < new Date() ? 'alert-circle' : 'time-outline'}
            iconColor={it.hasFile ? c.success : d < new Date() ? c.danger : SERVICE_META[service.type].color}
            title={it.series?.title ?? it.title}
            subtitle={`${dayKey(d) === today ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}${
              it.series ? ` · S${it.seasonNumber}E${String(it.episodeNumber).padStart(2, '0')} ${it.title}` : ''
            }`}
            last={i === list.length - 1}
          />
        );
      })}
    </Card>
  );
}

export function ArrHealthPage({ service }: { service: Service }) {
  const { c } = useTheme();
  const q = useQuery(`arr-health:${service.id}`, () => arr(service).health());
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const list = q.data ?? [];
  if (!list.length) return <EmptyState icon="checkmark-circle-outline" title="All healthy" body={`${service.name} reports no problems.`} />;
  return (
    <Card>
      {list.map((h, i) => (
        <ListRow key={i} icon={h.type === 'error' ? 'close-circle' : 'warning'} iconColor={h.type === 'error' ? c.danger : c.warning} title={h.source.replace(/Check$/, '').replace(/([A-Z])/g, ' $1').trim()} subtitle={h.message} last={i === list.length - 1} />
      ))}
    </Card>
  );
}

export function ArrHistoryPage({ service }: { service: Service }) {
  const { c } = useTheme();
  const q = useQuery(`arr-hist:${service.id}`, () => arr(service).history());
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const list = q.data ?? [];
  if (!list.length) return <EmptyState icon="time-outline" title="No history yet" />;
  return (
    <Card>
      {list.map((h, i) => (
        <ListRow
          key={h.id}
          icon={h.eventType === 'grabbed' ? 'download-outline' : h.eventType.includes('ailed') ? 'close-circle-outline' : 'checkmark-circle-outline'}
          iconColor={h.eventType.includes('ailed') ? c.danger : SERVICE_META[service.type].color}
          title={h.series?.title ?? h.movie?.title ?? h.sourceTitle}
          subtitle={`${eventName(h.eventType)} · ${relativeTime(h.date)}\n${h.sourceTitle}`}
          last={i === list.length - 1}
        />
      ))}
    </Card>
  );
}

export function ArrStatusPage({ service }: { service: Service }) {
  const api = arr(service);
  const q = useQuery(`arr-sys:${service.id}`, () => api.status());
  const [ran, setRan] = useState<string>();
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const s = q.data!;
  const commands = api.isSonarr
    ? [
        { name: 'RefreshSeries', label: 'Refresh all series' },
        { name: 'RssSync', label: 'RSS sync now' },
        { name: 'MissingEpisodeSearch', label: 'Search all missing' },
      ]
    : [
        { name: 'RefreshMovie', label: 'Refresh all movies' },
        { name: 'RssSync', label: 'RSS sync now' },
        { name: 'MissingMoviesSearch', label: 'Search all missing' },
      ];
  return (
    <>
      <Card>
        <ListRow title="Version" subtitle={`${s.appName ?? service.name} ${s.version}`} />
        <ListRow title="Address" subtitle={service.url} />
        <ListRow title="Operating system" subtitle={s.osName ?? '—'} last />
      </Card>
      <Card style={{ padding: 14, gap: 10 }}>
        <T weight="700">Run a task</T>
        {commands.map((cmd) => (
          <Button
            key={cmd.name}
            variant="ghost"
            title={ran === cmd.name ? 'Started ✓' : cmd.label}
            onPress={async () => {
              await api.command(cmd.name);
              setRan(cmd.name);
            }}
          />
        ))}
      </Card>
    </>
  );
}
