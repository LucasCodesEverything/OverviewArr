import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../lib/theme';

/** OverviewArr mark: a lens with a sweeping arc — "the whole stack at a glance". */
export function Logo({ size = 32 }: { size?: number }) {
  const { accent } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={accent.main} />
          <Stop offset="1" stopColor={accent.glow} />
        </LinearGradient>
      </Defs>
      <Circle cx="24" cy="24" r="20" stroke="url(#g)" strokeWidth="4" fill="none" opacity={0.35} />
      <Path d="M24 4 A20 20 0 0 1 44 24" stroke="url(#g)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <Path d="M8 30 Q24 10 40 30 Q24 44 8 30 Z" fill="url(#g)" opacity={0.9} />
      <Circle cx="24" cy="28" r="5" fill="#0B0B12" />
      <Circle cx="25.5" cy="26.5" r="1.6" fill="#fff" />
    </Svg>
  );
}
