import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { Header } from '../components/Header';
import { Background, Button, Card, Scroll, ServiceBadge, T } from '../components/ui';
import { testService } from '../lib/api';
import { SERVICE_META, SERVICE_TYPES } from '../lib/serviceMeta';
import { newId, useServices } from '../lib/services';
import { useTheme } from '../lib/theme';
import type { Service, ServiceType } from '../lib/types';

export default function ServiceForm() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ id?: string; type?: ServiceType }>();
  const { services, upsert } = useServices();
  const existing = services.find((s) => s.id === params.id);
  const [type, setType] = useState<ServiceType | undefined>(existing?.type ?? params.type);
  const [name, setName] = useState(existing?.name ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [apiKey, setApiKey] = useState(existing?.apiKey ?? '');
  const [username, setUsername] = useState(existing?.username ?? '');
  const [password, setPassword] = useState(existing?.password ?? '');
  const [test, setTest] = useState<{ ok: boolean; msg: string }>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (type && !existing) {
      setName((n) => n || SERVICE_META[type].label);
      setUrl((u) => u || `http://192.168.1.10:${SERVICE_META[type].defaultPort}`);
    }
  }, [type, existing]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const meta = type ? SERVICE_META[type] : undefined;

  const draft = (): Service => ({
    ...(existing ?? {}),
    id: existing?.id ?? newId(),
    type: type!,
    name: name.trim() || meta!.label,
    url: url.trim().replace(/\/+$/, ''),
    apiKey: apiKey.trim() || undefined,
    username: username.trim() || undefined,
    password: password || undefined,
  });

  const runTest = async () => {
    setBusy(true);
    setTest(undefined);
    try {
      setTest({ ok: true, msg: await testService(draft()) });
      return true;
    } catch (e: any) {
      setTest({ ok: false, msg: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async (skipTest = false) => {
    if (!skipTest && !(await runTest())) return;
    const s = draft();
    await upsert(s);
    router.replace(`/service/${s.id}`);
  };

  const field = (label: string, value: string, set: (v: string) => void, opts: { secure?: boolean; placeholder?: string; hint?: string; url?: boolean } = {}) => (
    <View style={{ gap: 6 }}>
      <T size={13} muted weight="600">
        {label}
      </T>
      <TextInput
        value={value}
        onChangeText={(v) => {
          set(v);
          setTest(undefined);
        }}
        placeholder={opts.placeholder}
        placeholderTextColor={c.faint}
        secureTextEntry={opts.secure}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={opts.url ? 'url' : 'default'}
        style={{ color: c.text, backgroundColor: c.cardStrong, borderRadius: 12, padding: 13, fontSize: 15 }}
      />
      {opts.hint && (
        <T size={12} muted>
          {opts.hint}
        </T>
      )}
    </View>
  );

  return (
    <Background>
      <Header title={existing ? 'Edit service' : 'Add a service'} back={close} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Scroll keyboardShouldPersistTaps="handled">
          {!type ? (
            <>
              <T muted>Pick what you want to connect. You can add as many as you like.</T>
              <Card>
                {SERVICE_TYPES.map((t, i) => (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 14,
                      padding: 14,
                      opacity: pressed ? 0.6 : 1,
                      borderBottomWidth: i === SERVICE_TYPES.length - 1 ? 0 : 1,
                      borderBottomColor: c.border,
                    })}
                  >
                    <ServiceBadge type={t} size={38} />
                    <View style={{ flex: 1 }}>
                      <T size={16} weight="700">
                        {SERVICE_META[t].label}
                      </T>
                      <T size={13} muted>
                        {SERVICE_META[t].blurb}
                      </T>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={c.muted} />
                  </Pressable>
                ))}
              </Card>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ServiceBadge type={type} size={44} />
                <View style={{ flex: 1 }}>
                  <T size={20} weight="800">
                    {meta!.label}
                  </T>
                  <T size={13} muted>
                    {meta!.blurb}
                  </T>
                </View>
                {!existing && <Button small variant="ghost" title="Change" onPress={() => setType(undefined)} />}
              </View>
              <Card style={{ padding: 16, gap: 14 }}>
                {field('Name', name, setName, { placeholder: meta!.label, hint: 'Shown in the menu, e.g. "Sonarr 4K".' })}
                {field('Address', url, setUrl, {
                  url: true,
                  placeholder: `http://192.168.1.10:${meta!.defaultPort}`,
                  hint: 'Include http:// or https:// and the port. A reverse-proxy URL works too.',
                })}
                {meta!.auth === 'apiKey'
                  ? field('API key', apiKey, setApiKey, { secure: true, hint: meta!.apiKeyHint ? `Find it in ${meta!.label}: ${meta!.apiKeyHint}` : undefined })
                  : (
                    <>
                      {field('Username', username, setUsername, { placeholder: 'nzbget' })}
                      {field('Password', password, setPassword, { secure: true, hint: 'ControlUsername / ControlPassword in NZBGet settings › Security.' })}
                    </>
                  )}
              </Card>
              {test && (
                <Card style={{ padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center', borderColor: (test.ok ? c.success : c.danger) + '66' }}>
                  <Ionicons name={test.ok ? 'checkmark-circle' : 'close-circle'} size={22} color={test.ok ? c.success : c.danger} />
                  <T style={{ flex: 1 }}>{test.ok ? `Connected to ${test.msg}` : test.msg}</T>
                </Card>
              )}
              <Button title="Test connection" variant="ghost" icon="pulse" loading={busy} disabled={!url} onPress={runTest} />
              <Button title={existing ? 'Save changes' : 'Test and add'} icon="checkmark" disabled={!url || busy} onPress={() => save()} />
              {test && !test.ok && <Button title="Save anyway" variant="ghost" onPress={() => save(true)} />}
              <T size={12} muted style={{ textAlign: 'center' }}>
                Keys and passwords are kept in this phone's secure storage and only sent to your own server.
              </T>
            </>
          )}
        </Scroll>
      </KeyboardAvoidingView>
    </Background>
  );
}
