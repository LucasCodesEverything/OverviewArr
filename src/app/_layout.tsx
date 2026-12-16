import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DrawerProvider } from '../components/Drawer';
import { ServicesProvider } from '../lib/services';
import { base, ThemeProvider } from '../lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ServicesProvider>
          <DrawerProvider>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: base.bg }, animation: 'fade' }}>
              <Stack.Screen name="service-form" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              {/* One screen per service, so switching services starts on that service's first tab. */}
              <Stack.Screen name="service/[id]" getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            </Stack>
          </DrawerProvider>
        </ServicesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
