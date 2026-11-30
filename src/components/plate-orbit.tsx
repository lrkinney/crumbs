import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type PlateImage = React.ComponentProps<typeof Image>['source'];
const TAU = Math.PI * 2;

/**
 * A flat plate carousel. The plates sit on a ring that is seen edge-on, so they only slide sideways and change size: no up-and-down
 * orbit. The resting pose matches the Figma onboarding reference: one large plate in the middle and a smaller plate tucked behind
 * it on each side (side plates 0.37x the visible size, a quarter hidden behind it, a little higher).
 * Every few seconds the ring turns one step. A plate that slips behind the front one fades out, swaps to a dish nobody is showing,
 * and comes back round on the other side. A still frame when the person has asked for reduced motion.
 */
export function PlateOrbit({ images, visible = 3, holdMs = 3200, turnMs = 1500 }: { images: PlateImage[]; visible?: number; holdMs?: number; turnMs?: number }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const angle = useSharedValue(0);
  // Which image each plate is showing. Starts with the first `visible` images; the rest are spares.
  const [shown, setShown] = useState(() => Array.from({ length: visible }, (_, i) => i));
  useEffect(() => {
    if (reduced) { angle.value = 0; return; }
    const turn = () => { angle.value = withTiming(angle.value + TAU / visible, { duration: turnMs, easing: Easing.inOut(Easing.cubic) }); };
    const timer = setInterval(turn, holdMs + turnMs);
    return () => clearInterval(timer);
  }, [reduced, holdMs, turnMs, visible, angle]);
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
  // The reference measures the visible plates: front 228, sides 84, side centres 134 out, on a 362 wide frame. Our PNGs have about 17% clear
  // margin, so the frame is larger than the visible plate.
  const size = width * 0.76;         // frame of the plate at the front (visible plate 0.63 of the width)
  const reach = width * 0.427;       // sideways reach of the ring; puts the side plate centres at 0.37 of the width, about a quarter hidden
  const centreY = width * 0.373;     // vertical centre of the front plate
  const lift = width * 0.052;        // plates further back sit a little higher
  const offset = index * (TAU / count);
  // Swap the image just as this plate crosses the back of the ring, where it has faded out behind the front plate.
  useAnimatedReaction(() => (angle.value + offset) % TAU, (now, before) => {
    if (before !== null && before < Math.PI && now >= Math.PI) scheduleOnRN(onBehind, index);
  });
  const style = useAnimatedStyle(() => {
    const phi = angle.value + offset;
    const k = (Math.cos(phi) + 1) / 2;                 // 1 at the front, 0 at the back
    const scale = 0.2 + 0.8 * Math.pow(k, 1.12);       // 0.37 where the side plates rest
    return { zIndex: Math.round(k * 100), opacity: Math.min(1, k * 9), transform: [
      { translateX: width / 2 + reach * Math.sin(phi) - size / 2 },
      { translateY: centreY - lift * (1 - k) - size / 2 },
      { scale },
    ] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Image source={source} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
  </Animated.View>;
}
