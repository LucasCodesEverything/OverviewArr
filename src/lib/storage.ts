import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Service } from './types';

const SERVICES_KEY = 'overviewarr.services.v1';
const SECRET_PREFIX = 'overviewarr.secret.';
const PREFS_KEY = 'overviewarr.prefs.v1';

type Secrets = Pick<Service, 'apiKey' | 'password'>;

// Secrets live in the iOS Keychain / Android Keystore; web falls back to AsyncStorage.
const secure = {
  async get(key: string) {
    if (Platform.OS === 'web') return AsyncStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string) {
    if (Platform.OS === 'web') return AsyncStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
  },
  async del(key: string) {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};

const secretKey = (id: string) => SECRET_PREFIX + id.replace(/[^A-Za-z0-9._-]/g, '_');

export async function loadServices(): Promise<Service[]> {
  const raw = await AsyncStorage.getItem(SERVICES_KEY);
  if (!raw) return [];
  const list: Service[] = JSON.parse(raw);
  return Promise.all(
    list.map(async (s) => {
      const sec = await secure.get(secretKey(s.id));
      return sec ? { ...s, ...(JSON.parse(sec) as Secrets) } : s;
    }),
  );
}

export async function saveServices(services: Service[], removedIds: string[] = []): Promise<void> {
  const publicList = services.map(({ apiKey, password, ...rest }) => rest);
  await AsyncStorage.setItem(SERVICES_KEY, JSON.stringify(publicList));
  await Promise.all([
    ...services.map((s) =>
      secure.set(secretKey(s.id), JSON.stringify({ apiKey: s.apiKey, password: s.password })),
    ),
    ...removedIds.map((id) => secure.del(secretKey(id))),
  ]);
}

export interface Prefs {
  accent: string;
  dashboardTab?: string;
}

export async function loadPrefs(): Promise<Partial<Prefs>> {
  const raw = await AsyncStorage.getItem(PREFS_KEY);
  return raw ? JSON.parse(raw) : {};
}

export async function savePrefs(p: Partial<Prefs>): Promise<void> {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(p));
}
