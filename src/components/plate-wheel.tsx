import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, Text, View, type ViewInstance, type ViewStyle } from 'react-native';
import { colors } from '@/theme';
import { Image } from 'expo-image';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

type PlateImage = React.ComponentProps<typeof Image>['source'];
export interface WheelPlate { key: string; source: PlateImage; /** More meals planned that day than the one on the plate. */ extra?: number }

/**
 * The Home plate carousel: one plate per day on the same depth orbit as the onboarding screen. The selected day is the large plate in the
 * front, the days either side are the smaller plates tucked behind it, and the rest are hidden behind those. Swipe or drag to turn the
 * wheel (it snaps to a day, and the selected day updates live as plates pass the front); tap a side plate to go to that day, tap the front plate to open it. At rest it sways a few degrees so it reads
 * as something you can swipe, but never far enough to change day.
 *
 * Plates are hidden by stacking, never by fading. A plate is only switched off when it is 2.5 days from the front, where it is covered
 * (3% visible), so the switch is not seen.
 */
const SWAY = 0.05;            // how far the wheel rocks at rest, in days
const HIDE_AT = 2.5;          // days from the front at which a plate is switched off
const SPREAD = 2.06;          // bends the day -> angle curve so the side plates sit at 90 degrees and the rest tuck round the back

export function PlateWheel({ plates, selected, onSelect, onOpen, label }: { plates: WheelPlate[]; selected: number; onSelect: (index: number) => void; onOpen: () => void; label: string }) {
  const count = plates.length;
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const pos = useSharedValue(selected);        // position in days; any real number, plates wrap round the ring
  const sway = useSharedValue(0.5);
  const target = useRef(selected);
  const startPos = useRef(selected);
  const perDay = Math.max(1, width * 0.3);      // pixels of drag per day
  const mod = (n: number, m: number) => ((n % m) + m) % m;

  useEffect(() => {
    if (reduced) { sway.value = 0.5; return; }
    sway.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, sway]);

  // Follow the selected day when something else changes it (the week chart below).
  useEffect(() => {
    if (mod(target.current, count) === selected) return;
    const from = pos.value;
    let delta = mod(selected - from, count); if (delta > count / 2) delta -= count;
    target.current = from + delta;
    pos.value = withTiming(target.current, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [selected, count, pos]);

  const settle = (to: number) => {
    target.current = to;
    pos.value = withTiming(to, { duration: 460, easing: Easing.out(Easing.cubic) });
    onSelect(mod(to, count));
  };
  const horizontal = (g: { dx: number; dy: number }) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => horizontal(g),
    onMoveShouldSetPanResponderCapture: (_, g) => horizontal(g),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { cancelAnimation(pos); startPos.current = pos.value; },
    onPanResponderMove: (_, g) => {
      pos.value = startPos.current - g.dx / perDay;
      // Tell the page which day the wheel is passing as it goes, so the day tabs and headline follow the drag instead of waiting for the release.
      const here = Math.round(pos.value);
      if (here !== target.current) { target.current = here; onSelect(mod(here, count)); }
    },
    onPanResponderRelease: (_, g) => {
      // A flick carries it a little further (about 60 ms of its speed, at most a day and a bit), so a normal one-day swipe lands on one day.
      const carry = -(g.vx * 1000 / perDay) * 0.06;
      const to = Math.round(pos.value + Math.max(-1.2, Math.min(1.2, carry)));
      settle(Math.max(startPos.current - 3, Math.min(startPos.current + 3, to)));
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [perDay, count]);

  // Stops the browser treating a sideways drag on the wheel as "go back/forward" (a swipe that starts on the very edge of the screen is the
  // operating system's, and can't be blocked from the page).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement, before = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = 'none';
    return () => { root.style.overscrollBehaviorX = before; };
  }, []);

  // Where along the wheel a tap landed (0..1), from the page position of the tap and the measured left edge of the wheel.
  const box = useRef<ViewInstance>(null);
  const tap = (pageX: number | undefined, localX: number | undefined) => {
    const go = (x: number) => {
      const here = Math.round(pos.value);
      if (x < width * 0.33) settle(here - 1);
      else if (x > width * 0.67) settle(here + 1);
      else onOpen();
    };
    if (typeof pageX === 'number' && box.current) box.current.measure((_x, _y, _w, _h, left) => go(pageX - left));
    else go(localX ?? width / 2);
  };
  const webTouch = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : {}) as ViewStyle;
  return <View ref={box} {...responder.panHandlers} style={[{ width: '100%', aspectRatio: 362 / 275 }, webTouch]} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityHint="Swipe left or right to change day. Double tap to open."
    accessibilityActions={[{ name: 'increment', label: 'Next day' }, { name: 'decrement', label: 'Previous day' }]}
    onAccessibilityAction={e => settle(Math.round(pos.value) + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
    <Pressable style={{ flex: 1 }} accessible={false} onPress={e => tap(e.nativeEvent.pageX, e.nativeEvent.locationX)}>
      {width > 0 ? plates.map((plate, i) => <WheelPlateView key={plate.key} index={i} count={count} width={width} pos={pos} sway={sway} plate={plate} reduced={reduced} />) : null}
    </Pressable>
  </View>;
}

function WheelPlateView({ index, count, width, pos, sway, plate, reduced }: { index: number; count: number; width: number; pos: SharedValue<number>; sway: SharedValue<number>; plate: WheelPlate; reduced: boolean }) {
  // Same measurements as the onboarding orbit (the Figma reference): visible front plate 228 on a 362 wide frame, PNGs with ~17% margin.
  const size = width * 0.76;
  const reach = width * 0.37;
  const centreY = width * 0.373;
  const tilt = width * 0.039;
  const drift = width * 0.008;
  const half = count / 2;
  const style = useAnimatedStyle(() => {
    const p = pos.value + (reduced ? 0 : (sway.value * 2 - 1) * SWAY);
    const u = ((((index - p + half) % count) + count) % count) - half;       // days from the front, -half..half
    const edge = Math.min(Math.abs(u) / half, 1);
    const phi = Math.sign(u) * Math.PI * (1 - Math.pow(1 - edge, SPREAD));    // 0 front, 90 degrees at one day, round the back beyond
    const near = Math.cos(phi);
    const k = (near + 1) / 2;
    const scale = 0.12 + 0.88 * Math.pow(k, 1.82);
    const float = reduced ? 0 : Math.sin(sway.value * Math.PI * 2 + index * 1.7) * drift;
    return { zIndex: Math.round(k * 100), opacity: Math.abs(u) >= HIDE_AT ? 0 : 1, transform: [
      { translateX: width / 2 + reach * Math.sin(phi) - size / 2 },
      { translateY: centreY - tilt * (1 - near) + float - size / 2 },
      { scale },
    ] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
    <Image source={plate.source} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
    {plate.extra ? <View style={{ position: 'absolute', top: size * 0.1, right: size * 0.1, minWidth: size * 0.15, height: size * 0.15, paddingHorizontal: size * 0.03, borderRadius: size * 0.075, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand }}>
      <Text style={{ fontSize: size * 0.075, lineHeight: size * 0.1, color: colors.onBrand, fontFamily: 'MatterSemibold' }}>+{plate.extra}</Text>
    </View> : null}
  </Animated.View>;
}
