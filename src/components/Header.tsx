import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from './Drawer';
import { T } from './ui';
import { useTheme } from '../lib/theme';

export function Header({
  title,
  subtitle,
  badge,
  right,
  back,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  right?: ReactNode;
  /** Show a back chevron instead of the menu button. */
  back?: () => void;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const drawer = useDrawer();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6 }]}>
      <View style={styles.side}>
        <Pressable
          accessibilityLabel={back ? 'Back' : 'Open menu'}
          onPress={back ?? drawer.open}
          style={({ pressed }) => [styles.round, { borderColor: c.border, opacity: pressed ? 0.6 : 1 }]}
        >
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <Ionicons name={back ? 'chevron-back' : 'menu'} size={24} color={c.accent} />
        </Pressable>
        {badge}
      </View>
      <View style={styles.center}>
        <T size={18} weight="700" numberOfLines={1}>
          {title}
        </T>
        {subtitle && (
          <T size={12} muted numberOfLines={1}>
            {subtitle}
          </T>
        )}
      </View>
      <View style={[styles.side, { justifyContent: 'flex-end' }]}>
        {right && <View style={[styles.rightPill, { borderColor: c.border }]}>{right}</View>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 10 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 110 },
  center: { flex: 1, alignItems: 'center' },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rightPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, paddingHorizontal: 2 },
});
