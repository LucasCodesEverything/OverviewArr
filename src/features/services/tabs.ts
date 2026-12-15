import type { TabDef } from '../../components/TabBar';
import type { Service, ServiceType } from '../../lib/types';

export const SERVICE_TABS: Record<ServiceType, TabDef[]> = {
  jellyfin: [
    { key: 'activity', label: 'Activity', icon: 'play-circle' },
    { key: 'libraries', label: 'Libraries', icon: 'albums' },
    { key: 'users', label: 'Users', icon: 'people' },
  ],
  nzbget: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle' },
    { key: 'history', label: 'History', icon: 'time' },
    { key: 'categories', label: 'Categories', icon: 'folder' },
  ],
  sonarr: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle' },
    { key: 'library', label: 'Series', icon: 'tv' },
    { key: 'calendar', label: 'Calendar', icon: 'calendar' },
  ],
  radarr: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle' },
    { key: 'library', label: 'Movies', icon: 'film' },
    { key: 'calendar', label: 'Calendar', icon: 'calendar' },
  ],
  seerr: [
    { key: 'pending', label: 'Pending', icon: 'hourglass' },
    { key: 'all', label: 'All requests', icon: 'list' },
  ],
};

export const MORE_TAB: TabDef = { key: 'more', label: 'More', icon: 'ellipsis-horizontal' };

/** The service's tabs in the user's chosen order, with More always last. */
export function orderedTabs(s: Service): TabDef[] {
  const tabs = SERVICE_TABS[s.type];
  const order = s.tabOrder ?? [];
  const sorted = [...tabs].sort((a, b) => {
    const ia = order.indexOf(a.key);
    const ib = order.indexOf(b.key);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return [...sorted, MORE_TAB];
}
