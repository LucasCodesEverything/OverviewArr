import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Header } from '../components/Header';
import { Logo } from '../components/Logo';
import { Background, Button, Card, ListRow, Scroll, ServiceBadge, T } from '../components/ui';
import { useServices } from '../lib/services';
import { ACCENTS, useTheme } from '../lib/theme';

export default function Settings() {
  const { c, accent, setAccent } = useTheme();
  const { services, addDemo, remove } = useServices();
  const demos = services.filter((s) => s.id.startsWith('demo-'));
  return (
    <Background>
      <Header title="Settings" back={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Scroll>
        <T size={20} weight="700">
          Colour
        </T>
        <Card style={{ padding: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {ACCENTS.map((a) => (
            <Pressable key={a.key} onPress={() => setAccent(a.key)} style={{ alignItems: 'center', width: 70, gap: 6 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: a.main,
                  borderWidth: 3,
                  borderColor: accent.key === a.key ? c.text : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {accent.key === a.key && <Ionicons name="checkmark" size={22} color="#111" />}
              </View>
              <T size={12} muted={accent.key !== a.key}>
                {a.name}
              </T>
            </Pressable>
          ))}
        </Card>

        <T size={20} weight="700" style={{ marginTop: 6 }}>
          Services
        </T>
        <Card>
          {services.map((s) => (
            <ListRow key={s.id} title={s.name} subtitle={s.url} onPress={() => router.push(`/service-form?id=${s.id}`)} right={<ServiceBadge type={s.type} size={26} />} />
          ))}
          <ListRow icon="add-circle-outline" title="Add a service" onPress={() => router.push('/service-form')} last />
        </Card>
        {demos.length ? (
          <Button title="Remove demo services" variant="ghost" icon="trash-outline" onPress={async () => { for (const d of demos) await remove(d.id); }} />
        ) : (
          <Button title="Add demo services" variant="ghost" icon="sparkles-outline" onPress={addDemo} />
        )}

        <Card style={{ padding: 18, alignItems: 'center', gap: 8, marginTop: 10 }}>
          <Logo size={48} />
          <T size={18} weight="800">
            Overview<T size={18} weight="800" color={c.accent}>Arr</T>
          </T>
          <T size={13} muted>
            Version {Constants.expoConfig?.version ?? '1.0.0'} · free, no accounts, no tracking
          </T>
        </Card>
      </Scroll>
    </Background>
  );
}
