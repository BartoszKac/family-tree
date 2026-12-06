import { Pressable, StyleSheet, View } from 'react-native';

import { borderWidth, colors, spacing, touchTarget } from '@/theme/theme';

import { BodyText } from './Typography';

interface ToggleProps {
  label: string;
  value: boolean;
  onChange(value: boolean): void;
}

const TRACK_WIDTH = 44;
const TRACK_HEIGHT = 24;
const KNOB = 16;
const KNOB_INSET = 3;

/** Flat on/off switch: outlined track, square-ish knob, no shadows. */
export function Toggle({ label, value, onChange }: ToggleProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.row}
    >
      <BodyText>{label}</BodyText>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    borderWidth,
    borderColor: colors.ink,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  trackOn: {
    backgroundColor: colors.ink,
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
  },
  knobOn: {
    backgroundColor: colors.onInk,
    marginLeft: TRACK_WIDTH - 2 * borderWidth - KNOB - KNOB_INSET,
  },
  knobOff: {
    backgroundColor: colors.ink,
    marginLeft: KNOB_INSET,
  },
});
