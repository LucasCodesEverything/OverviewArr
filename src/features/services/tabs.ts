import type { SFSymbol } from 'sf-symbols-typescript';
import type { AndroidSymbol } from 'expo-symbols';
import type { IconName } from '../../components/ui';
import type { Service, ServiceType } from '../../lib/types';

export interface TabDef {
  key: string;
  label: string;
  /** Ionicons name, used in in-app lists such as Arrange tabs. */
  icon: IconName;
  /** Native tab bar icons. */
  sf: SFSymbol;
  md: AndroidSymbol;
}

export const SERVICE_TABS: Record<ServiceType, TabDef[]> = {
  jellyfin: [
    { key: 'activity', label: 'Activity', icon: 'play-circle', sf: 'play.circle', md: 'play_circle' },
    { key: 'libraries', label: 'Libraries', icon: 'albums', sf: 'rectangle.stack', md: 'video_library' },
    { key: 'users', label: 'Users', icon: 'people', sf: 'person.2', md: 'group' },
  ],
  nzbget: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle', sf: 'arrow.down.circle', md: 'download' },
    { key: 'history', label: 'History', icon: 'time', sf: 'clock', md: 'history' },
    { key: 'categories', label: 'Categories', icon: 'folder', sf: 'folder', md: 'folder' },
  ],
  sonarr: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle', sf: 'arrow.down.circle', md: 'download' },
    { key: 'library', label: 'Series', icon: 'tv', sf: 'tv', md: 'tv' },
    { key: 'calendar', label: 'Calendar', icon: 'calendar', sf: 'calendar', md: 'calendar_month' },
  ],
  radarr: [
    { key: 'queue', label: 'Queue', icon: 'arrow-down-circle', sf: 'arrow.down.circle', md: 'download' },
    { key: 'library', label: 'Movies', icon: 'film', sf: 'film', md: 'movie' },
    { key: 'calendar', label: 'Calendar', icon: 'calendar', sf: 'calendar', md: 'calendar_month' },
  ],
  seerr: [
    { key: 'pending', label: 'Pending', icon: 'hourglass', sf: 'hourglass', md: 'hourglass_empty' },
    { key: 'all', label: 'All requests', icon: 'list', sf: 'list.bullet', md: 'list' },
  ],
};

export const MORE_TAB: TabDef = { key: 'more', label: 'More', icon: 'ellipsis-horizontal', sf: 'ellipsis', md: 'more_horiz' };

/** The service's own tabs in the user's chosen order (More is separate and always last). */
export function orderedTabs(s: Service): TabDef[] {
  const tabs = SERVICE_TABS[s.type];
  const order = s.tabOrder ?? [];
  return [...tabs].sort((a, b) => {
    const ia = order.indexOf(a.key);
    const ib = order.indexOf(b.key);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

/** Route names of the tab slots under service/[id]/(tabs). Every service has at most three tabs. */
export const TAB_SLOTS = ['index', 'second', 'third'] as const;
