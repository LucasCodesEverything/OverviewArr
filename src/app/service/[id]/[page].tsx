import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Header } from '../../../components/Header';
import { Background, Loading, Scroll, ServiceBadge } from '../../../components/ui';
import { ArrangeTabs } from '../../../features/services/ArrangeTabs';
import { findPage } from '../../../features/services/pages';
import { useServices } from '../../../lib/services';

export default function ServiceSubPage() {
  const { id, page } = useLocalSearchParams<{ id: string; page: string }>();
  const { services, ready } = useServices();
  const service = services.find((s) => s.id === id);
  if (!ready)
    return (
      <Background>
        <Loading />
      </Background>
    );
  if (!service) return <Redirect href="/" />;
  const sub = page === 'arrange' ? undefined : findPage(service.type, page);
  if (page !== 'arrange' && !sub) return <Redirect href={`/service/${service.id}`} />;
  return (
    <Background>
      <Header
        title={sub?.title ?? 'Arrange tabs'}
        subtitle={service.name}
        back={() => (router.canGoBack() ? router.back() : router.replace(`/service/${service.id}`))}
        right={<ServiceBadge type={service.type} size={30} />}
      />
      <Scroll>{sub ? sub.render(service) : <ArrangeTabs service={service} />}</Scroll>
    </Background>
  );
}
