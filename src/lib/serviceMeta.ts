import type { ServiceType } from './types';

export interface ServiceMeta {
  type: ServiceType;
  label: string;
  blurb: string;
  color: string;
  icon: string; // Ionicons name
  defaultPort: number;
  auth: 'apiKey' | 'basic';
  apiKeyHint?: string;
}

export const SERVICE_META: Record<ServiceType, ServiceMeta> = {
  jellyfin: {
    type: 'jellyfin',
    label: 'Jellyfin',
    blurb: 'Streams, libraries and users',
    color: '#B36CE0',
    icon: 'play-circle',
    defaultPort: 8096,
    auth: 'apiKey',
    apiKeyHint: 'Dashboard › API Keys',
  },
  nzbget: {
    type: 'nzbget',
    label: 'NZBGet',
    blurb: 'Usenet download queue and history',
    color: '#4ADE80',
    icon: 'cloud-download',
    defaultPort: 6789,
    auth: 'basic',
  },
  sonarr: {
    type: 'sonarr',
    label: 'Sonarr',
    blurb: 'TV series, calendar and queue',
    color: '#38BDF8',
    icon: 'tv',
    defaultPort: 8989,
    auth: 'apiKey',
    apiKeyHint: 'Settings › General › Security',
  },
  radarr: {
    type: 'radarr',
    label: 'Radarr',
    blurb: 'Movies, calendar and queue',
    color: '#FBBF24',
    icon: 'film',
    defaultPort: 7878,
    auth: 'apiKey',
    apiKeyHint: 'Settings › General › Security',
  },
  seerr: {
    type: 'seerr',
    label: 'Jellyseerr',
    blurb: 'Media requests (Jellyseerr / Overseerr)',
    color: '#818CF8',
    icon: 'hand-left',
    defaultPort: 5055,
    auth: 'apiKey',
    apiKeyHint: 'Settings › General › API Key',
  },
};

export const SERVICE_TYPES = Object.keys(SERVICE_META) as ServiceType[];
