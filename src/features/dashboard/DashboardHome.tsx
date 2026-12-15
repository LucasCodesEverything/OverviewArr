import { router } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';
import { Button, Card, EmptyState, Poster, ServiceBadge, SectionTitle, StatRow, T } from '../../components/ui';
import { Logo } from '../../components/Logo';
import { jellyfin } from '../../lib/api';
import { formatMinutes, formatSpeed, ticksToMinutes } from '../../lib/format';
import { useServices } from '../../lib/services';
import { useTheme } from '../../lib/theme';
import type { JfItem } from '../../lib/api/jellyfin';
import type { Service } from '../../lib/types';
import type { StackSnapshot, Tagged } from './useStack';

export function Welcome() {
  const { addDemo } = useServices();
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingTop: 40, paddingHorizontal: 12 }}>
      <Logo size={84} />
      <T size={28} weight="800" style={{ marginTop: 18 }}>
        Overview<T size={28} weight="800" color={c.accent}>Arr</T>
      </T>
      <T muted style={{ textAlign: 'center', marginTop: 8, lineHeight: 21 }}>
        Your whole media stack on one screen. Connect Jellyfin, NZBGet, Sonarr, Radarr and Jellyseerr to see what's playing,
        downloading and coming next.
      </T>
      <Button title="Add a service" icon="add" style={{ marginTop: 26, alignSelf: 'stretch' }} onPress={() => router.push('/service-form')} />
      <Button title="Try it with demo data" variant="ghost" icon="sparkles-outline" style={{ marginTop: 12, alignSelf: 'stretch' }} onPress={addDemo} />
    </View>
  );
}

function itemTitle(i: JfItem) {
  return i.Type === 'Episode' ? (i.SeriesName ?? i.Name) : i.Name;
}

function itemSub(i: JfItem) {
  const left = i.RunTimeTicks && i.UserData?.PlaybackPositionTicks != null
    ? `${formatMinutes(ticksToMinutes(i.RunTimeTicks - i.UserData.PlaybackPositionTicks))} left`
    : undefined;
  const ep = i.Type === 'Episode' ? `S${i.ParentIndexNumber ?? '?'} E${i.IndexNumber ?? '?'}` : i.ProductionYear?.toString();
  return [ep, left].filter(Boolean).join(' · ');
}

export function PosterRail({ items, showProgress }: { items: Tagged<JfItem>[]; showProgress?: boolean }) {
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(x) => x.service.id + x.item.Id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 12 }}
      style={{ marginHorizontal: -18 }}
      ListHeaderComponent={<View style={{ width: 6 }} />}
      ListFooterComponent={<View style={{ width: 6 }} />}
      renderItem={({ item: { item, service } }) => <PosterTile item={item} service={service} showProgress={showProgress} />}
    />
  );
}

function PosterTile({ item, service, showProgress }: { item: JfItem; service: Service; showProgress?: boolean }) {
  const api = jellyfin(service);
  return (
    <Pressable style={{ width: 130 }} onPress={() => router.push(`/service/${service.id}`)}>
      <Poster
        uri={api.imageUrl(item)}
        headers={api.imageHeaders}
        title={itemTitle(item)}
        progress={showProgress ? item.UserData?.PlayedPercentage : undefined}
      />
      <T weight="600" numberOfLines={1} style={{ marginTop: 8 }}>
        {itemTitle(item)}
      </T>
      <T size={12} muted numberOfLines={1}>
        {itemSub(item) || ' '}
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
        <ServiceBadge type="jellyfin" size={14} />
        <T size={12} muted numberOfLines={1}>
          {service.name}
        </T>
      </View>
    </Pressable>
  );
}

export function DashboardHome({ snap }: { snap: StackSnapshot }) {
  const { c } = useTheme();
  const { byType } = useServices();
  const hasSeerr = byType('seerr').length > 0;
  const pending = snap.seerrCount.reduce((a, x) => a + (x.item.pending ?? 0), 0);
  const speed = snap.nzbStatus.reduce((a, x) => a + (x.item.DownloadRate ?? 0), 0);
  const queued = snap.nzbQueue.length + snap.arrQueue.filter((q) => !q.item.downloadClient).length;

  return (
    <>
      {hasSeerr && (
        <Pressable onPress={() => router.push(`/service/${byType('seerr')[0].id}`)} style={{ alignSelf: 'flex-start', minWidth: 150 }}>
          <StatRow items={[{ value: String(pending), label: pending === 1 ? 'Request waiting' : 'Requests waiting', color: pending ? c.accent : undefined }]} />
        </Pressable>
      )}
      <Pressable onPress={() => router.push('/flow')}>
        <StatRow
          items={[
            { value: String(snap.sessions.length), label: 'Playing' },
            { value: String(queued), label: 'In queue' },
            { value: formatSpeed(speed), label: 'Download speed', color: speed ? c.accent : undefined },
          ]}
        />
      </Pressable>

      {snap.errors.length > 0 && (
        <Card style={{ padding: 14, gap: 6, borderColor: c.danger + '44' }}>
          {snap.errors.map((e) => (
            <Pressable key={e.service.id} onPress={() => router.push(`/service/${e.service.id}`)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <ServiceBadge type={e.service.type} size={22} />
              <T size={13} style={{ flex: 1 }} numberOfLines={2}>
                <T size={13} weight="700">{e.service.name}: </T>
                <T size={13} muted>{e.message}</T>
              </T>
            </Pressable>
          ))}
        </Card>
      )}

      {byType('jellyfin').length === 0 ? (
        <Card style={{ padding: 4 }}>
          <EmptyState
            icon="play-circle-outline"
            title="Connect Jellyfin"
            body="Continue watching and recently added show up here once Jellyfin is connected."
            action={<Button title="Add Jellyfin" small onPress={() => router.push('/service-form?type=jellyfin')} />}
          />
        </Card>
      ) : (
        <>
          <SectionTitle title="Continue watching" onPress={() => router.push(`/service/${byType('jellyfin')[0].id}`)} />
          {snap.resume.length ? (
            <PosterRail items={snap.resume} showProgress />
          ) : (
            <T muted>Nothing in progress.</T>
          )}
          <SectionTitle title="Recently added" onPress={() => router.push(`/service/${byType('jellyfin')[0].id}`)} />
          {snap.latest.length ? <PosterRail items={snap.latest} /> : <T muted>Nothing new yet.</T>}
        </>
      )}
    </>
  );
}
