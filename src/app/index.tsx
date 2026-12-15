import { router } from 'expo-router';
import { useState } from 'react';
import { Header } from '../components/Header';
import { Logo } from '../components/Logo';
import { TabBar, type TabDef } from '../components/TabBar';
import { Background, IconButton, Loading, Scroll } from '../components/ui';
import { DashboardHome, Welcome } from '../features/dashboard/DashboardHome';
import { ActivityTab, CalendarTab, LibraryTab } from '../features/dashboard/DashboardTabs';
import { loadStack } from '../features/dashboard/useStack';
import { todayLabel } from '../lib/format';
import { useServices } from '../lib/services';
import { useQuery } from '../lib/useQuery';

const TABS: TabDef[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { key: 'library', label: 'Library', icon: 'library' },
  { key: 'calendar', label: 'Calendar', icon: 'calendar' },
  { key: 'activity', label: 'Activity', icon: 'pulse' },
];

export default function Dashboard() {
  const { services, ready } = useServices();
  const [tab, setTab] = useState('dashboard');
  const sig = services.map((s) => s.id + s.url).join('|');
  const snap = useQuery(
    `stack:${sig}`,
    () => loadStack(services, ['sessions', 'resume', 'latest', 'nzbStatus', 'nzbQueue', 'arrQueue', 'arrHistory', 'seerrCount']),
    5000,
  );

  const title = TABS.find((t) => t.key === tab)!.label;
  return (
    <Background>
      <Header
        title={title}
        subtitle={todayLabel()}
        badge={<Logo size={30} />}
        right={
          <>
            <IconButton icon="git-network-outline" label="Download flow" onPress={() => router.push('/flow')} />
            <IconButton icon="add" label="Add service" onPress={() => router.push('/service-form')} />
          </>
        }
      />
      <Scroll key={tab} onRefresh={snap.refresh} refreshing={snap.refreshing} keyboardShouldPersistTaps="handled">
        {!ready ? (
          <Loading />
        ) : services.length === 0 ? (
          <Welcome />
        ) : tab === 'library' ? (
          <LibraryTab />
        ) : tab === 'calendar' ? (
          <CalendarTab />
        ) : !snap.data ? (
          <Loading label="Checking your services…" />
        ) : tab === 'activity' ? (
          <ActivityTab snap={snap.data} />
        ) : (
          <DashboardHome snap={snap.data} />
        )}
      </Scroll>
      {services.length > 0 && <TabBar tabs={TABS} active={tab} onChange={setTab} />}
    </Background>
  );
}
