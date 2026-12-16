import { Stack } from 'expo-router';
import { base } from '../../../lib/theme';

export default function ServiceLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: base.bg } }} />;
}
