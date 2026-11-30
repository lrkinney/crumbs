import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

type PlateImage = React.ComponentProps<typeof Image>['source'];
const TAU = Math.PI * 2;

/**
 * A flat plate carousel: a ring of four plates seen edge-on, so they only slide sideways and change size. The rest pose is the Figma
 * onboarding reference: one large plate in the middle, a smaller one tucked behind it on each side, and the fourth hidden behind the middle.
 *
 * The ring turns at a steady rate, but each plate's position and size follow an eased curve through key poses instead of a plain circle.
 * A plate that leaves the middle shrinks and slips behind; the hidden plate comes out from behind on the other side while that happens, so
 * at least three plates are visible all the time and all four for part of each step. One plate per photo: no image swapping.
 * Still frame when reduced motion is on.
 */
// One entry every 45 degrees round the ring, starting at the front. Sideways position as a fraction of the width, and the plate's size
// relative to the front plate. 90 degrees is the side pose from the reference (centre 0.37 out, 0.37 the size). The 135 degree entry
// sends the plate slightly further out while it shrinks so it keeps peeking out from behind the larger plates.
const KEY_X = [0, 0.19, 0.37, 0.45, 0, -0.45, -0.37, -0.19];
const KEY_SCALE = [1, 0.6, 0.37, 0.3, 0.1, 0.3, 0.37, 0.6];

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

export function PlateOrbit({ images, lapMs = 18000 }: { images: PlateImage[]; lapMs?: number }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const angle = useSharedValue(0);
  useEffect(() => {
    if (reduced) { angle.value = 0; return; }
    // One lap is a full turn; the plates are evenly spaced, so jumping from the end of a lap back to 0 looks identical.
    angle.value = withRepeat(withTiming(TAU, { duration: lapMs, easing: Easing.linear }), -1, false);
  }, [reduced, lapMs, angle]);
  return <View style={{ width: '100%', aspectRatio: 362 / 275 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    {width > 0 ? images.map((source, i) => <OrbitPlate key={i} index={i} count={images.length} width={width} angle={angle} source={source} />) : null}
  </View>;
}

function OrbitPlate({ index, count, width, angle, source }: { index: number; count: number; width: number; angle: SharedValue<number>; source: PlateImage }) {
  // The reference measures the visible plates: front 228 on a 362 wide frame. Our PNGs have about 17% clear margin, so the frame is larger.
  const size = width * 0.76;
  const centreY = width * 0.373;     // vertical centre of the front plate
  const lift = width * 0.062;        // plates further back sit a little higher (0.039 of the width at the side pose)
  const offset = index * (TAU / count);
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
