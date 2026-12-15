export type ServiceType = 'jellyfin' | 'nzbget' | 'sonarr' | 'radarr' | 'seerr';

export interface Service {
  id: string;
  type: ServiceType;
  name: string;
  /** Base URL, e.g. http://192.168.1.10:8096. `demo://` serves built-in sample data. */
  url: string;
  apiKey?: string;
  username?: string;
  password?: string;
  /** Order of the tabs in this service's tab bar (tab keys). */
  tabOrder?: string[];
}

export const DEMO_URL = 'demo://';
export const isDemo = (s: Pick<Service, 'url'>) => s.url.startsWith(DEMO_URL);
