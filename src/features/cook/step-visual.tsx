import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { FoodImage } from '@/components/food-image';
import { Text } from '@/components/ui';
import type { CookAction, CookStep } from '@/fixtures/cook-guides';
import { colors, radius, space } from '@/theme';

const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Steps where ingredients go into a pan, pot or bowl: they get the drop-in motion. */
const DROPS = new Set<CookAction>(['sear', 'saute', 'boil', 'simmer', 'roast', 'toss', 'mix', 'whisk', 'marinate', 'assemble', 'season', 'toast']);

const Panel = ({ children, label }: { children: React.ReactNode; label: string }) => <View accessible accessibilityLabel={label}
  style={{ width: '100%', aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.subtle, alignItems: 'center', justifyContent: 'center', gap: space.xs, overflow: 'hidden' }}>{children}</View>;

/**
 * The visual for a step, chosen by what helps most: the oven temperature, the burner level, a countdown ring for timed steps,
 * ingredients dropping into the pan, or just the ingredients.
 */
export function StepVisual({ step, ids, left, total, finished }: { step: CookStep; ids: string[]; left?: number; total?: number; finished?: boolean }) {
  if (step.heat?.kind === 'oven') return <Panel label={`Oven ${step.heat.temp}`}>
    <Text role="label" muted style={{ letterSpacing: 1.5 }}>OVEN</Text>
    <Text role="display" style={{ fontSize: 56, lineHeight: 60 }}>{step.heat.temp.split(' / ')[0]}</Text>
    <Text muted>{step.heat.temp.split(' / ')[1]}</Text>
  </Panel>;
  if (step.timer && total) return <Panel label={`Timer ${clock(left ?? total)}`}>
    <Ring progress={finished ? 0 : (left ?? total) / total} />
    <View style={{ position: 'absolute', alignItems: 'center', gap: 2 }}>
      <Text role="display" style={{ fontVariant: ['tabular-nums'] }}>{finished ? 'Done' : clock(left ?? total)}</Text>
      {step.heat?.kind === 'stove' ? <Text role="small" muted>{step.heat.level} heat</Text> : null}
    </View>
  </Panel>;
  if (step.heat?.kind === 'stove') return <Panel label={`${step.heat.level} heat`}><Flame level={step.heat.level} /></Panel>;
  if (ids.length && DROPS.has(step.action)) return <Panel label="Ingredients going in"><DropIn ids={ids.slice(0, 3)} /></Panel>;
  if (ids.length) return <Panel label="Ingredients">
    <View style={{ flexDirection: 'row', gap: space.md }}>{ids.slice(0, 3).map(id => <FoodImage key={id} foodId={id} size={ids.length > 2 ? 84 : 110} />)}</View>
  </Panel>;
  return <Panel label={step.title}><Text role="label" muted style={{ letterSpacing: 1.5 }}>{step.action.toUpperCase()}</Text></Panel>;
}

function Ring({ progress }: { progress: number }) {
  const size = 150, stroke = 10, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return <Svg width={size} height={size} accessibilityElementsHidden>
    <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={stroke} fill="none" />
    <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.brand} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c * progress} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
  </Svg>;
}

function Flame({ level }: { level: 'low' | 'medium' | 'high' }) {
  const on = { low: 1, medium: 2, high: 3 }[level];
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs }}>
      {[1, 2, 3].map(n => <View key={n} style={{ width: 28, height: 24 + n * 20, borderRadius: radius.control / 2, backgroundColor: n <= on ? colors.brand : colors.border }} />)}
    </View>
    <Text role="body-strong">{level[0].toUpperCase() + level.slice(1)} heat</Text>
  </>;
}

/** A flat pan with the step's ingredients dropping in one after another, on a loop. */
function DropIn({ ids }: { ids: string[] }) {
  return <View style={{ alignItems: 'center', justifyContent: 'flex-end', height: 190, width: 240 }}>
    <View style={{ width: 220, height: 56, borderRadius: 110, backgroundColor: colors.ink, opacity: 0.88 }} />
    <View style={{ position: 'absolute', bottom: 24, width: 160, height: 100, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }}>
      {ids.map((id, i) => <Dropper key={id} id={id} index={i} count={ids.length} />)}
    </View>
  </View>;
}
function Dropper({ id, index, count }: { id: string; index: number; count: number }) {
  const y = useSharedValue(-110), o = useSharedValue(0);
  useEffect(() => {
    const drop = withSequence(
      withTiming(-110, { duration: 0 }),
      withTiming(0, { duration: 520, easing: Easing.bezier(0.5, 0, 0.9, 0.6) }),
      withTiming(-8, { duration: 120, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 140, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: 1500 }), withTiming(-110, { duration: 0 }));
    const fade = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 160 }), withTiming(1, { duration: 2000 }), withTiming(0, { duration: 260 }));
    y.value = withDelay(index * 450, withRepeat(drop, -1)); o.value = withDelay(index * 450, withRepeat(fade, -1));
  }, [index, y, o]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  const size = count > 2 ? 64 : 76;
  return <Animated.View style={[{ marginHorizontal: count > 2 ? -6 : 0 }, style]}><FoodImage foodId={id} size={size} /></Animated.View>;
}
