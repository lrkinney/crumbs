import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, View, type ViewInstance, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { router } from 'expo-router';
import { Row, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { money, type BudgetDay } from '@/services/planning';
import { colors, shadow, space, token, typography } from '@/theme';

type PlateImage = React.ComponentProps<typeof Image>['source'];

/**
 * Proposed weekly budget: a citrus wheel with one petal per day (Sunday at the top, clockwise).
 * - the tan petal is that day's allowance (the pith), the green fill is what was spent, the outlined part is what is planned,
 *   and any overspend bulges out past the petal as an orange rim;
 * - touch or drag across the petals to pick a day: the petal lifts toward you, and the day's plate sits in the middle;
 * - the selection is the same one the plate wheel and calendar tabs use.
 * Drawn as SVG layers that are animated as whole layers (lift, grow in, a very slow sway); nothing is redrawn per frame.
 */
const VB = 440, C = VB / 2;          // drawing space
const HOLE = 60;                      // radius of the hole in the middle
const LENGTH = 132;                   // longest petal (allowance plus overspend), in drawing units
const LABEL_R = 205;                  // weekday letters sit just outside the petals
const GAP = 5;                        // degrees between petals
const CORNER = 9;                     // rounded corner radius
const SPAN = 360 / 7;

const rad = (d: number) => d * Math.PI / 180;
const pt = (a: number, r: number) => ({ x: C + r * Math.sin(rad(a)), y: C - r * Math.cos(rad(a)) });
const f = (n: number) => n.toFixed(2);

/** A rounded annular sector: a smaller sector with a round-joined stroke of width 2*corner gives the rounded outline. */
function sector(a0: number, a1: number, r0: number, r1: number, inset = 0) {
  const cr = Math.max(0, Math.min(CORNER, (r1 - r0) / 2 - 0.5));
  const ri0 = r0 + inset + cr, ri1 = r1 - inset - cr;
  if (ri1 <= ri0) return { d: '', cr };
  const dIn = (inset + cr) / ri0 * 180 / Math.PI, dOut = (inset + cr) / ri1 * 180 / Math.PI;
  const p0 = pt(a0 + dIn, ri0), p1 = pt(a1 - dIn, ri0), p2 = pt(a1 - dOut, ri1), p3 = pt(a0 + dOut, ri1);
  return { d: `M ${f(p0.x)} ${f(p0.y)} A ${f(ri0)} ${f(ri0)} 0 0 1 ${f(p1.x)} ${f(p1.y)} L ${f(p2.x)} ${f(p2.y)} A ${f(ri1)} ${f(ri1)} 0 0 0 ${f(p3.x)} ${f(p3.y)} Z`, cr };
}
function Shape({ a0, a1, r0, r1, fill, inset = 0 }: { a0: number; a1: number; r0: number; r1: number; fill: string; inset?: number }) {
  const { d, cr } = sector(a0, a1, r0, r1, inset);
  return d ? <Path d={d} fill={fill} stroke={fill} strokeWidth={cr * 2} strokeLinejoin="round" /> : null;
}

function sizes(days: BudgetDay[]) {
  const top = Math.max(1, ...days.map(d => d.allowanceMinor + d.overMinor));
  const len = (minor: number) => minor / top * LENGTH;
  return days.map(d => {
    const track = len(d.allowanceMinor);
    const spent = Math.min(track, len(Math.min(d.spentMinor, d.allowanceMinor)));
    const planned = Math.min(track - spent, len(Math.min(d.plannedMinor, Math.max(0, d.allowanceMinor - d.spentMinor))));
    return { track, spent, planned, over: d.overMinor > 0 ? Math.max(8, len(d.overMinor)) : 0 };
  });
}

export function CitrusWheel({ days, today, selected, onSelect, plate }: { days: BudgetDay[]; today: string; selected: number; onSelect: (index: number) => void; plate: PlateImage }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const grow = useSharedValue(0);
  const sway = useSharedValue(0.5);
  const box = useRef<ViewInstance>(null);
  const rect = useRef({ x: 0, y: 0, w: 1 });
  const measured = useRef(false);
  const geometry = useMemo(() => sizes(days), [days]);
  const dataKey = days.map(d => `${d.spentMinor}.${d.plannedMinor}.${d.allowanceMinor}`).join('|');

  useEffect(() => {
    if (reduced) { grow.value = 1; return; }
    grow.value = 0;
    grow.value = withTiming(1, { duration: 1100, easing: Easing.linear });
  }, [dataKey, reduced, grow]);
  useEffect(() => {
    if (reduced) return;
    sway.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [reduced, sway]);

  const pick = (x: number, y: number) => {
    const k = rect.current.w / VB, dx = x - rect.current.x - rect.current.w / 2, dy = y - rect.current.y - rect.current.w / 2;
    if (Math.hypot(dx, dy) < (HOLE - 6) * k) return;                      // the plate in the middle is not a petal
    const angle = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
    onSelect(Math.round(angle / SPAN) % 7);
  };
  const place = (then: () => void) => box.current?.measure((_x, _y, w, _h, pageX, pageY) => { rect.current = { x: pageX, y: pageY, w }; measured.current = true; then(); });
  const horizontal = (g: { dx: number; dy: number }) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => horizontal(g),
    onMoveShouldSetPanResponderCapture: (_, g) => horizontal(g),
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => place(() => {}),
    onPanResponderMove: (_, g) => { if (measured.current) pick(g.moveX, g.moveY); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  const webTouch = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : {}) as ViewStyle;
  const k = width / VB;

  return <View ref={box} {...responder.panHandlers} style={[{ width: '100%', aspectRatio: 1 }, webTouch]} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    accessible accessibilityRole="adjustable" accessibilityLabel="Weekly budget wheel, one petal per day" accessibilityHint="Touch a petal or swipe across them to choose a day"
    accessibilityActions={[{ name: 'increment', label: 'Next day' }, { name: 'decrement', label: 'Previous day' }]}
    onAccessibilityAction={e => onSelect((selected + (e.nativeEvent.actionName === 'increment' ? 1 : 6)) % 7)}>
    <Pressable style={{ flex: 1 }} accessible={false} onPress={e => place(() => pick(e.nativeEvent.pageX, e.nativeEvent.pageY))}>
      {width > 0 ? <>
        <Sway sway={sway} reduced={reduced}>
          {days.map((day, i) => <Petal key={day.date} index={i} size={width} k={k} shape={geometry[i]} selected={i === selected} grow={grow} reduced={reduced} />)}
        </Sway>
        <Svg width={width} height={width} viewBox={`0 0 ${VB} ${VB}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          {days.map((day, i) => {
            const p = pt(i * SPAN, LABEL_R), isToday = day.date === today, on = i === selected;
            return <G key={day.date}>
              <SvgText x={p.x} y={p.y + 5} fontSize={15} fontFamily={typography.label.fontFamily} fontWeight="600" textAnchor="middle" fill={on ? colors.brand : colors.muted}>
                {new Intl.DateTimeFormat('en-US', { weekday: 'narrow' }).format(new Date(`${day.date}T12:00:00`))}
              </SvgText>
              {isToday ? <Circle cx={p.x} cy={p.y + 14} r={2.2} fill={on ? colors.brand : colors.muted} /> : null}
            </G>;
          })}
        </Svg>
        <View pointerEvents="none" style={[{ position: 'absolute', left: width / 2 - (HOLE - 8) * k, top: width / 2 - (HOLE - 8) * k, width: (HOLE - 8) * 2 * k, height: (HOLE - 8) * 2 * k,
          borderRadius: 999, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, shadow]}>
          <Image source={plate} contentFit="contain" style={{ width: '120%', height: '120%' }} accessible={false} />
        </View>
      </> : null}
    </Pressable>
  </View>;
}

/** The whole ring rocks a degree or so, very slowly: a hint that it is alive. */
function Sway({ sway, reduced, children }: { sway: SharedValue<number>; reduced: boolean; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${reduced ? 0 : (sway.value * 2 - 1) * 1.2}deg` }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }, style]}>{children}</Animated.View>;
}

function Petal({ index, size, k, shape, selected, grow, reduced }: { index: number; size: number; k: number; shape: ReturnType<typeof sizes>[number]; selected: boolean; grow: SharedValue<number>; reduced: boolean }) {
  const lift = useSharedValue(selected ? 1 : 0);
  useEffect(() => { lift.value = reduced ? (selected ? 1 : 0) : withTiming(selected ? 1 : 0, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [selected, reduced, lift]);
  const centre = index * SPAN;
  const a0 = centre - SPAN / 2 + GAP / 2, a1 = centre + SPAN / 2 - GAP / 2;
  const dx = Math.sin(rad(centre)), dy = -Math.cos(rad(centre));
  const liftStyle = useAnimatedStyle(() => ({ zIndex: selected ? 10 : 1, transform: [{ translateX: dx * 11 * k * lift.value }, { translateY: dy * 11 * k * lift.value }] }));
  // Fill grows out from the hole, each petal a beat after the one before.
  const growStyle = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, grow.value * 1.7 - index * 0.1));
    const s = 1 - Math.pow(1 - t, 3);
    return { transform: [{ scale: 0.2 + 0.8 * s }], opacity: Math.min(1, s * 4) };
  });
  const shadowStyle = useAnimatedStyle(() => ({ opacity: 0.1 + 0.2 * lift.value }));
  const { track, spent, planned, over } = shape;
  const rTrack = HOLE + track, rSpent = HOLE + spent, rPlanned = rSpent + planned;
  const id = `p${index}`;
  const full = { position: 'absolute', left: 0, top: 0, width: size, height: size } as const;
  return <Animated.View pointerEvents="none" style={[full, liftStyle]}>
    <Animated.View style={[full, shadowStyle]}>
      <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
        <G transform="translate(0 4)"><Shape a0={a0} a1={a1} r0={HOLE} r1={rTrack} fill="#1D1D15" /></G>
      </Svg>
    </Animated.View>
    <View style={full}>
      <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
        <Defs>
          <LinearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#EAE3D0" /><Stop offset="1" stopColor="#D3CAAE" /></LinearGradient>
        </Defs>
        <Shape a0={a0} a1={a1} r0={HOLE} r1={rTrack} fill={`url(#${id}t)`} />
      </Svg>
    </View>
    <Animated.View style={[full, growStyle]}>
      <Svg width={size} height={size} viewBox={`0 0 ${VB} ${VB}`}>
        <Defs>
          <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#4B7D33" /><Stop offset="0.55" stopColor={colors.brand} /><Stop offset="1" stopColor="#1F3B14" /></LinearGradient>
          <LinearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFB23A" /><Stop offset="1" stopColor="#F07D00" /></LinearGradient>
        </Defs>
        {over ? <Shape a0={a0} a1={a1} r0={rTrack - 6} r1={rTrack + over} fill={`url(#${id}o)`} /> : null}
        {planned > 2 ? <><Shape a0={a0} a1={a1} r0={rSpent} r1={rPlanned} fill={colors.brand} /><Shape a0={a0} a1={a1} r0={rSpent} r1={rPlanned} fill="#E3DBC5" inset={1.8} /></> : null}
        {spent > 2 ? <>
          <Shape a0={a0} a1={a1} r0={HOLE} r1={rSpent} fill={`url(#${id}g)`} />
          <Path d={`M ${f(pt(centre - (SPAN - GAP) * 0.3, rSpent - 6).x)} ${f(pt(centre - (SPAN - GAP) * 0.3, rSpent - 6).y)} A ${f(rSpent - 6)} ${f(rSpent - 6)} 0 0 1 ${f(pt(centre + (SPAN - GAP) * 0.3, rSpent - 6).x)} ${f(pt(centre + (SPAN - GAP) * 0.3, rSpent - 6).y)}`}
            stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={3} strokeLinecap="round" fill="none" />
        </> : null}
      </Svg>
    </Animated.View>
  </Animated.View>;
}

const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);

function Key({ children, swatch }: { children: string; swatch: 'spent' | 'planned' | 'track' | 'over' }) {
  const style = swatch === 'planned' ? { borderWidth: 1.5, borderColor: colors.brand } : { backgroundColor: swatch === 'spent' ? colors.brand : swatch === 'over' ? budgetColors.over : budgetColors.remaining };
  return <Row style={{ gap: space.xs }}><View style={[{ width: space.sm, height: space.sm, borderRadius: 3 }, style]} /><Text role="caption" muted>{children}</Text></Row>;
}

/** Proposed Home budget block: headline, the citrus wheel, the selected day's numbers and a key. */
export function CitrusBudget({ days, budgetMinor, today, selected, onSelect, plate, titles }: { days: BudgetDay[]; budgetMinor: number; today: string; selected: number; onSelect: (index: number) => void; plate: PlateImage; titles?: Record<string, string[]> }) {
  const spent = days.reduce((s, d) => s + d.spentMinor, 0), planned = days.reduce((s, d) => s + d.plannedMinor, 0);
  const total = spent + planned, over = total > budgetMinor;
  const day = days[selected];
  const parts = [...(titles?.[day.date] ?? []), day.spentMinor > 0 ? `${money(day.spentMinor)} spent` : null, day.plannedMinor > 0 ? `${money(day.plannedMinor)} planned` : null,
    day.spentMinor + day.plannedMinor === 0 ? 'Nothing planned' : null, day.overMinor > 0 ? `${money(day.overMinor)} over` : null].filter(Boolean).join(' · ');
  const anyOver = days.some(d => d.overMinor > 0), lastOver = days.reduce((last, d, i) => d.overMinor > 0 ? i : last, -1);
  return <Stack gap={space.lg}>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="section" accessibilityRole="header">Weekly budget</Text>
        {budgetMinor > 0 ? <Row style={{ alignItems: 'baseline', gap: space.xs, flexWrap: 'wrap' }}>
          <Text role="title">{over ? money(total - budgetMinor) : money(budgetMinor - total)}</Text>
          <Text muted>{over ? `over your ${money(budgetMinor)} budget` : `left of your ${money(budgetMinor)} budget`}</Text>
        </Row> : <Text muted>Set a weekly budget to track your spending.</Text>}
      </Stack>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit weekly budget" hitSlop={space.xs} onPress={() => router.push('/onboarding?edit=budget')} style={{ minHeight: token('component.control.min-height'), justifyContent: 'center', marginTop: -space.xxs }}>
        <Text role="label" style={{ color: colors.brand }}>Edit</Text>
      </Pressable>
    </Row>
    {budgetMinor > 0 ? <>
      <View><CitrusWheel days={days} today={today} selected={selected} onSelect={onSelect} plate={plate} /></View>
      <View accessibilityLiveRegion="polite" style={{ gap: space.xxs }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text role="body-strong">{dayName.format(noon(day.date))}{day.date === today ? ' · Today' : ''}</Text>
          <Text role="body-strong">{money(day.allowanceMinor)}<Text role="small" muted> allowance</Text></Text>
        </Row>
        <Text muted>{parts}</Text>
      </View>
      <Stack gap={space.xs}>
        <Row style={{ flexWrap: 'wrap', columnGap: space.md, rowGap: space.xxs }}>
          <Key swatch="spent">Spent</Key><Key swatch="planned">Planned</Key><Key swatch="track">Daily allowance</Key>{anyOver ? <Key swatch="over">Over</Key> : null}
        </Row>
        {lastOver >= 0 && lastOver < 6 ? <Text role="caption" muted>Days after an overspend share what’s left, so their petals get shorter.</Text> : null}
      </Stack>
    </> : null}
  </Stack>;
}
