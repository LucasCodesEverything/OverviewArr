import { router, useGlobalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Header } from '../../components/Header';
import { Background, Button, Card, IconButton, ListRow, Scroll, ServiceBadge, T } from '../../components/ui';
import { useServices } from '../../lib/services';
import { useTheme } from '../../lib/theme';
import type { Service } from '../../lib/types';
import { isDemo } from '../../lib/types';
import { ArrCalendar, ArrLibrary, ArrQueue } from './Arr';
import { JellyfinActivity, JellyfinLibraries, JellyfinUsers } from './Jellyfin';
import { NzbCategories, NzbHistoryTab, NzbQueue } from './Nzbget';
import { MORE_PAGES } from './pages';
import { SeerrRequests } from './Seerr';
import { orderedTabs } from './tabs';

/** One tab of a service: slot 0-2 is the service's own tab in the user's order, or "more". */
export function ServiceTab({ slot }: { slot: number | 'more' }) {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { services } = useServices();
  const [adding, setAdding] = useState(false);
  const service = services.find((s) => s.id === id);
  if (!service) return <Background>{null}</Background>;
  const tab = slot === 'more' ? 'more' : orderedTabs(service)[slot]?.key;
  if (!tab) return <Background>{null}</Background>;

  const right =
    service.type === 'nzbget' && tab === 'queue' ? (
      <IconButton icon={adding ? 'close' : 'add'} label="Add NZB" onPress={() => setAdding((a) => !a)} />
    ) : (
      <IconButton icon="git-network-outline" label="Download flow" onPress={() => router.push('/flow')} />
    );

  return (
    <Background>
      <Header title={service.name} subtitle={isDemo(service) ? 'Demo data' : undefined} badge={<ServiceBadge type={service.type} size={34} />} right={right} />
      <Scroll keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        <TabContent service={service} tab={tab} adding={adding} onAdded={() => setAdding(false)} />
      </Scroll>
    </Background>
  );
}

function TabContent({ service, tab, adding, onAdded }: { service: Service; tab: string; adding: boolean; onAdded: () => void }) {
  if (tab === 'more') return <MoreTab service={service} />;
  switch (service.type) {
    case 'jellyfin':
      if (tab === 'libraries') return <JellyfinLibraries service={service} />;
      if (tab === 'users') return <JellyfinUsers service={service} />;
      return <JellyfinActivity service={service} />;
    case 'nzbget':
      if (tab === 'history') return <NzbHistoryTab service={service} />;
      if (tab === 'categories') return <NzbCategories service={service} />;
      return <NzbQueue service={service} adding={adding} onAdded={onAdded} />;
    case 'sonarr':
    case 'radarr':
      if (tab === 'library') return <ArrLibrary service={service} />;
      if (tab === 'calendar') return <ArrCalendar service={service} />;
      return <ArrQueue service={service} />;
    case 'seerr':
      return <SeerrRequests service={service} filter={tab === 'all' ? 'all' : 'pending'} />;
  }
}

function MoreTab({ service }: { service: Service }) {
  const { c } = useTheme();
  const { remove } = useServices();
  const groups = MORE_PAGES[service.type];
  const doRemove = () => {
    const go = async () => {
      await remove(service.id);
      router.replace('/');
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(`Remove ${service.name}?`, 'Its address and key are deleted from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: go },
    ]);
  };
  return (
    <>
      <Card>
        <ListRow icon="apps-outline" iconColor={c.accent} title="Arrange tabs" subtitle="Choose the order of the pages in the tab bar" onPress={() => router.push(`/service/${service.id}/arrange`)} last />
      </Card>
      {groups.map((g) => (
        <View key={g.section} style={{ gap: 10 }}>
          <T size={20} weight="700" style={{ marginTop: 6 }}>
            {g.section}
          </T>
          <Card>
            {g.pages.map((p, i) => (
              <ListRow key={p.key} icon={p.icon} iconColor={p.color} title={p.title} subtitle={p.subtitle} onPress={() => router.push(`/service/${service.id}/${p.key}`)} last={i === g.pages.length - 1} />
            ))}
          </Card>
        </View>
      ))}
      <T size={20} weight="700" style={{ marginTop: 6 }}>
        Connection
      </T>
      <Card>
        <ListRow icon="create-outline" iconColor={c.accent} title="Edit connection" subtitle={service.url} onPress={() => router.push(`/service-form?id=${service.id}`)} last />
      </Card>
      <Button title={`Remove ${service.name}`} variant="danger" icon="trash-outline" onPress={doRemove} />
    </>
  );
}
