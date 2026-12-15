import { View } from 'react-native';
import { Card, IconButton, T } from '../../components/ui';
import { Ionicons } from '@expo/vector-icons';
import { useServices } from '../../lib/services';
import { useTheme } from '../../lib/theme';
import type { Service } from '../../lib/types';
import { orderedTabs } from './tabs';

export function ArrangeTabs({ service }: { service: Service }) {
  const { c } = useTheme();
  const { upsert } = useServices();
  const tabs = orderedTabs(service).filter((t) => t.key !== 'more');
  const move = (i: number, d: -1 | 1) => {
    const keys = tabs.map((t) => t.key);
    [keys[i], keys[i + d]] = [keys[i + d], keys[i]];
    upsert({ ...service, tabOrder: keys });
  };
  return (
    <>
      <T muted>The first tab opens when you pick {service.name}. More always stays last.</T>
      <Card>
        {tabs.map((t, i) => (
          <View key={t.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16, paddingRight: 6, paddingVertical: 6, borderBottomWidth: i === tabs.length - 1 ? 0 : 1, borderBottomColor: c.border }}>
            <Ionicons name={t.icon} size={22} color={c.accent} />
            <T size={16} weight="600" style={{ flex: 1 }}>
              {t.label}
            </T>
            <IconButton icon="chevron-up" disabled={i === 0} onPress={() => move(i, -1)} label={`Move ${t.label} up`} />
            <IconButton icon="chevron-down" disabled={i === tabs.length - 1} onPress={() => move(i, 1)} label={`Move ${t.label} down`} />
          </View>
        ))}
      </Card>
    </>
  );
}
