import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Platform, Pressable, StyleSheet, UIManager, View } from 'react-native';
import { Card, LiveDot, Progress, ServiceBadge, T } from '../../components/ui';
import { SERVICE_META } from '../../lib/serviceMeta';
import { useTheme } from '../../lib/theme';
import type { ServiceType } from '../../lib/types';
import type { Stage } from './stages';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

/** A vertical pipe between two stages; dots travel down it while something is moving through. */
function Connector({ active, color }: { active: boolean; color: string }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [active, t]);
  const H = 34;
  return (
    <View style={{ height: H, alignItems: 'center' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: active ? color + '55' : 'rgba(255,255,255,0.08)' }} />
      {active &&
        [0, 0.5].map((offset) => (
          <Animated.View
            key={offset}
            style={{
              position: 'absolute',
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: color,
              shadowColor: color,
              shadowOpacity: 0.9,
              shadowRadius: 6,
              transform: [
                {
                  translateY: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [offset * H - 4, offset * H + H - 4],
                  }),
                },
              ],
              opacity: t.interpolate({ inputRange: [0, 0.5 - offset / 2, 1], outputRange: [1, 1, offset ? 0 : 1] }),
            }}
          />
        ))}
      <Ionicons name="chevron-down" size={14} color={active ? color : 'rgba(255,255,255,0.15)'} style={{ position: 'absolute', bottom: -5 }} />
    </View>
  );
}

function StageNode({ stage, connected, color }: { stage: Stage; connected: boolean; color: string }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(stage.key === 'downloading');
  const n = stage.items.length;
  const live = stage.key === 'downloading' && n > 0;
  const problems = stage.items.filter((i) => i.problem).length;
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => !o);
  };
  return (
    <Card style={[{ borderColor: n ? color + '55' : c.border, opacity: connected ? 1 : 0.45 }]}>
      <Pressable onPress={toggle} disabled={!n} style={styles.nodeHead}>
        <View style={[styles.nodeIcon, { backgroundColor: (n ? color : c.muted) + '22' }]}>
          <Ionicons name={stage.icon} size={22} color={n ? color : c.muted} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T size={16} weight="700">
              {stage.title}
            </T>
            {live && <LiveDot color={color} />}
            {problems > 0 && <Ionicons name="warning" size={14} color={c.warning} />}
          </View>
          <T size={12} muted numberOfLines={1}>
            {connected ? stage.caption : `Connect ${stage.types.map((t) => SERVICE_META[t].label).join(' or ')} to track this step`}
          </T>
        </View>
        <View style={styles.serviceStack}>
          {[...new Set(stage.types as ServiceType[])].slice(0, 3).map((t, i) => (
            <View key={t} style={{ marginLeft: i ? -8 : 0 }}>
              <ServiceBadge type={t} size={20} />
            </View>
          ))}
        </View>
        <View style={[styles.count, { backgroundColor: n ? color : c.cardStrong }]}>
          <T size={15} weight="800" color={n ? '#111' : c.muted}>
            {n}
          </T>
        </View>
      </Pressable>
      {open && n > 0 && (
        <View style={{ paddingHorizontal: 14, paddingBottom: 12, gap: 10 }}>
          {stage.items.map((i) => (
            <View key={i.id} style={{ gap: 5, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ServiceBadge type={i.service.type} size={18} />
                <T weight="600" numberOfLines={1} style={{ flex: 1 }}>
                  {i.title}
                </T>
                {i.progress != null && stage.key !== 'importing' && (
                  <T size={12} muted>
                    {Math.round(i.progress)}%
                  </T>
                )}
              </View>
              {i.detail && (
                <T size={12} muted numberOfLines={1}>
                  {i.detail}
                </T>
              )}
              {i.problem && (
                <T size={12} color={c.warning} numberOfLines={2}>
                  {i.problem}
                </T>
              )}
              {i.progress != null && (stage.key === 'downloading' || stage.key === 'queued') && (
                <Progress value={i.progress} color={color} height={4} />
              )}
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const STAGE_COLORS = ['#818CF8', '#38BDF8', '#4ADE80', '#FBBF24', '#FB923C', '#C084FC'];

export function FlowChart({ stages, connectedTypes }: { stages: Stage[]; connectedTypes: Set<ServiceType> }) {
  return (
    <View>
      {stages.map((s, i) => {
        const connected = s.types.some((t) => connectedTypes.has(t));
        const next = stages[i + 1];
        return (
          <View key={s.key}>
            <StageNode stage={s} connected={connected} color={STAGE_COLORS[i]} />
            {next && <Connector active={s.items.length > 0 || next.items.length > 0} color={STAGE_COLORS[i + 1]} />}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nodeHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  nodeIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  serviceStack: { flexDirection: 'row' },
  count: { minWidth: 34, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});
