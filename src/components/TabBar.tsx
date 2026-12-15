import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, type IconName } from './ui';
import { useTheme } from '../lib/theme';

export interface TabDef {
  key: string;
  label: string;
  icon: IconName;
}

export function TabBar({ tabs, active, onChange }: { tabs: TabDef[]; active: string; onChange: (k: string) => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.outer, { bottom: Math.max(insets.bottom, 12) }]}>
      <View style={[styles.bar, { borderColor: c.border }]}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,14,22,0.7)' }]} />
        {tabs.map((t) => {
          const on = t.key === active;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.selectionAsync();
                onChange(t.key);
              }}
              style={[styles.tab, on && { backgroundColor: c.accentSoft }]}
            >
              <Ionicons name={t.icon} size={22} color={on ? c.accent : c.text} />
              <T size={11} weight={on ? '700' : '500'} color={on ? c.accent : c.text} style={{ marginTop: 3 }}>
                {t.label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { position: 'absolute', left: 16, right: 16 },
  bar: {
    flexDirection: 'row',
    borderRadius: 32,
    borderWidth: 1,
    padding: 6,
    overflow: 'hidden',
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 26 },
});
