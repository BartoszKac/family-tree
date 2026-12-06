import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Direction, TreeLayout, TreeNode } from '@/domain/familyTree';
import type { PersonId } from '@/domain/models';
import { fullName } from '@/domain/names';
import { lifespan } from '@/domain/personFormat';
import { colors } from '@/theme/theme';

import { ExpandButton } from './ExpandButton';
import { PersonCard } from './PersonCard';
import { useTapHandler } from './useTapHandler';

interface TreeCanvasProps {
  layout: TreeLayout;
  selectedId: PersonId | null;
  centralId: PersonId | null;
  /** Relation to the central person, by person id. */
  relations: ReadonlyMap<PersonId, string>;
  /** Person whose "+" was just pressed: stays where it is on screen while the tree grows. */
  anchorId: PersonId | null;
  /** Bumped to ask for the whole tree to be zoomed to fit the screen. */
  fitRequest: number;
  onSelect(id: PersonId): void;
  onFocus(id: PersonId): void;
  onToggle(id: PersonId, direction: Direction): void;
}

/** Low enough to see a whole big tree at once, like an overview poster. */
const MIN_SCALE = 0.1;
const MAX_SCALE = 2.5;
const RECENTER_MS = 250;
/** On small screens the tree starts zoomed out so more of it fits, but never below this. */
const MIN_FIT_SCALE = 0.75;
/** Gap kept between the tree and the viewport edge when the tree is taller than the screen. */
const EDGE_PADDING = 16;
const BUTTON_HEIGHT = 28;
/** How far a pill reaches over the card edge, so it reads as attached to it. */
const BUTTON_OVERLAP = 3;

/**
 * Pannable, pinch-zoomable family tree. Tap selects a person, double tap makes
 * them the centre; the pills on a card show or hide their parents and children.
 */
export function TreeCanvas({
  layout,
  selectedId,
  centralId,
  relations,
  anchorId,
  fitRequest,
  onSelect,
  onFocus,
  onToggle,
}: TreeCanvasProps) {
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const { translateX, translateY, scale } = useTreeTransform(layout, viewport, anchorId, fitRequest);
  const handlePress = useTapHandler(onSelect, onFocus);

  const pan = usePanGesture({
    minDistance: 6,
    onUpdate: (event) => {
      'worklet';
      translateX.set(translateX.get() + event.changeX);
      translateY.set(translateY.get() + event.changeY);
    },
  });

  const pinch = usePinchGesture({
    onUpdate: (event) => {
      'worklet';
      const current = scale.get();
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current * event.scaleChange));
      const ratio = next / current;
      // Zoom around the fingers: keep the focal point fixed on screen.
      translateX.set(event.focalX - (event.focalX - translateX.get()) * ratio);
      translateY.set(event.focalY - (event.focalY - translateY.get()) * ratio);
      scale.set(next);
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }, { scale: scale.get() }],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setViewport({ width, height });
  };

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.viewport} onLayout={onLayout}>
        <Animated.View style={[{ width: layout.width, height: layout.height }, styles.canvas, animatedStyle]}>
          {layout.lines.map((line, index) => (
            <View
              key={`line-${index}`}
              style={[styles.line, { left: line.x, top: line.y, width: line.width, height: line.height }]}
            />
          ))}
          {layout.nodes.map((node) => (
            <TreeNodeView
              key={node.person.id}
              node={node}
              selected={node.person.id === selectedId}
              relation={node.person.id === centralId ? 'ty' : relations.get(node.person.id)}
              onPress={handlePress}
            />
          ))}
          {layout.nodes.map((node) => (
            <ExpandButtons
              key={`buttons-${node.person.id}`}
              node={node}
              selected={node.person.id === selectedId}
              onToggle={onToggle}
            />
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

interface TreeNodeViewProps {
  node: TreeNode;
  selected: boolean;
  relation?: string;
  onPress(id: PersonId): void;
}

function TreeNodeView({ node, selected, relation, onPress }: TreeNodeViewProps) {
  const { person } = node;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[fullName(person), relation, lifespan(person)].filter(Boolean).join(', ')}
      accessibilityState={{ selected }}
      accessibilityHint="Dotknij, aby zaznaczyć. Dotknij dwukrotnie, aby ustawić jako środek drzewa."
      onPress={() => onPress(person.id)}
      style={[styles.node, { left: node.x, top: node.y, width: node.width, height: node.height }]}
    >
      <PersonCard person={person} relation={relation} selected={selected} />
    </Pressable>
  );
}

interface ExpandButtonsProps {
  node: TreeNode;
  selected: boolean;
  onToggle(id: PersonId, direction: Direction): void;
}

/** A "+" is always offered while relatives are hidden; "−" only on the selected card, to keep the tree calm. */
function ExpandButtons({ node, selected, onToggle }: ExpandButtonsProps) {
  const { person } = node;
  const showUp = node.parentCount > 0 && (!node.upOpen || selected);
  const showDown = node.childCount > 0 && (!node.downOpen || selected);
  return (
    <>
      {showUp && (
        <View
          pointerEvents="box-none"
          style={[styles.buttonSlot, { left: node.x, width: node.width, top: node.y - BUTTON_HEIGHT + BUTTON_OVERLAP }]}
        >
          <ExpandButton
            direction="up"
            count={node.parentCount}
            open={node.upOpen}
            onPress={() => onToggle(person.id, 'up')}
          />
        </View>
      )}
      {showDown && (
        <View
          pointerEvents="box-none"
          style={[styles.buttonSlot, { left: node.x, width: node.width, top: node.y + node.height - BUTTON_OVERLAP }]}
        >
          <ExpandButton
            direction="down"
            count={node.childCount}
            open={node.downOpen}
            onPress={() => onToggle(person.id, 'down')}
          />
        </View>
      )}
    </>
  );
}

/**
 * Pan/zoom state of the canvas. A new focus person is brought to the middle;
 * when the tree only grows or shrinks around a pressed "+", that person keeps
 * its place on screen instead.
 */
function useTreeTransform(
  layout: TreeLayout,
  viewport: { width: number; height: number } | null,
  anchorId: PersonId | null,
  fitRequest: number,
) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const hasCentred = useRef(false);
  const handledFit = useRef(fitRequest);
  const previous = useRef<{ focusId: PersonId; positions: Map<PersonId, { x: number; y: number }> } | null>(null);

  useEffect(() => {
    if (!viewport) return;
    const before = previous.current;
    previous.current = {
      focusId: layout.focusId,
      positions: new Map(layout.nodes.map((node) => [node.person.id, { x: node.x, y: node.y }])),
    };

    if (handledFit.current !== fitRequest) {
      // Whole tree on screen, centred.
      handledFit.current = fitRequest;
      const all = Math.min(1, viewport.width / layout.width, viewport.height / layout.height);
      const timing = { duration: RECENTER_MS };
      translateX.set(withTiming((viewport.width - layout.width * all) / 2, timing));
      translateY.set(withTiming((viewport.height - layout.height * all) / 2, timing));
      scale.set(withTiming(all, timing));
      return;
    }

    const anchorNode = anchorId === null ? undefined : layout.nodes.find((node) => node.person.id === anchorId);
    const anchorBefore = anchorId === null ? undefined : before?.positions.get(anchorId);
    if (hasCentred.current && before?.focusId === layout.focusId && anchorNode && anchorBefore) {
      translateX.set(translateX.get() + (anchorBefore.x - anchorNode.x) * scale.get());
      translateY.set(translateY.get() + (anchorBefore.y - anchorNode.y) * scale.get());
      return;
    }

    const focusNode = layout.nodes.find((node) => node.person.id === layout.focusId);
    if (!focusNode) return;

    const fit = Math.min(
      1,
      Math.max(MIN_FIT_SCALE, viewport.width / layout.width),
      Math.max(MIN_FIT_SCALE, viewport.height / layout.height),
    );
    // Canvas transform origin is its top-left corner: screen = translate + scale * point.
    const targetX =
      layout.width * fit <= viewport.width
        ? (viewport.width - layout.width * fit) / 2
        : viewport.width / 2 - (focusNode.x + focusNode.width / 2) * fit;
    // Tall trees stay top-aligned (older generations visible) and only shift up as far as needed to show the focus card.
    const targetY =
      layout.height * fit <= viewport.height
        ? (viewport.height - layout.height * fit) / 2
        : Math.min(EDGE_PADDING, viewport.height - EDGE_PADDING - (focusNode.y + focusNode.height) * fit);

    if (hasCentred.current) {
      const timing = { duration: RECENTER_MS };
      translateX.set(withTiming(targetX, timing));
      translateY.set(withTiming(targetY, timing));
      scale.set(withTiming(fit, timing));
    } else {
      translateX.set(targetX);
      translateY.set(targetY);
      scale.set(fit);
      hasCentred.current = true;
    }
  }, [layout, viewport, anchorId, fitRequest, translateX, translateY, scale]);

  return { translateX, translateY, scale };
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
  canvas: {
    transformOrigin: 'left top',
  },
  line: {
    position: 'absolute',
    backgroundColor: colors.ink,
  },
  node: {
    position: 'absolute',
  },
  buttonSlot: {
    position: 'absolute',
    height: BUTTON_HEIGHT,
    alignItems: 'center',
  },
});
