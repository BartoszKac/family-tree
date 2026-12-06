import type { LucideIcon } from 'lucide-react-native';

import { colors, iconSize, iconStroke } from '@/theme/theme';

interface IconProps {
  icon: LucideIcon;
  color?: string;
  size?: number;
}

/** Outline icon with the app's fixed stroke width. */
export function Icon({ icon: Glyph, color = colors.ink, size = iconSize }: IconProps) {
  return <Glyph color={color} size={size} strokeWidth={iconStroke} />;
}
