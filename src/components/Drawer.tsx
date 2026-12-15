import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Dimensions, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from './Logo';
import { IconButton, ServiceBadge, T, type IconName } from './ui';
import { useServices } from '../lib/services';
import { useTheme } from '../lib/theme';

const Ctx = createContext<{ open: () => void; close: () => void } | null>(null);
export const useDrawer = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDrawer outside DrawerProvider');
  return v;
};

const WIDTH = Math.min(320, Dimensions.get('window').width * 0.8);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const x = useRef(new Animated.Value(0)).current; // 0 closed, 1 open

  const open = useCallback(() => {
    setVisible(true);
    Animated.spring(x, { toValue: 1, useNativeDriver: true, bounciness: 0, speed: 18 }).start();
  }, [x]);
  const close = useCallback(() => {
    Animated.timing(x, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setVisible(false));
  }, [x]);
  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <Ctx.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {visible && (
          <View style={StyleSheet.absoluteFill}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: x.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }) }]}>
              <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close menu" />
            </Animated.View>
            <Animated.View
              style={[
                styles.panel,
                { width: WIDTH, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-WIDTH, 0] }) }] },
              ]}
            >
              <DrawerContent close={close} />
            </Animated.View>
          </View>
        )}
      </View>
    </Ctx.Provider>
  );
}

function DrawerContent({ close }: { close: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { services, move } = useServices();
  const path = usePathname();
  const [arranging, setArranging] = useState(false);
  useEffect(() => setArranging(false), [services.length]);

  const go = (href: string) => {
    close();
    if (path !== href) router.navigate(href as never);
  };

  const NavItem = ({ href, icon, label }: { href: string; icon: IconName; label: string }) => {
    const on = path === href;
    return (
      <Pressable onPress={() => go(href)} style={[styles.item, on && { backgroundColor: c.accentSoft }]}>
        <Ionicons name={icon} size={20} color={on ? c.accent : c.text} />
        <T size={16} weight={on ? '700' : '500'} color={on ? c.accent : c.text}>
          {label}
        </T>
      </Pressable>
    );
  };

  return (
    <View style={[styles.content, { backgroundColor: c.bg2, borderColor: c.border, paddingTop: insets.top + 12 }]}>
      <View style={styles.brand}>
        <Logo size={34} />
        <T size={22} weight="800" style={{ flex: 1 }}>
          Overview<T size={22} weight="800" color={c.accent}>Arr</T>
        </T>
        <IconButton icon="settings-outline" label="Settings" onPress={() => go('/settings')} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
        <NavItem href="/" icon="grid-outline" label="Dashboard" />
        <NavItem href="/flow" icon="git-network-outline" label="Download flow" />

        <View style={styles.sectionHead}>
          <T size={18} weight="700" style={{ flex: 1 }}>
            Services
          </T>
          {services.length > 1 && (
            <IconButton icon={arranging ? 'checkmark' : 'swap-vertical'} label="Reorder services" onPress={() => setArranging((a) => !a)} />
          )}
          <IconButton icon="add" label="Add service" onPress={() => go('/service-form')} />
        </View>

        {services.length === 0 && (
          <T muted size={14} style={{ paddingHorizontal: 18, lineHeight: 20 }}>
            No services yet. Tap + to connect Jellyfin, NZBGet, Sonarr, Radarr or Jellyseerr.
          </T>
        )}

        {services.map((s, i) => {
          const href = `/service/${s.id}`;
          const on = path.startsWith(href);
          return (
            <Pressable
              key={s.id}
              onPress={() => !arranging && go(href)}
              style={[styles.item, on && { backgroundColor: c.accentSoft }]}
            >
              <ServiceBadge type={s.type} size={26} />
              <T size={16} weight={on ? '700' : '500'} color={on ? c.accent : c.text} style={{ flex: 1 }} numberOfLines={1}>
                {s.name}
              </T>
              {arranging && (
                <View style={{ flexDirection: 'row' }}>
                  <IconButton icon="chevron-up" size={18} disabled={i === 0} onPress={() => move(s.id, -1)} label="Move up" />
                  <IconButton icon="chevron-down" size={18} disabled={i === services.length - 1} onPress={() => move(s.id, 1)} label="Move down" />
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  content: { flex: 1, borderRightWidth: 1, borderTopRightRadius: 28, borderBottomRightRadius: 28, paddingHorizontal: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, marginBottom: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, marginTop: 20, marginBottom: 4 },
});
