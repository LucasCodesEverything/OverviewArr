import type { ReactNode } from 'react';
import type { IconName } from '../../components/ui';
import type { Service, ServiceType } from '../../lib/types';
import { JellyfinStatus } from './Jellyfin';
import { NzbHealth, NzbMessages, NzbPrefs, NzbRss, NzbServers, NzbStatusPage } from './Nzbget';
import { ArrHealthPage, ArrHistoryPage, ArrStatusPage } from './Arr';

export interface SubPage {
  key: string;
  title: string;
  subtitle: string;
  icon: IconName;
  color: string;
  render: (s: Service) => ReactNode;
}

const ORANGE = '#FB923C';
const GREEN = '#4ADE80';
const PURPLE = '#A78BFA';

/** Pages listed under "More", grouped into sections. */
export const MORE_PAGES: Record<ServiceType, { section: string; pages: SubPage[] }[]> = {
  nzbget: [
    {
      section: 'Server',
      pages: [
        { key: 'messages', title: 'Messages', subtitle: 'Messages reported by the server', icon: 'document-text-outline', color: ORANGE, render: (s) => <NzbMessages service={s} /> },
        { key: 'health', title: 'Health', subtitle: 'Connection, disk and download problems', icon: 'medkit-outline', color: GREEN, render: (s) => <NzbHealth service={s} /> },
        { key: 'status', title: 'System status', subtitle: 'This connection and its server', icon: 'laptop-outline', color: PURPLE, render: (s) => <NzbStatusPage service={s} /> },
      ],
    },
    {
      section: 'Setup',
      pages: [
        { key: 'servers', title: 'Servers', subtitle: 'Usenet connections', icon: 'server-outline', color: PURPLE, render: (s) => <NzbServers service={s} /> },
        { key: 'rss', title: 'RSS', subtitle: 'Feeds and automatic download rules', icon: 'radio-outline', color: ORANGE, render: (s) => <NzbRss service={s} /> },
        { key: 'prefs', title: 'Preferences', subtitle: 'Speed limit and pausing', icon: 'options-outline', color: PURPLE, render: (s) => <NzbPrefs service={s} /> },
      ],
    },
  ],
  sonarr: arrPages(),
  radarr: arrPages(),
  jellyfin: [
    {
      section: 'Server',
      pages: [{ key: 'status', title: 'System status', subtitle: 'This connection and its server', icon: 'laptop-outline', color: PURPLE, render: (s) => <JellyfinStatus service={s} /> }],
    },
  ],
  seerr: [],
};

function arrPages() {
  return [
    {
      section: 'Server',
      pages: [
        { key: 'history', title: 'History', subtitle: 'Grabs, imports and failures', icon: 'time-outline' as IconName, color: ORANGE, render: (s: Service) => <ArrHistoryPage service={s} /> },
        { key: 'health', title: 'Health', subtitle: 'Problems the server reports', icon: 'medkit-outline' as IconName, color: GREEN, render: (s: Service) => <ArrHealthPage service={s} /> },
        { key: 'status', title: 'System status', subtitle: 'Version and maintenance tasks', icon: 'laptop-outline' as IconName, color: PURPLE, render: (s: Service) => <ArrStatusPage service={s} /> },
      ],
    },
  ];
}

export function findPage(type: ServiceType, key: string): SubPage | undefined {
  return MORE_PAGES[type].flatMap((g) => g.pages).find((p) => p.key === key);
}
