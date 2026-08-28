/**
 * Responsive layout facts, in one place.
 *
 * The brief asks that the wardrobe grid and the charts reflow on a larger screen rather than just
 * stretching. Two numbers cover every case in this app: how many columns the grid gets, and how
 * wide a chart is allowed to draw itself.
 */

import { useWindowDimensions } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export interface LayoutInfo {
  width: number;
  isTablet: boolean;
  /** Wardrobe columns: two on a phone, three once there is room for them. */
  gridColumns: number;
  /** Usable content width after the screen's horizontal padding and the max-width cap. */
  contentWidth: number;
}

export function useLayout(horizontalPadding?: number): LayoutInfo {
  const { width } = useWindowDimensions();
  const theme = useTheme();

  const padding = horizontalPadding ?? theme.spacing.lg;
  const isTablet = width >= theme.tabletBreakpoint;
  const capped = Math.min(width, theme.contentMaxWidth);

  return {
    width,
    isTablet,
    gridColumns: isTablet ? 3 : 2,
    contentWidth: capped - padding * 2,
  };
}
