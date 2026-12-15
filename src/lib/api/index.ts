import type { Service } from '../types';
import { jellyfin } from './jellyfin';
import { nzbget } from './nzbget';
import { arr } from './arr';
import { seerr } from './seerr';

export { jellyfin, nzbget, arr, seerr };

export function testService(s: Service): Promise<string> {
  switch (s.type) {
    case 'jellyfin':
      return jellyfin(s).test();
    case 'nzbget':
      return nzbget(s).test();
    case 'sonarr':
    case 'radarr':
      return arr(s).test();
    case 'seerr':
      return seerr(s).test();
  }
}
