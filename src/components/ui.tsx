import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  type ScrollViewProps,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { SERVICE_META } from '../lib/serviceMeta';
import type { ServiceType } from '../lib/types';

export type IconName = keyof typeof Ionicons.glyphMap;

export function Background({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <LinearGradient
        colors={[c.bg2, c.bg, c.bg]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
      />
      <LinearGradient
        colors={[c.glow + '26', 'transparent']}
        style={[StyleSheet.absoluteFill, { height: 420 }]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.9 }}
      />
      {children}
    </View>
  );
}

export function T({
  children,
  style,
  size = 15,
  weight = '400',
  color,
  muted,
  numberOfLines,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  size?: number;
  weight?: TextStyle['fontWeight'];
  color?: string;
  muted?: boolean;
  numberOfLines?: number;
}) {
  const { c } = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ color: color ?? (muted ? c.muted : c.text), fontSize: size, fontWeight: weight }, style]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: c.card, borderColor: c.border, borderWidth: 1, borderRadius: c.radius, overflow: 'hidden' },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  color,
  size = 22,
  disabled,
  label,
}: {
  icon: IconName;
  onPress?: () => void;
  color?: string;
  size?: number;
  disabled?: boolean;
  label?: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      hitSlop={8}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={size} color={color ?? c.accent} />
    </Pressable>
  );
}

export function ServiceBadge({ type, size = 30 }: { type: ServiceType; size?: number }) {
  const m = SERVICE_META[type];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: m.color + '26',
        borderColor: m.color + '66',
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={m.icon as IconName} size={size * 0.55} color={m.color} />
    </View>
  );
}

/** Row of stats with dividers, e.g. Idle · 1.81 TB · Running */
export function StatRow({ items, style }: { items: { value: string; label: string; color?: string }[]; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Card style={[{ flexDirection: 'row', paddingVertical: 12 }, style]}>
      {items.map((it, i) => (
        <View
          key={it.label}
          style={{
            flex: 1,
            alignItems: 'center',
            borderLeftWidth: i ? 1 : 0,
            borderLeftColor: c.border,
            paddingHorizontal: 4,
          }}
        >
          <T size={20} weight="700" color={it.color} numberOfLines={1}>
            {it.value}
          </T>
          <T size={11} muted style={{ marginTop: 2 }} numberOfLines={1}>
            {it.label}
          </T>
        </View>
      ))}
    </Card>
  );
}

export function SectionTitle({ title, onPress, right }: { title: string; onPress?: () => void; right?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.sectionTitle}>
      <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <T size={21} weight="700">
          {title}
        </T>
        {onPress && <Ionicons name="chevron-forward" size={18} color={c.accent} style={{ marginLeft: 6 }} />}
      </Pressable>
      {right}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { borderColor: c.muted }]}>
        <Ionicons name={icon} size={26} color={c.muted} />
      </View>
      <T size={20} weight="700" style={{ marginTop: 14, textAlign: 'center' }}>
        {title}
      </T>
      {body && (
        <T muted style={{ marginTop: 6, textAlign: 'center', maxWidth: 280, lineHeight: 20 }}>
          {body}
        </T>
      )}
      {action && <View style={{ marginTop: 18 }}>{action}</View>}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40 }}>
      <ActivityIndicator color={c.accent} />
      {label && (
        <T muted size={13} style={{ marginTop: 10 }}>
          {label}
        </T>
      )}
    </View>
  );
}

export function ErrorNote({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <Card style={{ padding: 16, borderColor: c.danger + '55', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Ionicons name="warning" size={22} color={c.danger} />
      <View style={{ flex: 1 }}>
        <T weight="600">Can't load this</T>
        <T muted size={13} style={{ marginTop: 2 }}>
          {error.message}
        </T>
      </View>
      {onRetry && <Button title="Retry" small variant="ghost" onPress={onRetry} />}
    </Card>
  );
}

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  small,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: 'primary' | 'ghost' | 'danger';
  small?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = variant === 'primary' ? c.accent : variant === 'danger' ? c.danger + '22' : c.cardStrong;
  const fg = variant === 'primary' ? '#14110C' : variant === 'danger' ? c.danger : c.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          paddingVertical: small ? 8 : 14,
          paddingHorizontal: small ? 14 : 20,
          borderRadius: 999,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        icon && <Ionicons name={icon} size={small ? 15 : 18} color={fg} />
      )}
      <T color={fg} weight="700" size={small ? 13 : 16}>
        {title}
      </T>
    </Pressable>
  );
}

export function ListRow({
  icon,
  iconColor,
  title,
  subtitle,
  right,
  onPress,
  last,
}: {
  icon?: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const { c } = useTheme();
  const col = iconColor ?? c.accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: c.border, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      {icon && (
        <View style={[styles.rowIcon, { backgroundColor: col + '1F' }]}>
          <Ionicons name={icon} size={20} color={col} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T size={16} weight="600" numberOfLines={1}>
          {title}
        </T>
        {subtitle && (
          <T size={13} muted numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </T>
        )}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={18} color={c.muted} />)}
    </Pressable>
  );
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (s: string) => void; placeholder: string }) {
  const { c } = useTheme();
  return (
    <View style={[styles.search, { backgroundColor: c.card, borderColor: c.border }]}>
      <Ionicons name="search" size={17} color={c.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        style={{ flex: 1, color: c.text, fontSize: 15, paddingVertical: 0 }}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />
    </View>
  );
}

export function Progress({ value, color, height = 5 }: { value: number; color?: string; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: c.cardStrong, overflow: 'hidden' }}>
      <View
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, height, borderRadius: height, backgroundColor: color ?? c.accent }}
      />
    </View>
  );
}

export function Pill({ label, color, icon }: { label: string; color?: string; icon?: IconName }) {
  const { c } = useTheme();
  const col = color ?? c.accent;
  return (
    <View style={[styles.pill, { backgroundColor: col + '22' }]}>
      {icon && <Ionicons name={icon} size={11} color={col} />}
      <T size={11} weight="700" color={col}>
        {label}
      </T>
    </View>
  );
}

/** Poster with graceful fallback to a tinted tile with initials. */
export function Poster({
  uri,
  headers,
  title,
  width = 130,
  ratio = 1.5,
  progress,
}: {
  uri?: string;
  headers?: Record<string, string>;
  title: string;
  width?: number;
  ratio?: number;
  progress?: number;
}) {
  const { c } = useTheme();
  const hue = [...title].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360;
  const initials = title
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (
    <View style={{ width, height: width * ratio, borderRadius: 14, overflow: 'hidden', backgroundColor: c.cardStrong }}>
      <LinearGradient
        colors={[`hsl(${hue},45%,32%)`, `hsl(${(hue + 40) % 360},50%,14%)`]}
        style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
      >
        <T size={width / 4} weight="800" color="rgba(255,255,255,0.55)">
          {initials}
        </T>
      </LinearGradient>
      {uri && (
        <Image
          source={{ uri, headers }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
        />
      )}
      {progress != null && (
        <View style={{ position: 'absolute', left: 8, right: 8, bottom: 8 }}>
          <Progress value={progress} height={4} />
        </View>
      )}
    </View>
  );
}

export function Scroll({
  children,
  onRefresh,
  refreshing = false,
  ...rest
}: ScrollViewProps & { onRefresh?: () => void; refreshing?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      {...rest}
      contentContainerStyle={[{ paddingHorizontal: 18, paddingBottom: insets.bottom + 110, gap: 14 }, rest.contentContainerStyle]}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} /> : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

/** Small pulsing dot, used for live states. */
export function LiveDot({ color, size = 8 }: { color: string; size?: number }) {
  const v = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v]);
  return <Animated.View style={{ width: size, height: size, borderRadius: size, backgroundColor: color, opacity: v }} />;
}

const styles = StyleSheet.create({
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  empty: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 24 },
  emptyIcon: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 11 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
});
