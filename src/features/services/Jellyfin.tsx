import { Alert, Platform, View } from 'react-native';
import { Button, Card, EmptyState, ErrorNote, ListRow, Loading, Pill, Poster, Progress, StatRow, T } from '../../components/ui';
import { jellyfin } from '../../lib/api';
import { formatMinutes, relativeTime, ticksToMinutes } from '../../lib/format';
import { SERVICE_META } from '../../lib/serviceMeta';
import { useTheme } from '../../lib/theme';
import { useQuery } from '../../lib/useQuery';
import type { Service } from '../../lib/types';

const confirm = (title: string, msg: string, onYes: () => void) => {
  if (Platform.OS === 'web') {
    onYes();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'OK', style: 'destructive', onPress: onYes },
  ]);
};

export function JellyfinActivity({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = jellyfin(service);
  const q = useQuery(`jf-sessions:${service.id}`, () => api.sessions(), 5000);
  if (q.loading) return <Loading label="Loading streams…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const sessions = q.data ?? [];
  if (!sessions.length)
    return <EmptyState icon="tv-outline" title="No active streams" body="What is playing on Jellyfin appears here as it starts." />;
  const transcoding = sessions.filter((s) => s.PlayState?.PlayMethod === 'Transcode').length;
  return (
    <>
      <StatRow
        items={[
          { value: String(sessions.length), label: 'Streams' },
          { value: String(sessions.length - transcoding), label: 'Direct' },
          { value: String(transcoding), label: 'Transcoding', color: transcoding ? c.warning : undefined },
        ]}
      />
      {sessions.map((s) => {
        const it = s.NowPlayingItem!;
        const pos = s.PlayState?.PositionTicks ?? 0;
        const pct = it.RunTimeTicks ? (pos / it.RunTimeTicks) * 100 : 0;
        return (
          <Card key={s.Id} style={{ padding: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Poster uri={api.imageUrl(it)} headers={api.imageHeaders} title={it.SeriesName ?? it.Name} width={64} />
              <View style={{ flex: 1, gap: 4 }}>
                <T weight="700" numberOfLines={1}>
                  {it.SeriesName ?? it.Name}
                </T>
                {it.SeriesName && (
                  <T size={13} muted numberOfLines={1}>
                    S{it.ParentIndexNumber} E{it.IndexNumber} · {it.Name}
                  </T>
                )}
                <T size={13} muted numberOfLines={1}>
                  {s.UserName} · {s.DeviceName} · {s.Client}
                </T>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
                  <Pill
                    label={s.PlayState?.IsPaused ? 'Paused' : 'Playing'}
                    icon={s.PlayState?.IsPaused ? 'pause' : 'play'}
                    color={s.PlayState?.IsPaused ? c.muted : SERVICE_META.jellyfin.color}
                  />
                  <Pill
                    label={s.PlayState?.PlayMethod === 'Transcode' ? `Transcode${s.TranscodingInfo?.VideoCodec ? ` · ${s.TranscodingInfo.VideoCodec}` : ''}` : 'Direct play'}
                    color={s.PlayState?.PlayMethod === 'Transcode' ? c.warning : c.success}
                  />
                </View>
              </View>
            </View>
            <Progress value={pct} color={SERVICE_META.jellyfin.color} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T size={12} muted>
                {formatMinutes(ticksToMinutes(pos))} of {formatMinutes(ticksToMinutes(it.RunTimeTicks))}
              </T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button small variant="ghost" icon={s.PlayState?.IsPaused ? 'play' : 'pause'} title={s.PlayState?.IsPaused ? 'Resume' : 'Pause'} onPress={() => api.togglePause(s.Id).then(q.refresh)} />
                <Button
                  small
                  variant="danger"
                  icon="stop"
                  title="Stop"
                  onPress={() => confirm('Stop this stream?', `${s.UserName} will stop watching.`, () => api.stopSession(s.Id).then(q.refresh))}
                />
              </View>
            </View>
          </Card>
        );
      })}
    </>
  );
}

export function JellyfinLibraries({ service }: { service: Service }) {
  const api = jellyfin(service);
  const q = useQuery(`jf-libs:${service.id}`, async () => ({ libs: await api.libraries(), counts: await api.counts() }));
  if (q.loading) return <Loading label="Loading libraries…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const { libs, counts } = q.data!;
  return (
    <>
      <StatRow
        items={[
          { value: String(counts.MovieCount ?? 0), label: 'Movies' },
          { value: String(counts.SeriesCount ?? 0), label: 'Series' },
          { value: String(counts.EpisodeCount ?? 0), label: 'Episodes' },
        ]}
      />
      <Card>
        {libs.map((l, i) => (
          <ListRow
            key={l.ItemId}
            icon={l.CollectionType === 'movies' ? 'film-outline' : l.CollectionType === 'tvshows' ? 'tv-outline' : l.CollectionType === 'music' ? 'musical-notes-outline' : 'folder-outline'}
            iconColor={SERVICE_META.jellyfin.color}
            title={l.Name}
            subtitle={l.Locations.join(', ')}
            last={i === libs.length - 1}
          />
        ))}
      </Card>
      <Button title="Scan all libraries" variant="ghost" icon="refresh" onPress={() => api.scanLibraries()} />
    </>
  );
}

export function JellyfinUsers({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = jellyfin(service);
  const q = useQuery(`jf-users:${service.id}`, () => api.users());
  if (q.loading) return <Loading label="Loading users…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const users = q.data ?? [];
  return (
    <Card>
      {users.map((u, i) => (
        <ListRow
          key={u.Id}
          icon="person-circle-outline"
          iconColor={u.Policy?.IsAdministrator ? c.accent : SERVICE_META.jellyfin.color}
          title={u.Name}
          subtitle={u.LastActivityDate ? `Active ${relativeTime(u.LastActivityDate)}` : 'Never active'}
          right={u.Policy?.IsAdministrator ? <Pill label="Admin" /> : u.Policy?.IsDisabled ? <Pill label="Disabled" color={c.muted} /> : undefined}
          last={i === users.length - 1}
        />
      ))}
    </Card>
  );
}

export function JellyfinStatus({ service }: { service: Service }) {
  const api = jellyfin(service);
  const q = useQuery(`jf-sys:${service.id}`, () => api.systemInfo());
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const s = q.data!;
  return (
    <Card>
      <ListRow title="Server" subtitle={s.ServerName} />
      <ListRow title="Version" subtitle={`Jellyfin ${s.Version}`} />
      <ListRow title="Operating system" subtitle={s.OperatingSystem ?? '—'} />
      <ListRow title="Address" subtitle={service.url} last />
    </Card>
  );
}
