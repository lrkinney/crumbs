import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

type PlateImage = React.ComponentProps<typeof Image>['source'];
const TAU = Math.PI * 2;
const BACK = -Math.SQRT1_2;   // cos of 135 degrees: from here round to 225 degrees a plate is switched off

/**
 * Plates orbiting on a ring tipped just far enough to give depth: the plate at the front is large and low, plates at the sides are small
 * and a little higher, and the plate at the back is smallest and highest. Nearer plates stack on top of further ones, never fading.
 * A plate is switched off while it is round the back (from 135 to 225 degrees): it goes at the moment a plate coming from the front has
 * taken over as the furthest on the right, and comes back at the moment it is the furthest on the left. At both moments it is completely
 * covered by a large plate, so the switch is not seen, and no small plate peeks through the gap between the big ones.
 *
 * The rest pose matches the Figma onboarding reference: one large plate in the middle, a smaller one tucked behind it on each side
 * (0.37 the size, 0.37 of the width out, 0.039 of the width higher). One plate per photo, four plates. Still frame when reduced motion is on.
 */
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
  const reach = width * 0.37;        // how far sideways the ring reaches (the side pose in the reference)
  const centreY = width * 0.373;     // vertical centre of the front plate
  const tilt = width * 0.039;        // how much higher a plate at the side sits than the one at the front; the back sits twice as high
  const drift = width * 0.008;       // a very small float
  const offset = index * (TAU / count);
  const style = useAnimatedStyle(() => {
    const phi = angle.value + offset;
    const near = Math.cos(phi);                          // 1 at the front, -1 at the back
    const k = (near + 1) / 2;
    // Small at the back, 0.37 at the side, 1 at the front. The curve keeps the two plates either side of the middle from overlapping each other.
    const scale = 0.12 + 0.88 * Math.pow(k, 1.82);
    const float = Math.sin(angle.value * 3 + index * 1.7) * drift;
    return { zIndex: Math.round(k * 100), opacity: near <= BACK ? 0 : 1, transform: [
      { translateX: width / 2 + reach * Math.sin(phi) - size / 2 },
      { translateY: centreY - tilt * (1 - near) + float - size / 2 },
      { scale },
    ] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Image source={source} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
  </Animated.View>;
}
