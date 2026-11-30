import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type PlateImage = React.ComponentProps<typeof Image>['source'];
const TAU = Math.PI * 2;

/**
 * Plates orbiting on a tilted ring. The nearest plate is the big one in front; plates at the back are small and slip behind it.
 * Each time a plate passes behind the front plate it comes back around as a different dish (taken from the spare images), so the
 * loop keeps showing new food. A still frame when the person has asked for reduced motion.
 */
export function PlateOrbit({ images, visible = 3, lapMs = 21000 }: { images: PlateImage[]; visible?: number; lapMs?: number }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const angle = useSharedValue(0);
  // Which image each plate is showing. Starts with the first `visible` images; the rest are spares.
  const [shown, setShown] = useState(() => Array.from({ length: visible }, (_, i) => i));
  useEffect(() => {
    if (reduced) { angle.value = 0; return; }
    angle.value = withRepeat(withTiming(TAU, { duration: lapMs, easing: Easing.linear }), -1, false);
  }, [reduced, lapMs, angle]);
  const swap = (plate: number) => setShown(current => {
    const spare = images.map((_, i) => i).filter(i => !current.includes(i));
    if (!spare.length) return current;
    const next = [...current]; next[plate] = spare[0];
    return next;
  });
  return <View style={{ width: '100%', aspectRatio: 362 / 250 }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    {width > 0 ? Array.from({ length: visible }, (_, i) => <OrbitPlate key={i} index={i} count={visible} width={width} angle={angle} source={images[shown[i]]} onBehind={swap} />) : null}
  </View>;
}

function OrbitPlate({ index, count, width, angle, source, onBehind }: { index: number; count: number; width: number; angle: SharedValue<number>; source: PlateImage; onBehind: (plate: number) => void }) {
  const size = width * 0.58;         // the plate at the front
  const ringX = width * 0.29;        // sideways reach of the ring
  const ringY = width * 0.07;        // depth: front sits lower, back sits higher and mostly behind the front plate
  const centreY = size * 0.5 + width * 0.02;
  const bob = width * 0.012;
  const step = TAU / count;
  const offset = index * step;
  // Swap the image just as this plate crosses the back of the ring, when the front plate covers it.
  useAnimatedReaction(() => (angle.value + offset) % TAU, (now, before) => {
    if (before !== null && before < Math.PI && now >= Math.PI) scheduleOnRN(onBehind, index);
  });
  const style = useAnimatedStyle(() => {
    const phi = angle.value + offset;
    const near = Math.cos(phi);                       // 1 at the front, -1 at the back
    const k = (near + 1) / 2;
    const scale = 0.55 + 0.45 * Math.pow(k, 1.4);
    const drift = Math.sin(angle.value * 3 + index * 1.7) * bob;
    // Fades out as it slips behind the ring so the image swap at the back is never seen.
    return { zIndex: Math.round(k * 100), opacity: Math.min(1, k * 9), transform: [
      { translateX: width / 2 + ringX * Math.sin(phi) - size / 2 },
      { translateY: centreY + ringY * near - size / 2 + drift },
      { scale },
    ] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Image source={source} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
  </Animated.View>;
}
