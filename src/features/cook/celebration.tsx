import { useEffect, useMemo } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { FoodImage, hasFoodImage } from '@/components/food-image';
import { AppScreen } from '@/components/app-screen';
import { Button, Stack, Text } from '@/components/ui';
import { emptyPlate, recipePlate } from '@/features/recipes/recipe-card';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal, Recipe } from '@/models/domain';
import { mealNeeds } from '@/services/cooking';
import { colors, space, token } from '@/theme';

const STAGE = 320, PLATE = 250, FLY = 460, GAP = 430;
const BURST = [colors.brand, token('semantic.color.overlap.surface'), colors.success, colors.brand, token('semantic.color.overlap.surface'), colors.success, colors.brand, token('semantic.color.overlap.surface'), colors.success, colors.brand] as const;

/** The ingredient photos that will fly in: the meal's own, a few of them, with a photo each. */
export function celebrationIngredients(meal: Meal) {
  const ids = mealNeeds(meal).filter(n => !n.staple).map(n => n.trackId ?? n.foodId);
  return [...new Set(ids)].filter(hasFoodImage).slice(0, 6);
}

/**
 * The finish: the meal's ingredients fly one by one onto an empty plate, which bursts into the finished dish. With reduced motion it simply shows the dish.
 */
export function Celebration({ meal, recipe, onContinue }: { meal: Meal; recipe: Recipe; onContinue: () => void }) {
  const ids = useMemo(() => celebrationIngredients(meal), [meal]);
  const total = ids.length * GAP + FLY;
  const reveal = useSharedValue(0), burst = useSharedValue(0), words = useSharedValue(0);
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (cancelled) return;
      if (reduced) { reveal.value = 1; burst.value = 1; words.value = 1; return; }
      reveal.value = withDelay(total, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
      burst.value = withDelay(total, withTiming(1, { duration: 800, easing: Easing.out(Easing.quad) }));
      words.value = withDelay(total + 350, withTiming(1, { duration: 500 }));
    });
    return () => { cancelled = true; };
  }, [total, reveal, burst, words]);

  const emptyStyle = useAnimatedStyle(() => ({ opacity: 1 - reveal.value }));
  const dishStyle = useAnimatedStyle(() => ({ opacity: reveal.value, transform: [{ scale: 0.9 + 0.1 * reveal.value + 0.07 * Math.sin(Math.PI * reveal.value) }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: words.value, transform: [{ translateY: (1 - words.value) * 12 }] }));
  const title = recipePresentation[recipe.id]?.title ?? recipe.title;

  return <AppScreen title="" back={false} bodyGap={space.xl}
    footer={<Button label="Continue" onPress={onContinue} />}>
    <View accessible accessibilityLabel={`${title} is ready`} style={{ alignItems: 'center', justifyContent: 'center', height: STAGE, marginTop: space.xxl }}>
      <Animated.View style={[{ position: 'absolute' }, emptyStyle]}><Image source={emptyPlate('hero')} contentFit="contain" style={{ width: PLATE, height: PLATE }} accessible={false} /></Animated.View>
      <Animated.View style={[{ position: 'absolute' }, dishStyle]}><Image source={recipePlate(recipe, 'hero')} contentFit="contain" style={{ width: PLATE, height: PLATE }} accessible={false} /></Animated.View>
      {BURST.map((color, i) => <Particle key={i} index={i} color={color} burst={burst} />)}
      {ids.map((id, i) => <Flyer key={id} id={id} index={i} count={ids.length} />)}
    </View>
    <Animated.View accessibilityLiveRegion="polite" style={textStyle}>
      <Stack gap={space.xs} style={{ alignItems: 'center' }}>
        <Text role="label" style={{ color: colors.brand }}>Nice work</Text>
        <Text role="display" style={{ textAlign: 'center' }}>{title}</Text>
        <Text muted>Cooked. Let’s update your pantry.</Text>
      </Stack>
    </Animated.View>
  </AppScreen>;
}

/** One ingredient flying in from outside the plate along a gentle curve, shrinking as it lands. */
function Flyer({ id, index, count }: { id: string; index: number; count: number }) {
  const progress = useSharedValue(0);
  const angle = (-90 + index * (360 / count) + 20) * Math.PI / 180;
  const x0 = Math.cos(angle) * 260, y0 = Math.sin(angle) * 260;
  useEffect(() => { progress.value = withDelay(index * GAP, withTiming(1, { duration: FLY, easing: Easing.in(Easing.cubic) })); }, [index, progress]);
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return { opacity: p === 0 ? 0 : p < 0.82 ? 1 : (1 - p) / 0.18, transform: [{ translateX: x0 * (1 - p) }, { translateY: y0 * (1 - p) - 70 * Math.sin(Math.PI * p) }, { scale: 1 - 0.5 * p }] };
  });
  return <Animated.View style={[{ position: 'absolute' }, style]}><FoodImage foodId={id} size={84} /></Animated.View>;
}

/** A flat dot that bursts outward from the plate when the dish appears. */
function Particle({ index, color, burst }: { index: number; color: string; burst: { value: number } }) {
  const angle = (index * 36 + 8) * Math.PI / 180, reach = 150 + (index % 3) * 22, size = 9 + (index % 3) * 4;
  const style = useAnimatedStyle(() => ({ opacity: burst.value === 0 ? 0 : 1 - burst.value, transform: [{ translateX: Math.cos(angle) * reach * burst.value }, { translateY: Math.sin(angle) * reach * burst.value }, { scale: 1 - 0.4 * burst.value }] }));
  return <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}
