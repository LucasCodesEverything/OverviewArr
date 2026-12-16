import { NativeTabBar } from '../../components/NativeTabBar';
import { Background, Loading } from '../../components/ui';
import { HOME_TABS, StackSnapProvider, WelcomeScreen } from '../../features/dashboard/HomeTabs';
import { useServices } from '../../lib/services';

export default function HomeLayout() {
  const { services, ready } = useServices();
  if (!ready)
    return (
      <Background>
        <Loading />
      </Background>
    );
  if (!services.length) return <WelcomeScreen />;
  return (
    <StackSnapProvider>
      <NativeTabBar tabs={HOME_TABS.map((t) => ({ name: t.route, tab: t }))} />
    </StackSnapProvider>
  );
}
