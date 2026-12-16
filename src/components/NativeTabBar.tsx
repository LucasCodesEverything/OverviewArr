import { NativeTabs } from 'expo-router/native-tabs';
import type { ReactNode } from 'react';
import { useTheme } from '../lib/theme';
import type { TabDef } from '../features/services/tabs';

/** The system tab bar (UITabBar / Material bottom navigation), tinted with the app's accent. */
export function NativeTabBar({ tabs, children }: { tabs: { name: string; tab?: TabDef }[]; children?: ReactNode }) {
  const { c } = useTheme();
  return (
    <NativeTabs tintColor={c.accent} iconColor={{ default: c.muted, selected: c.accent }} labelStyle={{ default: { color: c.muted }, selected: { color: c.accent } }} indicatorColor={c.accentSoft} backgroundColor={c.bg2} blurEffect="systemChromeMaterialDark" minimizeBehavior="onScrollDown">
      {tabs.map(({ name, tab }) => (
        <NativeTabs.Trigger key={name} name={name} hidden={!tab} contentStyle={{ backgroundColor: c.bg }}>
          <NativeTabs.Trigger.Label>{tab?.label ?? ''}</NativeTabs.Trigger.Label>
          {tab && <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />}
        </NativeTabs.Trigger>
      ))}
      {children}
    </NativeTabs>
  );
}
