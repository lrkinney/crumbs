import { useEffect, useMemo, useRef } from 'react';
import { Modal, PanResponder, Platform, Pressable, ScrollView, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import { Row, Stack, Text } from '@/components/ui';
import { warningText } from '@/components/budget-dock';
import { recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { useApp } from '@/state/app-state';
import { localDate, mealCostMinor, money, weekBudgetDays } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';
import { layout } from '@/theme/layout';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const noon = (date: string) => new Date(`${date}T12:00:00`);
const TOOTH = 14, TOOTH_HEIGHT = 8, SOFTEN = 3;

/** The torn, perforated top edge of the paper, with the points softened by a few pixels. A faint copy sits behind it for a little shadow. */
function Perforation({ width }: { width: number }) {
  // The shape is drawn a little smaller and stroked with round joins, which rounds every point by SOFTEN pixels.
  const n = Math.max(1, Math.round(width / TOOTH)), w = (width - SOFTEN * 2) / n, r = SOFTEN;
  const points = `${r},${TOOTH_HEIGHT + r + 2} ` + Array.from({ length: n }, (_, i) => `${r + (i + 0.5) * w},${r} ${r + (i + 1) * w},${TOOTH_HEIGHT + r * 0.4}`).join(' ') + ` ${width - r},${TOOTH_HEIGHT + r + 2}`;
  return <Svg width={width} height={TOOTH_HEIGHT + 1} style={{ position: 'absolute', top: -TOOTH_HEIGHT, left: 0 }} pointerEvents="none">
    <Polygon points={points} fill="#000000" fillOpacity={0.12} stroke="#000000" strokeOpacity={0.12} strokeWidth={r * 2} strokeLinejoin="round" transform="translate(0 -2)" />
    <Polygon points={points} fill={colors.card} stroke={colors.card} strokeWidth={r * 2} strokeLinejoin="round" />
  </Svg>;
}

/**
 * This week's plan as a receipt, in a page sheet: it slides up half way, and the grabber can be dragged up to fill the screen (or tapped to
 * toggle) and down to close. Every meal is a line with its price and a running total; amounts that are over the weekly budget are in the
 * warning colour, and nothing else is highlighted.
 */
export function ReceiptSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { data } = useApp();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const FULL = insets.top + space.sm, HALF = Math.round(height * 0.36);
  const top = useSharedValue(height);
  const startTop = useRef(0);
  // Edge to edge on phones (the app column is 402 wide, and phones can be wider than that); only a wide desktop window keeps the column width.
  const sheetWidth = width <= 600 ? width : Math.min(width, layout.canvasWidth);

  useEffect(() => {
    if (!visible) return;
    top.value = height;
    top.value = withTiming(HALF, { duration: 340, easing: Easing.out(Easing.cubic) });
  }, [visible, height, HALF, top]);

  const settle = (target: number) => { top.value = withTiming(target, { duration: 260, easing: Easing.out(Easing.cubic) }, finished => { if (finished && target >= height) scheduleOnRN(onClose); }); };
  const drag = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { cancelAnimation(top); startTop.current = top.value; },
    onPanResponderMove: (_, g) => { top.value = Math.min(height, Math.max(FULL, startTop.current + g.dy)); },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) < 5 && Math.abs(g.dy) < 5) { settle(top.value <= (FULL + HALF) / 2 ? HALF : FULL); return; }   // a tap toggles
      const projected = top.value + g.vy * 180;                                                                        // a flick carries it on
      const near = [FULL, HALF, height].reduce((best, t) => Math.abs(t - projected) < Math.abs(best - projected) ? t : best, FULL);
      settle(near);
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [height, FULL, HALF]);
  const sheetStyle = useAnimatedStyle(() => ({ top: top.value }));

  const today = localDate();
  const budget = data.household.budgetMinor;
  const days = weekBudgetDays(data, today, budget);
  let running = 0;
  const lines: React.ReactNode[] = [];
  for (const day of days) {
    const meals = data.meals.filter(m => m.date === day.date);
    const label = weekday.format(noon(day.date)).toUpperCase();
    if (!meals.length) { lines.push(<Line key={day.date} label={label} muted name="Nothing planned" price="–" running="" />); continue; }
    for (const meal of meals) {
      const recipe = findRecipe(meal.recipeId);
      if (!recipe) continue;
      running += mealCostMinor(meal, data.sales);
      lines.push(<Line key={meal.id} label={label} recipe={recipe} name={recipePresentation[recipe.id]?.title ?? recipe.title}
        detail={`${meal.status === 'cooked' ? 'cooked' : day.date === today ? 'today' : 'planned'} · ${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}`}
        price={recipe.estimateMinor == null ? '—' : money(mealCostMinor(meal, data.sales))} running={money(running)} over={running > budget} />);
    }
  }
  const over = running > budget;
  const webTouch = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : {}) as ViewStyle;

  return <Modal visible={visible} transparent animationType="none" onRequestClose={() => settle(height)}>
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Pressable style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} accessibilityRole="button" accessibilityLabel="Close the receipt" onPress={() => settle(height)} />
      <Animated.View accessibilityViewIsModal style={[{ position: 'absolute', bottom: 0, width: sheetWidth, backgroundColor: colors.card,
        boxShadow: [{ offsetX: 0, offsetY: -4, blurRadius: 18, color: 'rgba(0,0,0,0.18)' }] }, sheetStyle]}>
        <Perforation width={sheetWidth} />
        <View {...drag.panHandlers} style={[{ paddingTop: space.xs, paddingBottom: space.sm, paddingHorizontal: space.gutter, gap: space.sm }, webTouch]}
          accessible accessibilityRole="adjustable" accessibilityLabel="Receipt. Drag up to see all of it, or down to close." accessibilityActions={[{ name: 'increment', label: 'Expand' }, { name: 'decrement', label: 'Close' }]}
          onAccessibilityAction={e => settle(e.nativeEvent.actionName === 'increment' ? FULL : height)}>
          <View style={{ alignSelf: 'center', width: space.xxl, height: space.xxs + 1, borderRadius: radius.pill, backgroundColor: colors.border }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text role="title" accessibilityRole="header">This week’s plan</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Done" hitSlop={space.xs} onPress={() => settle(height)} style={{ minHeight: token('component.control.min-height'), justifyContent: 'center' }}><Text role="label" style={{ color: colors.brand }}>Done</Text></Pressable>
          </Row>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: space.gutter, paddingBottom: insets.bottom + space.xxl, gap: space.lg }} showsVerticalScrollIndicator={false}>
          <Stack gap={space.xs}>
            <Row style={{ justifyContent: 'flex-end', gap: space.sm }}><Text role="label-small" muted style={{ width: 64, textAlign: 'right' }}>MEAL</Text><Text role="label-small" muted style={{ width: 64, textAlign: 'right' }}>RUNNING</Text></Row>
            {lines}
          </Stack>
          <Stack gap={space.xxs}>
            <Row style={{ justifyContent: 'space-between' }}><Text>Cooked + planned</Text><Text role="body-strong">{money(running)}</Text></Row>
            <Row style={{ justifyContent: 'space-between' }}><Text>Weekly budget</Text><Text role="body-strong">{money(budget)}</Text></Row>
          </Stack>
          <View accessible accessibilityLabel={`${over ? 'Over' : 'Left'} ${money(Math.abs(budget - running))}`} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: space.sm }}>
            <Text role="label" style={{ color: over ? warningText : colors.brand }}>{over ? 'OVER' : 'LEFT'}</Text>
            <Text role="title" style={{ color: over ? warningText : colors.brand }}>{money(Math.abs(budget - running))}</Text>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  </Modal>;
}

function Line({ label, recipe, name, detail, price, running, muted, over }: { label: string; recipe?: ReturnType<typeof findRecipe>; name: string; detail?: string; price: string; running: string; muted?: boolean; over?: boolean }) {
  return <Row style={{ gap: space.sm, paddingVertical: space.xs, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border }}>
    <Text role="label-small" muted style={{ width: 30 }}>{label}</Text>
    {recipe ? <Image source={recipePlate(recipe, 'tile')} contentFit="contain" style={{ width: 32, height: 32 }} accessible={false} /> : <View style={{ width: 32 }} />}
    <Stack gap={0} style={{ flex: 1 }}><Text role="body" muted={muted}>{name}</Text>{detail ? <Text role="caption" muted>{detail}</Text> : null}</Stack>
    <Text role="body-strong" style={{ width: 64, textAlign: 'right', ...(over ? { color: warningText } : null) }}>{price}</Text>
    <Text role="small" muted={!over} style={{ width: 64, textAlign: 'right', ...(over ? { color: warningText } : null) }}>{running}</Text>
  </Row>;
}
