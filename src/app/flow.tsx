import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { Header } from '../components/Header';
import { Background, Button, Card, EmptyState, IconButton, Loading, Scroll, StatRow, T } from '../components/ui';
import { loadStack } from '../features/dashboard/useStack';
import { FlowChart } from '../features/flow/FlowChart';
import { buildStages } from '../features/flow/stages';
import { formatSpeed } from '../lib/format';
import { useServices } from '../lib/services';
import { useTheme } from '../lib/theme';
import { useQuery } from '../lib/useQuery';

export default function FlowScreen() {
  const { c } = useTheme();
  const { services } = useServices();
  const sig = services.map((s) => s.id + s.url).join('|');
  const q = useQuery(
    `flow:${sig}`,
    () => loadStack(services, ['seerrRequests', 'arrQueue', 'arrLibrary', 'nzbQueue', 'nzbStatus', 'latest']),
    3000,
  );
  const stages = useMemo(() => (q.data ? buildStages(q.data) : []), [q.data]);
  const connected = useMemo(() => new Set(services.map((s) => s.type)), [services]);
  const inFlight = stages.filter((s) => s.key !== 'library' && s.key !== 'requested').reduce((a, s) => a + s.items.length, 0);
  const speed = q.data?.nzbStatus.reduce((a, x) => a + x.item.DownloadRate, 0) ?? 0;

  return (
    <Background>
      <Header
        title="Download flow"
        subtitle="Request to library"
        back={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        right={<IconButton icon="refresh" label="Refresh" onPress={q.refresh} />}
      />
      <Scroll onRefresh={q.refresh} refreshing={q.refreshing}>
        {services.length === 0 ? (
          <EmptyState
            icon="git-network-outline"
            title="Nothing to follow yet"
            body="Connect your services and this chart shows each download moving from request to your Jellyfin library."
            action={<Button title="Add a service" icon="add" onPress={() => router.push('/service-form')} />}
          />
        ) : !q.data ? (
          <Loading label="Following your downloads…" />
        ) : (
          <>
            <StatRow
              items={[
                { value: String(inFlight), label: 'In flight' },
                { value: formatSpeed(speed), label: 'Speed', color: speed ? c.accent : undefined },
                { value: String(stages.find((s) => s.key === 'library')?.items.length ?? 0), label: 'Arrived (2 days)' },
              ]}
            />
            {q.data.errors.length > 0 && (
              <Card style={{ padding: 12, borderColor: c.danger + '44' }}>
                <T size={13} muted>
                  Couldn't reach {q.data.errors.map((e) => e.service.name).join(', ')}, so some steps may be missing items.
                </T>
              </Card>
            )}
            <FlowChart stages={stages} connectedTypes={connected} />
            <View style={{ height: 10 }} />
            <T size={12} muted style={{ textAlign: 'center' }}>
              Tap a step to see what's in it. Updates every few seconds.
            </T>
          </>
        )}
      </Scroll>
    </Background>
  );
}
