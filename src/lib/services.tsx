import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadServices, saveServices } from './storage';
import type { Service, ServiceType } from './types';
import { DEMO_URL } from './types';
import { SERVICE_META } from './serviceMeta';

interface ServicesCtx {
  services: Service[];
  ready: boolean;
  upsert: (s: Service) => Promise<void>;
  remove: (id: string) => Promise<void>;
  move: (id: string, dir: -1 | 1) => Promise<void>;
  byType: (t: ServiceType) => Service[];
  addDemo: () => Promise<void>;
}

const Ctx = createContext<ServicesCtx | null>(null);

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function ServicesProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<Service[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadServices()
      .then(setServices)
      .catch(() => setServices([]))
      .finally(() => setReady(true));
  }, []);

  const commit = useCallback(async (next: Service[], removed: string[] = []) => {
    setServices(next);
    await saveServices(next, removed);
  }, []);

  const value = useMemo<ServicesCtx>(
    () => ({
      services,
      ready,
      upsert: (s) => {
        const i = services.findIndex((x) => x.id === s.id);
        const next = [...services];
        if (i >= 0) next[i] = s;
        else next.push(s);
        return commit(next);
      },
      remove: (id) => commit(services.filter((s) => s.id !== id), [id]),
      move: (id, dir) => {
        const i = services.findIndex((s) => s.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= services.length) return Promise.resolve();
        const next = [...services];
        [next[i], next[j]] = [next[j], next[i]];
        return commit(next);
      },
      byType: (t) => services.filter((s) => s.type === t),
      addDemo: () => {
        const types: ServiceType[] = ['jellyfin', 'nzbget', 'sonarr', 'radarr', 'seerr'];
        const demos = types.map((type) => ({
          id: `demo-${type}`,
          type,
          name: SERVICE_META[type].label,
          url: DEMO_URL,
        }));
        return commit([...services.filter((s) => !s.id.startsWith('demo-')), ...demos]);
      },
    }),
    [services, ready, commit],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useServices() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useServices outside ServicesProvider');
  return v;
}
