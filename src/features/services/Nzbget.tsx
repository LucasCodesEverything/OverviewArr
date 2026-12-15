import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Button, Card, EmptyState, ErrorNote, IconButton, ListRow, Loading, Pill, Progress, SearchBar, StatRow, T } from '../../components/ui';
import { nzbget } from '../../lib/api';
import { configGroup, isPostProcessing, type NzbGroup } from '../../lib/api/nzbget';
import { formatBytes, formatDuration, formatSpeed, relativeTime } from '../../lib/format';
import { SERVICE_META } from '../../lib/serviceMeta';
import { useTheme } from '../../lib/theme';
import { useQuery } from '../../lib/useQuery';
import type { Service } from '../../lib/types';

const GREEN = SERVICE_META.nzbget.color;
const MB = 1024 * 1024;

function statusLabel(g: NzbGroup) {
  if (isPostProcessing(g.Status)) return g.Status.replace(/^PP_/, '').replace(/_/g, ' ').toLowerCase();
  return g.Status.toLowerCase();
}

export function NzbQueue({ service, adding, onAdded }: { service: Service; adding: boolean; onAdded: () => void }) {
  const { c } = useTheme();
  const api = nzbget(service);
  const [term, setTerm] = useState('');
  const [openId, setOpenId] = useState<number>();
  const q = useQuery(`nzb-queue:${service.id}`, async () => ({ status: await api.status(), queue: await api.queue() }), 2000);

  if (q.loading) return <Loading label="Loading downloads…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const { status, queue } = q.data!;
  const list = queue.filter((g) => !term || g.NZBName.toLowerCase().includes(term.toLowerCase()));
  const act = async (fn: Promise<unknown> | void) => {
    await fn;
    q.refresh();
  };

  return (
    <>
      {adding && <AddNzb service={service} onDone={() => { onAdded(); q.refresh(); }} />}
      <SearchBar value={term} onChange={setTerm} placeholder="Search downloads" />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size={15} style={{ flex: 1 }}>
          {queue.length} download{queue.length === 1 ? '' : 's'} · {formatBytes(status.RemainingSizeMB * MB)} left
        </T>
        <Button
          small
          variant={status.DownloadPaused ? 'primary' : 'ghost'}
          icon={status.DownloadPaused ? 'play' : 'pause'}
          title={status.DownloadPaused ? 'Resume all' : 'Pause all'}
          onPress={() => act(status.DownloadPaused ? api.resumeAll() : api.pauseAll())}
        />
      </View>
      <StatRow
        items={[
          { value: formatSpeed(status.DownloadRate), label: 'Download', color: status.DownloadRate ? GREEN : undefined },
          { value: formatBytes(status.FreeDiskSpaceMB * MB, 2), label: 'Free space' },
          { value: status.DownloadPaused ? 'Paused' : 'Running', label: 'Queue', color: status.DownloadPaused ? c.warning : undefined },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon="arrow-down-circle-outline" title="No downloads" body="Add an NZB with + or let Sonarr and Radarr send one." />
      ) : (
        <Card>
          {list.map((g, i) => {
            const pct = g.FileSizeMB ? (g.DownloadedSizeMB / g.FileSizeMB) * 100 : 0;
            const open = openId === g.NZBID;
            const eta = status.DownloadRate && g.Status === 'DOWNLOADING' ? formatDuration((g.RemainingSizeMB * MB) / status.DownloadRate) : undefined;
            return (
              <Pressable
                key={g.NZBID}
                onPress={() => setOpenId(open ? undefined : g.NZBID)}
                style={{ padding: 14, gap: 8, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: c.border }}
              >
                <T weight="600" numberOfLines={open ? 3 : 1}>
                  {g.NZBName}
                </T>
                <Progress value={pct} color={g.Status === 'PAUSED' ? c.muted : GREEN} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Pill label={statusLabel(g)} color={g.Status === 'PAUSED' ? c.muted : g.Status === 'DOWNLOADING' ? GREEN : c.warning} />
                  {g.Category ? <Pill label={g.Category} color={c.muted} /> : null}
                  <T size={12} muted style={{ flex: 1, textAlign: 'right' }}>
                    {formatBytes(g.DownloadedSizeMB * MB)} / {formatBytes(g.FileSizeMB * MB)}
                    {eta ? ` · ${eta}` : ''}
                  </T>
                </View>
                {open && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    {g.Status === 'PAUSED' ? (
                      <Button small variant="ghost" icon="play" title="Resume" onPress={() => act(api.editQueue('GroupResume', [g.NZBID]))} />
                    ) : (
                      <Button small variant="ghost" icon="pause" title="Pause" onPress={() => act(api.editQueue('GroupPause', [g.NZBID]))} />
                    )}
                    <Button small variant="ghost" icon="arrow-up" title="Move to top" onPress={() => act(api.editQueue('GroupMoveTop', [g.NZBID]))} />
                    <Button small variant="danger" icon="trash" title="Delete" onPress={() => act(api.editQueue('GroupDelete', [g.NZBID]))} />
                  </View>
                )}
              </Pressable>
            );
          })}
        </Card>
      )}
    </>
  );
}

function AddNzb({ service, onDone }: { service: Service; onDone: () => void }) {
  const { c } = useTheme();
  const api = nzbget(service);
  const [url, setUrl] = useState('');
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();
  const cats = useQuery(`nzb-cats:${service.id}`, async () => configGroup(await api.config(), 'Category').map((x) => x.Name));
  return (
    <Card style={{ padding: 14, gap: 10, borderColor: GREEN + '55' }}>
      <T weight="700">Add NZB from a link</T>
      <TextInput
        value={url}
        onChangeText={setUrl}
        placeholder="https://indexer/getnzb/…"
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={{ color: c.text, backgroundColor: c.cardStrong, borderRadius: 12, padding: 12 }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(cats.data ?? []).map((name) => (
          <Pressable key={name} onPress={() => setCat(cat === name ? '' : name)}>
            <Pill label={name} color={cat === name ? GREEN : c.muted} />
          </Pressable>
        ))}
      </View>
      {err && <T size={13} color={c.danger}>{err}</T>}
      <Button
        title="Add to queue"
        icon="add"
        loading={busy}
        disabled={!/^https?:\/\//.test(url)}
        onPress={async () => {
          setBusy(true);
          setErr(undefined);
          try {
            await api.addUrl(url.trim(), cat);
            onDone();
          } catch (e: any) {
            setErr(e.message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </Card>
  );
}

export function NzbHistoryTab({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = nzbget(service);
  const [term, setTerm] = useState('');
  const [failedOnly, setFailedOnly] = useState(false);
  const q = useQuery(`nzb-hist:${service.id}`, () => api.history(), 15000);
  if (q.loading) return <Loading label="Loading history…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const list = (q.data ?? [])
    .filter((h) => !term || h.Name.toLowerCase().includes(term.toLowerCase()))
    .filter((h) => !failedOnly || !h.Status.startsWith('SUCCESS'));
  return (
    <>
      <SearchBar value={term} onChange={setTerm} placeholder="Search history" />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T size={18} weight="700" style={{ flex: 1 }}>
          History
        </T>
        <T size={12} muted>
          {list.length} shown
        </T>
        <IconButton icon={failedOnly ? 'alert-circle' : 'filter'} label="Only failed" color={failedOnly ? c.danger : c.accent} onPress={() => setFailedOnly((f) => !f)} />
      </View>
      {list.length === 0 ? (
        <EmptyState icon="time-outline" title="No history" body="Change the filter or wait for a download to finish." />
      ) : (
        <Card>
          {list.map((h, i) => {
            const ok = h.Status.startsWith('SUCCESS');
            return (
              <ListRow
                key={h.NZBID}
                icon={ok ? 'checkmark-circle' : h.Status.startsWith('DELETED') ? 'remove-circle' : 'close-circle'}
                iconColor={ok ? GREEN : h.Status.startsWith('DELETED') ? c.muted : c.danger}
                title={h.Name}
                subtitle={`${h.Status.replace('/', ' · ').toLowerCase()} · ${formatBytes(h.FileSizeMB * MB)} · ${relativeTime(h.HistoryTime * 1000)}`}
                last={i === list.length - 1}
              />
            );
          })}
        </Card>
      )}
    </>
  );
}

export function NzbCategories({ service }: { service: Service }) {
  const api = nzbget(service);
  const q = useQuery(`nzb-config:${service.id}`, () => api.config());
  if (q.loading) return <Loading label="Loading categories…" />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const cats = configGroup(q.data!, 'Category');
  if (!cats.length) return <EmptyState icon="folder-outline" title="No categories" body="Add categories in NZBGet's settings." />;
  return (
    <Card>
      {cats.map((cat, i) => (
        <ListRow key={cat.Name + i} icon="folder" iconColor={GREEN} title={cat.Name} subtitle={cat.DestDir || 'Default folder'} last={i === cats.length - 1} />
      ))}
    </Card>
  );
}

// ---- "More" sub-pages ----

export function NzbMessages({ service }: { service: Service }) {
  const { c } = useTheme();
  const q = useQuery(`nzb-log:${service.id}`, () => nzbget(service).log(), 10000);
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const logs = [...(q.data ?? [])].sort((a, b) => b.Time - a.Time);
  if (!logs.length) return <EmptyState icon="document-text-outline" title="No messages" />;
  const col = { ERROR: c.danger, WARNING: c.warning, INFO: GREEN, DETAIL: c.muted, DEBUG: c.muted } as const;
  return (
    <Card>
      {logs.map((l, i) => (
        <View key={l.ID} style={{ padding: 12, gap: 4, borderBottomWidth: i === logs.length - 1 ? 0 : 1, borderBottomColor: c.border }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Pill label={l.Kind} color={col[l.Kind] ?? c.muted} />
            <T size={12} muted>
              {relativeTime(l.Time * 1000)}
            </T>
          </View>
          <T size={14}>{l.Text}</T>
        </View>
      ))}
    </Card>
  );
}

export function NzbHealth({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = nzbget(service);
  const q = useQuery(`nzb-health:${service.id}`, async () => ({ status: await api.status(), log: await api.log(100), history: await api.history() }));
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const { status, log, history } = q.data!;
  const lowDisk = status.FreeDiskSpaceMB < 20 * 1024;
  const errors = log.filter((l) => l.Kind === 'ERROR');
  const failed = history.filter((h) => h.Status.startsWith('FAILURE'));
  const checks = [
    { ok: true, title: 'Connection', body: `Reached ${service.url}` },
    { ok: !lowDisk, title: 'Disk space', body: `${formatBytes(status.FreeDiskSpaceMB * MB, 2)} free${lowDisk ? ' — running low' : ''}` },
    { ok: !errors.length, title: 'Errors in log', body: errors.length ? errors[0].Text : 'No errors reported' },
    { ok: !failed.length, title: 'Failed downloads', body: failed.length ? `${failed.length} in history, latest: ${failed[0].Name}` : 'None in history' },
  ];
  return (
    <Card>
      {checks.map((ch, i) => (
        <ListRow key={ch.title} icon={ch.ok ? 'checkmark-circle' : 'warning'} iconColor={ch.ok ? GREEN : c.warning} title={ch.title} subtitle={ch.body} last={i === checks.length - 1} />
      ))}
    </Card>
  );
}

export function NzbStatusPage({ service }: { service: Service }) {
  const api = nzbget(service);
  const q = useQuery(`nzb-sys:${service.id}`, async () => ({ status: await api.status(), version: await api.version() }), 5000);
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const { status, version } = q.data!;
  return (
    <Card>
      <ListRow title="Version" subtitle={`NZBGet ${version}`} />
      <ListRow title="Address" subtitle={service.url} />
      <ListRow title="Uptime" subtitle={formatDuration(status.UpTimeSec)} />
      <ListRow title="Threads" subtitle={String(status.ThreadCount)} />
      <ListRow title="Speed limit" subtitle={status.DownloadLimit ? formatSpeed(status.DownloadLimit) : 'Unlimited'} />
      <ListRow title="Post-processing jobs" subtitle={String(status.PostJobCount)} last />
    </Card>
  );
}

export function NzbServers({ service }: { service: Service }) {
  const { c } = useTheme();
  const q = useQuery(`nzb-config:${service.id}`, () => nzbget(service).config());
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const servers = configGroup(q.data!, 'Server');
  if (!servers.length) return <EmptyState icon="server-outline" title="No news servers" />;
  return (
    <Card>
      {servers.map((s, i) => (
        <ListRow
          key={i}
          icon="server"
          iconColor={s.Active === 'yes' ? GREEN : c.muted}
          title={s.Name || s.Host}
          subtitle={`${s.Host}:${s.Port} · ${s.Connections} connections${s.Encryption === 'yes' ? ' · SSL' : ''}`}
          right={<Pill label={s.Active === 'yes' ? 'Active' : 'Off'} color={s.Active === 'yes' ? GREEN : c.muted} />}
          last={i === servers.length - 1}
        />
      ))}
    </Card>
  );
}

export function NzbRss({ service }: { service: Service }) {
  const q = useQuery(`nzb-config:${service.id}`, () => nzbget(service).config());
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const feeds = configGroup(q.data!, 'Feed');
  if (!feeds.length) return <EmptyState icon="radio-outline" title="No RSS feeds" body="Sonarr and Radarr usually handle this instead." />;
  return (
    <Card>
      {feeds.map((f, i) => (
        <ListRow key={i} icon="radio" iconColor="#FB923C" title={f.Name || 'Feed'} subtitle={`${f.URL}\nEvery ${f.Interval} min`} last={i === feeds.length - 1} />
      ))}
    </Card>
  );
}

export function NzbPrefs({ service }: { service: Service }) {
  const { c } = useTheme();
  const api = nzbget(service);
  const q = useQuery(`nzb-status:${service.id}`, () => api.status());
  const [limit, setLimit] = useState('');
  if (q.loading) return <Loading />;
  if (q.error) return <ErrorNote error={q.error} onRetry={q.refresh} />;
  const st = q.data!;
  const presets = [0, 1, 5, 10, 25, 50];
  return (
    <>
      <Card style={{ padding: 16, gap: 12 }}>
        <T weight="700">Speed limit</T>
        <T muted size={13}>
          Currently {st.DownloadLimit ? formatSpeed(st.DownloadLimit) : 'unlimited'}.
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {presets.map((p) => (
            <Button key={p} small variant={st.DownloadLimit === p * MB ? 'primary' : 'ghost'} title={p ? `${p} MB/s` : 'Unlimited'} onPress={() => api.setRate(p * 1024).then(q.refresh)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={limit}
            onChangeText={setLimit}
            placeholder="Custom MB/s"
            placeholderTextColor={c.muted}
            keyboardType="decimal-pad"
            style={{ flex: 1, color: c.text, backgroundColor: c.cardStrong, borderRadius: 12, padding: 12 }}
          />
          <Button small title="Set" disabled={!(+limit >= 0) || !limit} onPress={() => api.setRate(Math.round(+limit * 1024)).then(q.refresh)} />
        </View>
      </Card>
      <Card style={{ padding: 16, gap: 12 }}>
        <T weight="700">Queue</T>
        <Button
          icon={st.DownloadPaused ? 'play' : 'pause'}
          variant={st.DownloadPaused ? 'primary' : 'ghost'}
          title={st.DownloadPaused ? 'Resume downloading' : 'Pause downloading'}
          onPress={() => (st.DownloadPaused ? api.resumeAll() : api.pauseAll()).then(q.refresh)}
        />
      </Card>
    </>
  );
}
