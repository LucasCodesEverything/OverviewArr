import { router } from 'expo-router';
import { createContext, useContext, type ReactNode } from 'react';
import { Header } from '../../components/Header';
import { Logo } from '../../components/Logo';
import { Background, IconButton, Loading, Scroll } from '../../components/ui';
import { todayLabel } from '../../lib/format';
import { useServices } from '../../lib/services';
import { useQuery, type QueryState } from '../../lib/useQuery';
import type { TabDef } from '../services/tabs';
import { DashboardHome, Welcome } from './DashboardHome';
import { ActivityTab, CalendarTab, LibraryTab } from './DashboardTabs';
import { loadStack, type StackSnapshot } from './useStack';

export const HOME_TABS: (TabDef & { route: string })[] = [
  { route: 'index', key: 'dashboard', label: 'Dashboard', icon: 'grid', sf: 'square.grid.2x2', md: 'dashboard' },
  { route: 'library', key: 'library', label: 'Library', icon: 'library', sf: 'books.vertical', md: 'video_library' },
  { route: 'calendar', key: 'calendar', label: 'Calendar', icon: 'calendar', sf: 'calendar', md: 'calendar_month' },
  { route: 'activity', key: 'activity', label: 'Activity', icon: 'pulse', sf: 'waveform.path.ecg', md: 'monitoring' },
];

const SnapCtx = createContext<QueryState<StackSnapshot> | null>(null);

/** One poll of the whole stack shared by the Dashboard and Activity tabs. */
export function StackSnapProvider({ children }: { children: ReactNode }) {
  const { services } = useServices();
  const sig = services.map((s) => s.id + s.url).join('|');
  const snap = useQuery(
    `stack:${sig}`,
    () => loadStack(services, ['sessions', 'resume', 'latest', 'nzbStatus', 'nzbQueue', 'arrQueue', 'arrHistory', 'seerrCount']),
    5000,
  );
  return <SnapCtx.Provider value={snap}>{children}</SnapCtx.Provider>;
}

function HomeHeader({ title }: { title: string }) {
  return (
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
  );
}

export function WelcomeScreen() {
  return (
    <Background>
      <HomeHeader title="OverviewArr" />
      <Scroll>
        <Welcome />
      </Scroll>
    </Background>
  );
}

export function HomeTab({ tab }: { tab: 'dashboard' | 'library' | 'calendar' | 'activity' }) {
  const snap = useContext(SnapCtx)!;
  const title = HOME_TABS.find((t) => t.key === tab)!.label;
  const usesSnap = tab === 'dashboard' || tab === 'activity';
  return (
    <Background>
      <HomeHeader title={title} />
      <Scroll
        onRefresh={usesSnap ? snap.refresh : undefined}
        refreshing={usesSnap && snap.refreshing}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        {tab === 'library' ? (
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
    </Background>
  );
}
