import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type PlateImage = React.ComponentProps<typeof Image>['source'];
const TAU = Math.PI * 2;

/**
 * A flat plate carousel: a ring seen edge-on, so plates only slide sideways and change size. Rest pose = the Figma onboarding reference
 * (one large plate in the middle, a smaller one tucked behind it each side, a little higher).
 *
 * The ring turns at a steady rate, but each plate's position and size follow an eased curve through key poses instead of a plain circle:
 * it stays large and close to the middle while it travels, then shrinks and slips behind as it leaves. At the moment a plate is
 * directly behind the middle, the two plates beside it are large enough to just meet there, so no gap shows and the swap to a new dish
 * is never seen. Still frame when reduced motion is on.
 */
// One entry every 60 degrees round the ring, starting at the front. Sideways position as a fraction of the width, and the plate's size
// relative to the front plate. The 60 degree entries are where the two neighbours of a plate passing behind the middle meet (x = their radius).
const KEY_X = [0, 0.268, 0.37, 0, -0.37, -0.268];
const KEY_SCALE = [1, 0.85, 0.37, 0.08, 0.37, 0.85];

/** Smooth (Catmull-Rom) curve through the keys, repeating round the ring. */
function curve(keys: number[], phi: number) {
  'worklet';
  const n = keys.length;
  const u = (((phi % TAU) + TAU) % TAU) / (TAU / n);
  const i = Math.floor(u), t = u - i, t2 = t * t, t3 = t2 * t;
  const p0 = keys[(i + n - 1) % n], p1 = keys[i % n], p2 = keys[(i + 1) % n], p3 = keys[(i + 2) % n];
  const m1 = (p2 - p0) / 2, m2 = (p3 - p1) / 2;
  return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
}

export function PlateOrbit({ images, visible = 3, lapMs = 14000 }: { images: PlateImage[]; visible?: number; lapMs?: number }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const angle = useSharedValue(0);
  // Which image each plate is showing. Starts with the first `visible` images; the rest are spares.
  const [shown, setShown] = useState(() => Array.from({ length: visible }, (_, i) => i));
  useEffect(() => {
    if (reduced) { angle.value = 0; return; }
    // One lap is a full turn; the plates are evenly spaced, so jumping from the end of a lap back to 0 looks identical.
    angle.value = withRepeat(withTiming(TAU, { duration: lapMs, easing: Easing.linear }), -1, false);
  }, [reduced, lapMs, angle]);
  const swap = (plate: number) => setShown(current => {
    const spare = images.map((_, i) => i).filter(i => !current.includes(i));
    if (!spare.length) return current;
    const next = [...current]; next[plate] = spare[0];
    return next;
  });
  return <View style={{ width: '100%', aspectRatio: 362 / 275 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    {width > 0 ? Array.from({ length: visible }, (_, i) => <OrbitPlate key={i} index={i} count={visible} width={width} angle={angle} source={images[shown[i]]} onBehind={swap} />) : null}
  </View>;
}

function OrbitPlate({ index, count, width, angle, source, onBehind }: { index: number; count: number; width: number; angle: SharedValue<number>; source: PlateImage; onBehind: (plate: number) => void }) {
  // The reference measures the visible plates: front 228 on a 362 wide frame. Our PNGs have about 17% clear margin, so the frame is larger.
  const size = width * 0.76;
  const centreY = width * 0.373;     // vertical centre of the front plate
  const lift = width * 0.062;        // plates further back sit a little higher (0.039 of the width at the side pose)
  const offset = index * (TAU / count);
  // Swap the image just as this plate crosses the back of the ring, hidden behind the middle.
  useAnimatedReaction(() => (angle.value + offset) % TAU, (now, before) => {
    if (before !== null && before < Math.PI && now >= Math.PI) scheduleOnRN(onBehind, index);
  });
  const style = useAnimatedStyle(() => {
    const phi = angle.value + offset;
    const scale = curve(KEY_SCALE, phi);
    const round = ((phi % TAU) + TAU) % TAU;
    const fromFront = Math.min(round, TAU - round);    // 0 at the front, PI at the back: nearer the front stacks on top
    return { zIndex: Math.round((Math.PI - fromFront) * 100), transform: [
      { translateX: width / 2 + curve(KEY_X, phi) * width - size / 2 },
      { translateY: centreY - lift * (1 - scale) - size / 2 },
      { scale },
    ] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Image source={source} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
  </Animated.View>;
}
