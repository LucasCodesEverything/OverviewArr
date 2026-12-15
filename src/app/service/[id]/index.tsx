import { Redirect, useLocalSearchParams } from 'expo-router';
import { Background, Loading } from '../../../components/ui';
import { ServiceScreen } from '../../../features/services/ServiceScreen';
import { useServices } from '../../../lib/services';

export default function ServiceRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, ready } = useServices();
  if (!ready)
    return (
      <Background>
        <Loading />
      </Background>
    );
  const service = services.find((s) => s.id === id);
  if (!service) return <Redirect href="/" />;
  // key: remount when switching between services so tab state resets.
  return <ServiceScreen key={service.id} service={service} />;
}
