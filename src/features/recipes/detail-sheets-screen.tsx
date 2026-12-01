import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { IngredientPhoto } from '@/components/food-image';
import { Button, Dialog, Icon, Row, Screen, Stack, Text, type IconName } from '@/components/ui';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { useApp } from '@/state/app-state';
import { money, sharedIngredientCounts } from '@/services/planning';
import { restrictionLabel, restrictionsIn } from '@/services/restrictions';
import { warningText } from '@/components/budget-dock';
import { AddToPlan } from '@/features/planning/add-to-plan';
import { colors, radius, shadow, space, token } from '@/theme';
import { layout } from '@/theme/layout';
import { RecipeImage } from './recipe-card';
import { RecipeActionBar } from './detail-screen';

/** Recipe page v2: the plate sits on the canvas and the whole details page, from the title down, is a page sheet that
 * slides up on open and rises over the plate as you scroll. The previous page is kept at /recipes/classic/[id]. */
const peek = layout.recipeScreenTop + layout.heroPlate - space.xl;

/** Figma CRUMBS/Navigation/StickyHeader. Top: chip buttons with the soft shadow over the plate. Stuck: surface + title fade in while the chips and their shadow fade out.
 * Padding: status inset + 8 above, 8 below, 20 gutter, 12 either side of the title. */
function HeaderButton({ icon, label, onPress, chip }: { icon: IconName; label: string; onPress: () => void; chip: Animated.AnimatedInterpolation<number> }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.headerButton}>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.headerChip, shadow, { opacity: chip }]} />
    <Icon name={icon} />
  </Pressable>;
}
function StickyHeader({ title, scrollY, onBack, onShare }: { title: string; scrollY: Animated.Value; onBack: () => void; onShare: () => void }) {
  const inset = useSafeAreaInsets().top;
  const fade = (from: number, to: number, a = 0, b = 1) => scrollY.interpolate({ inputRange: [0, from, to], outputRange: [a, a, b], extrapolate: 'clamp' });
  const surface = fade(90, 200), titleOpacity = fade(130, 200), chip = fade(90, 200, 1, 0);
  return <View style={styles.header} pointerEvents="box-none">
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.headerSurface, { opacity: surface }]} />
    <View style={[styles.headerRow, { paddingTop: inset + space.xs }]} pointerEvents="box-none">
      <HeaderButton icon="back" label="Go back" onPress={onBack} chip={chip} />
      <Animated.View pointerEvents="none" style={{ flex: 1, opacity: titleOpacity }}><Text role="body-strong" numberOfLines={1} style={{ textAlign: 'center' }}>{title}</Text></Animated.View>
      <HeaderButton icon="share" label="Share this recipe" onPress={onShare} chip={chip} />
    </View>
  </View>;
}

export function SheetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = findRecipe(id);
  const { data, change, busy } = useApp();
  const [servings, setServings] = useState(data.household.size);
  const [added, setAdded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(1)).current;
  const scroller = useRef<ScrollViewInstance>(null);
  const [settled, setSettled] = useState(false);
  // Hold the page at the top while it slides in, so stray scroll momentum or a restored offset can't pull the sheet over the plate.
  useEffect(() => {
    scroller.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(slide, { toValue: 0, duration: 380, useNativeDriver: Platform.OS !== 'web' }).start(() => { scroller.current?.scrollTo({ y: 0, animated: false }); setSettled(true); });
  }, [slide]);
  if (!recipe) return <Screen title="Recipe unavailable" back={() => router.back()}><Button label="Browse recipes" onPress={() => router.replace('/recipes')} /></Screen>;
  const p = recipePresentation[recipe.id];
  const title = p?.title ?? recipe.title;
  const shared = sharedIngredientCounts(data, recipe.id);
  const hits = restrictionsIn(recipe, data.household.avoidedIngredients ?? []);
  const g = (v: number | null | undefined) => v == null ? '—' : `${v}g`;
  const facts: { icon: IconName; value: string; label: string }[] = [
    { icon: 'whisk', value: p?.prep != null ? `${p.prep} mins` : '—', label: 'Prep Time' },
    { icon: 'chef', value: p?.cook != null ? `${p.cook} mins` : `${recipe.minutes} mins`, label: 'Cook Time' },
    { icon: 'dollar', value: p?.priceMinor != null ? money(p.priceMinor) : '$—', label: 'Est. Per serving' },
    { icon: 'fire', value: p?.calories != null ? String(p.calories) : '—', label: 'Est. Calories' },
  ];
  const n = recipe.nutrition;
  const surface = scrollY.interpolate({ inputRange: [0, peek * 0.7], outputRange: [colors.canvas, colors.card], extrapolate: 'clamp' });
  const heroStyle = { opacity: scrollY.interpolate({ inputRange: [0, peek], outputRange: [1, 0.35], extrapolate: 'clamp' }),
    transform: [{ scale: scrollY.interpolate({ inputRange: [0, peek], outputRange: [1, 0.92], extrapolate: 'clamp' }) }] };
  return <View style={styles.root}>
    <StickyHeader title={title} scrollY={scrollY} onBack={() => router.canGoBack() ? router.back() : router.replace('/recipes')} onShare={() => setSharing(true)} />
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <View style={styles.column}>
        <Animated.View style={[styles.hero, heroStyle]} pointerEvents="none"><RecipeImage recipe={recipe} large /></Animated.View>
        <Animated.View style={[styles.layer, { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 640] }) }] }]}>
          <Animated.ScrollView ref={scroller} scrollEnabled={settled} testID="recipe-sheet" showsVerticalScrollIndicator={false} scrollEventThrottle={16}
            style={styles.layer} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}>
            <View style={{ height: peek }} />
            <Animated.View style={[styles.sheet, { backgroundColor: surface }]}>
              <Text role="display" accessibilityRole="header">{title}</Text>
              <Row style={{ gap: 0 }}>{facts.map((fact, i) => <View key={fact.label} style={{ flex: 1 }}>
                <Stack gap={space.xxs} style={{ alignItems: 'center' }}><Icon name={fact.icon} color={colors.muted} /><Text muted>{fact.value}</Text><Text role="caption" muted>{fact.label}</Text></Stack>
                {i < facts.length - 1 ? <View style={styles.factDivider} /> : null}
              </View>)}</Row>
              {hits.length ? <Text role="small" style={{ color: warningText, fontFamily: 'MatterSemibold' }}>{restrictionLabel(hits)} from your avoid list: {[...new Set(hits.flatMap(h => h.ingredients))].join(', ').toLowerCase()}.</Text> : null}
              <Pressable accessibilityRole="button" accessibilityLabel={`Show all ingredients for ${title}`} accessibilityHint="Opens the full ingredients list" testID="recipe-ingredients-widget"
                onPress={() => router.push({ pathname: '/recipes/ingredients', params: { id: recipe.id, servings } })}>
                <Stack gap={space.sm}><Row style={{ justifyContent: 'space-between' }}><Text role="body-strong">Ingredients</Text><Text role="caption" muted>Show all</Text></Row>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
                    {recipe.ingredients.map(i => <Stack key={i.foodId} gap={space.xs} style={{ width: layout.ingredientItem }}><IngredientPhoto foodId={i.foodId} overlap={shared[i.foodId]} /><Text role="caption" muted numberOfLines={1}>{i.label}</Text></Stack>)}
                  </ScrollView>
                </Stack>
              </Pressable>
              <Stack gap={space.xs}><Text role="body-strong">Description</Text><Text muted>{recipe.description}</Text></Stack>
              <Stack gap={space.xs}><Text role="body-strong">Tools</Text><Text muted>{p?.tools ?? 'Knife, cutting board, mixing bowl, and cookware for this recipe.'}</Text></Stack>
              <Stack gap={space.xs}><Text role="body-strong">Nutrition Info</Text>
                <Row>{[['Calories', p?.calories ?? '—'], ['Protein', g(n.proteinG)], ['Carbs', g(n.carbohydrateG)], ['Fat', g(n.fatG)]].map(([name, value]) => <Stack key={name} gap={space.xxs} style={{ flex: 1 }}><Text role="body-strong">{value}</Text><Text role="caption" muted>{name}</Text></Stack>)}</Row>
                <Text role="small" muted>Per serving · Unavailable values shown as —</Text></Stack>
              <Stack gap={space.sm}><Text role="body-strong">Method</Text>{recipe.steps.map((step, i) => <Stack key={step} gap={space.xs}><Text role="label">{i + 1} · Step {i + 1}</Text><Text muted>{step}</Text></Stack>)}</Stack>
              {recipe.scalingNotes.length ? <Stack gap={space.xs}><Text role="body-strong">Serving notes</Text>{recipe.scalingNotes.map(note => <Text key={note} muted>{note}</Text>)}</Stack> : null}
            </Animated.View>
          </Animated.ScrollView>
        </Animated.View>
      </View>
    </SafeAreaView>
    <Animated.View style={{ backgroundColor: surface }}><SafeAreaView edges={['bottom']} style={styles.footer}><View style={styles.footerInner}><RecipeActionBar recipe={recipe} servings={servings} setServings={setServings} onSaved={() => setAdded(true)} /></View></SafeAreaView></Animated.View>
    {added ? <AddToPlan recipe={recipe} onClose={() => setAdded(false)} servings={servings} /> : null}
    <Dialog visible={sharing} title="Share this recipe" onClose={() => setSharing(false)}><Text>{title}</Text>
      <Button label={data.savedRecipeIds.includes(recipe.id) ? 'Remove saved recipe' : 'Save recipe'} disabled={busy} onPress={() => void change(d => ({ ...d, savedRecipeIds: d.savedRecipeIds.includes(recipe.id) ? d.savedRecipeIds.filter(i => i !== recipe.id) : [...d.savedRecipeIds, recipe.id] }))} />
      <Button label="Back to recipe" variant="secondary" onPress={() => setSharing(false)} /></Dialog>
  </View>;
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  layer: { flex: 1, backgroundColor: 'transparent' },
  column: { flex: 1, width: '100%', maxWidth: layout.canvasWidth, alignSelf: 'center' },
  hero: { position: 'absolute', top: layout.recipeScreenTop - space.lg, left: 0, right: 0 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  headerSurface: { backgroundColor: colors.subtle, ...shadow },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, width: '100%', maxWidth: layout.canvasWidth, alignSelf: 'center', paddingHorizontal: space.gutter, paddingBottom: space.xs },
  headerButton: { width: token('component.control.min-height'), height: token('component.control.min-height'), alignItems: 'center', justifyContent: 'center' },
  headerChip: { backgroundColor: colors.subtle, borderRadius: radius.control },
  sheet: { borderTopLeftRadius: radius.card * 1.5, borderTopRightRadius: radius.card * 1.5, paddingHorizontal: space.gutter, paddingTop: space.lg,
    paddingBottom: space.xxl * 2, gap: token('component.screen.section-gap'), minHeight: 900 },
  factDivider: { position: 'absolute', right: 0, top: space.md + token('foundation.space.2'), height: space.xl, width: token('component.divider.width'), backgroundColor: colors.border },
  footer: { alignItems: 'center' },
  footerInner: { width: '100%', maxWidth: layout.canvasWidth, padding: token('component.action-bar.padding') },
});
