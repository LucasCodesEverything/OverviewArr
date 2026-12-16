import { Redirect, useGlobalSearchParams } from 'expo-router';
import { NativeTabBar } from '../../../../components/NativeTabBar';
import { Background, Loading } from '../../../../components/ui';
import { MORE_TAB, orderedTabs, TAB_SLOTS } from '../../../../features/services/tabs';
import { useServices } from '../../../../lib/services';

export default function ServiceTabsLayout() {
  const { id } = useGlobalSearchParams<{ id: string }>();
  const { services, ready } = useServices();
  if (!ready)
    return (
      <Background>
        <Loading />
      </Background>
    );
  const service = services.find((s) => s.id === id);
  if (!service) return <Redirect href="/" />;
  const tabs = orderedTabs(service);
  return (
    <NativeTabBar
      tabs={[...TAB_SLOTS.map((name, i) => ({ name, tab: tabs[i] })), { name: 'more', tab: MORE_TAB }]}
    />
  );
}
