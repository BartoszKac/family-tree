import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';

import { yearOf } from '@/domain/dates';
import { buildFanSlots, slotAt, type FanSlot } from '@/domain/fanLayout';
import type { Kinship } from '@/domain/kinship';
import type { PersonId } from '@/domain/models';
import { shortName } from '@/domain/names';
import { colors, fonts, spacing } from '@/theme/theme';

import { MonoLabel } from '../ui/Typography';
import { useTapHandler } from './useTapHandler';

interface FanChartProps {
  kinship: Kinship;
  focusId: PersonId;
  selectedId: PersonId | null;
  onSelect(id: PersonId): void;
  onFocus(id: PersonId): void;
}

const PADDING = 12;
const RADIANS_TO_DEGREES = 180 / Math.PI;

/** Half-circle ancestor fan. Tap selects, double tap moves the fan to that person. */
export function FanChart({ kinship, focusId, selectedId, onSelect, onFocus }: FanChartProps) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const slots = useMemo(() => buildFanSlots(kinship, focusId), [kinship, focusId]);
  const handlePress = useTapHandler(onSelect, onFocus);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const radius = size ? Math.min(size.width / 2 - PADDING, size.height - PADDING * 2 - 40) : 0;
  const centre = size ? { x: size.width / 2, y: PADDING + radius + 8 } : { x: 0, y: 0 };

  const tap = useTapGesture({
    runOnJS: true,
    onActivate: (event) => {
      const person = slotAt(slots, event.x - centre.x, event.y - centre.y, radius)?.person;
      if (person) handlePress(person.id);
    },
  });

  return (
    <View style={styles.container} onLayout={onLayout}>
      {size && radius > 0 && (
        <GestureDetector gesture={tap}>
          <View
            accessibilityRole="image"
            accessibilityLabel={`Wachlarz przodków: ${slots.filter((slot) => slot.person).length} osób`}
            accessibilityHint="Dotknij osoby, aby ją zaznaczyć; dotknij dwukrotnie, aby ustawić ją w środku."
          >
            <Svg width={size.width} height={centre.y + PADDING} pointerEvents="none">
              {slots.map((slot) => (
                <FanSegment
                  key={`${slot.generation}-${slot.index}`}
                  slot={slot}
                  radius={radius}
                  centre={centre}
                  selected={slot.person !== undefined && slot.person.id === selectedId}
                />
              ))}
            </Svg>
          </View>
        </GestureDetector>
      )}
      <View style={styles.legend}>
        <MonoLabel>← Linia ojca</MonoLabel>
        <MonoLabel>Linia matki →</MonoLabel>
      </View>
    </View>
  );
}

interface FanSegmentProps {
  slot: FanSlot;
  radius: number;
  centre: { x: number; y: number };
  selected: boolean;
}

function FanSegment({ slot, radius, centre, selected }: FanSegmentProps) {
  const { person } = slot;
  const fill = selected ? colors.ink : person ? colors.surface : colors.background;
  const textColor = selected ? colors.onInk : colors.ink;
  const mutedColor = selected ? colors.inkMuted : colors.inkSecondary;
  const label = textPlacement(slot, radius, centre);
  const year = person ? yearOf(person.birthDate) : undefined;

  return (
    <G>
      <Path d={sectorPath(slot, radius, centre)} fill={fill} stroke={colors.line} strokeWidth={1} />
      {person && (
        <SvgText
          x={label.x}
          y={label.y}
          transform={
            label.rotation
              ? `rotate(${label.rotation.toFixed(1)} ${label.x.toFixed(1)} ${label.y.toFixed(1)})`
              : undefined
          }
          textAnchor="middle"
          fontFamily={fonts.serif}
          fontSize={label.fontSize}
          fill={textColor}
        >
          {truncate(shortName(person), label.maxChars)}
        </SvgText>
      )}
      {person && year !== undefined && slot.generation <= 2 && (
        <SvgText
          x={label.x}
          y={label.y + label.fontSize}
          textAnchor="middle"
          fontFamily={fonts.mono}
          fontSize={9}
          fill={mutedColor}
        >
          {String(year)}
        </SvgText>
      )}
    </G>
  );
}

/** Annular sector (or a half disc for the centre). */
function sectorPath(slot: FanSlot, radius: number, centre: { x: number; y: number }): string {
  const point = (r: number, angle: number) =>
    `${(centre.x + r * Math.cos(angle)).toFixed(2)} ${(centre.y - r * Math.sin(angle)).toFixed(2)}`;
  const outer = slot.outer * radius;
  const inner = slot.inner * radius;
  const outerArc = `M ${point(outer, slot.startAngle)} A ${outer} ${outer} 0 0 1 ${point(outer, slot.endAngle)}`;
  if (inner === 0) return `${outerArc} L ${centre.x} ${centre.y} Z`;
  return `${outerArc} L ${point(inner, slot.endAngle)} A ${inner} ${inner} 0 0 0 ${point(inner, slot.startAngle)} Z`;
}

interface TextPlacement {
  x: number;
  y: number;
  rotation: number;
  fontSize: number;
  maxChars: number;
}

/** Inner rings get horizontal text; outer rings radial text that never reads upside down. */
function textPlacement(slot: FanSlot, radius: number, centre: { x: number; y: number }): TextPlacement {
  const middle = (slot.startAngle + slot.endAngle) / 2;
  const r = slot.inner === 0 ? radius * slot.outer * 0.45 : ((slot.inner + slot.outer) / 2) * radius;
  const x = centre.x + r * Math.cos(middle);
  const y = centre.y - r * Math.sin(middle);
  const ringWidth = (slot.outer - slot.inner) * radius;

  if (slot.generation <= 2) {
    const arcLength = r * (slot.startAngle - slot.endAngle);
    const fontSize = slot.generation === 0 ? 17 : slot.generation === 1 ? 15 : 13;
    return { x, y, rotation: 0, fontSize, maxChars: Math.max(4, Math.floor(Math.min(arcLength * 0.85, ringWidth * 2) / (fontSize * 0.45))) };
  }
  const degrees = middle * RADIANS_TO_DEGREES;
  const rotation = degrees > 90 ? 180 - degrees : -degrees;
  return { x, y: y + 4, rotation, fontSize: 12, maxChars: Math.max(4, Math.floor(ringWidth / 5.5)) };
}

function truncate(text: string, maxChars: number): string {
  return text.length <= maxChars ? text : `${text.slice(0, maxChars - 1)}…`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
});
