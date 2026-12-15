import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, EmptyState, ErrorNote, Loading, Pill, Poster, StatRow, T } from '../../components/ui';
import { seerr } from '../../lib/api';
import { SEERR_MEDIA_STATUS, SEERR_STATUS } from '../../lib/api/seerr';
import { relativeTime } from '../../lib/format';
import { useTheme } from '../../lib/theme';
import { useQuery } from '../../lib/useQuery';
import type { Service } from '../../lib/types';

export function SeerrRequests({ service, filter }: { service: Service; filter: 'pending' | 'all' }) {
  const { c } = useTheme();
  const api = seerr(service);
  const [done, setDone] = useState<Record<number, string>>({});
  const q = useQuery(`seerr:${service.id}:${filter}`, async () => ({ count: await api.count(), list: await api.requests(filter) }), 30000);
  if (q.loading) return <Loading label="Loading requests…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const { count, list } = q.data!;
  return (
    <>
      <StatRow
        items={[
          { value: String(count.pending), label: 'Pending', color: count.pending ? c.accent : undefined },
          { value: String(count.processing), label: 'Processing' },
          { value: String(count.available), label: 'Available' },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon="hand-left-outline" title={filter === 'pending' ? 'Nothing to approve' : 'No requests'} body="New requests from Jellyseerr show up here." />
      ) : (
        <Card>
          {list.map((r, i) => {
            const status = done[r.id] ?? (r.status === 1 ? 'Pending' : r.status === 2 ? SEERR_MEDIA_STATUS[r.media.status] : SEERR_STATUS[r.status]);
            return (
              <View key={r.id} style={{ flexDirection: 'row', gap: 12, padding: 12, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: c.border }}>
                <Poster uri={api.poster(r.posterPath)} title={r.title ?? '?'} width={54} />
                <View style={{ flex: 1, gap: 4 }}>
                  <T weight="700" numberOfLines={1}>
                    {r.title ?? `TMDB ${r.media.tmdbId}`}
                  </T>
                  <T size={12} muted>
                    {r.type === 'tv' ? 'Series' : 'Movie'} · {r.requestedBy?.displayName ?? 'Someone'} · {relativeTime(r.createdAt)}
                  </T>
                  <Pill label={status} color={status === 'Available' ? c.success : status === 'Declined' ? c.danger : status === 'Pending' ? c.accent : '#38BDF8'} />
                  {r.status === 1 && !done[r.id] && (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      <Button small icon="checkmark" title="Approve" onPress={async () => { await api.approve(r.id); setDone({ ...done, [r.id]: 'Approved' }); }} />
                      <Button small variant="danger" icon="close" title="Decline" onPress={async () => { await api.decline(r.id); setDone({ ...done, [r.id]: 'Declined' }); }} />
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}
