import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { IngredientPhoto } from '@/components/food-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Chip, Dialog, Icon, IconButton, Row, Screen, Stack, Text, type IconName } from '@/components/ui';
import { ingredientRole } from '@/fixtures/ingredient-roles';
import { swaps as swapOptions } from '@/fixtures/swaps';
import { setDraftSwap, useDraftSwaps } from '@/state/draft-swaps';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Recipe } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { householdPortionFactor, localDate, money, recipeCostMinor, sharedIngredientCounts, weekBudgetStatus } from '@/services/planning';
import { BudgetImpact } from '@/components/budget-dock';
import { RecipeImage } from './recipe-card';
import { AddToPlan } from '@/features/planning/add-to-plan';
import { colors, radius, space, token, typography } from '@/theme';
import { ingredientQuantity } from '@/services/quantities';
import { layout } from '@/theme/layout';

export function ServingCounter({ value, onChange, disabled }: { value: number; onChange: (n: number) => void; disabled?: boolean }) {
  return <Row style={{ width: layout.servingCounterWidth, justifyContent: 'space-between', gap: 0 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Decrease servings" disabled={disabled || value <= 1} onPress={() => onChange(value - 1)} style={styles.counterButton}><Icon name="minusCircle" size={space.lg} color={colors.muted} /></Pressable>
    <Text muted>Servings:</Text><Text role="body-strong" accessibilityLiveRegion="polite">{value}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Increase servings" disabled={disabled || value >= 12} onPress={() => onChange(value + 1)} style={styles.counterButton}><Icon name="plusCircle" size={space.lg} color={colors.muted} /></Pressable>
  </Row>;
}
export function RecipeActionBar({ recipe, servings, setServings, onSaved }: { recipe: Recipe; servings: number; setServings: (n: number) => void; onSaved: () => void }) {
  const { busy, data } = useApp();
  const add = recipeCostMinor(recipe, servings, householdPortionFactor(data.household), data.sales);
  // The budget follows you onto the recipe: what this meal adds to the week and what is left afterwards.
  return <Stack gap={space.md}>
    {recipe.estimateMinor != null ? <BudgetImpact status={weekBudgetStatus(data, localDate())} addMinor={add} compact /> : null}
    <Row style={{ justifyContent: 'space-between', gap: space.lg }}><ServingCounter value={servings} onChange={setServings} disabled={busy} />
      <Button label={add > 0 ? `Add to plan · ${money(add)}` : 'Add to plan'} style={{ flex: 1 }} busy={busy} onPress={onSaved} /></Row>
  </Stack>;
}
export function DetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = findRecipe(id);
  const { data, change, busy } = useApp();
  const [servings, setServings] = useState(data.household.size);
  const [added, setAdded] = useState(false);
  const [sharing, setSharing] = useState(false);
  if (!recipe) return <Screen title="Recipe unavailable" back={() => router.back()}><Button label="Browse recipes" onPress={() => router.replace('/recipes')} /></Screen>;
  const p = recipePresentation[recipe.id];
  const title = p?.title ?? recipe.title;
  const shared = sharedIngredientCounts(data, recipe.id);
  const facts: { icon: IconName; value: string; label: string }[] = [
    { icon: 'whisk', value: p?.prep != null ? `${p.prep} mins` : '—', label: 'Prep Time' },
    { icon: 'chef', value: p?.cook != null ? `${p.cook} mins` : `${recipe.minutes} mins`, label: 'Cook Time' },
    { icon: 'dollar', value: p?.priceMinor != null ? money(p.priceMinor) : '$—', label: 'Est. Per serving' },
    { icon: 'fire', value: p?.calories != null ? String(p.calories) : '—', label: 'Est. Calories' },
  ];
  return <Screen contentStyle={{ paddingTop: layout.recipeScreenTop }} footer={<RecipeActionBar recipe={recipe} servings={servings} setServings={setServings} onSaved={() => setAdded(true)} />}>
    <View style={{ height: layout.heroPlate + space.lg - token('foundation.space.6') }}>
      <View style={{ paddingTop: space.lg - token('foundation.space.6') }}><RecipeImage recipe={recipe} large /></View>
      <Row style={{ position: 'absolute', top: 0, left: 0, right: 0, justifyContent: 'space-between' }}><IconButton name="back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/recipes')} /><IconButton name="share" label="Share this recipe" onPress={() => setSharing(true)} /></Row>
    </View>
    <Text role="display" accessibilityRole="header">{title}</Text>
    <Row style={{ gap: 0 }}>{facts.map((fact, i) => <View key={fact.label} style={{ flex: 1 }}>
      <Stack gap={space.xxs} style={{ alignItems: 'center' }}><Icon name={fact.icon} color={colors.muted} /><Text muted>{fact.value}</Text><Text role="caption" muted>{fact.label}</Text></Stack>
      {i < facts.length - 1 ? <View style={{ position: 'absolute', right: 0, top: space.md + token('foundation.space.2'), height: space.xl, width: token('component.divider.width'), backgroundColor: colors.border, opacity: token('component.control.opacity.disabled') }} /> : null}
    </View>)}</Row>
    <Pressable accessibilityRole="button" accessibilityLabel={`Show all ingredients for ${title}`} accessibilityHint="Opens the full ingredients list" testID="recipe-ingredients-widget"
      onPress={() => router.push({ pathname: '/recipes/ingredients', params: { id: recipe.id, servings } })}>
      <Stack gap={space.sm}><Row style={{ justifyContent: 'space-between' }}><Text role="body-strong">Ingredients</Text><Text role="caption" muted>Show all</Text></Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {recipe.ingredients.map(i => [i.foodId, i.label]).map(([foodId, label]) => <Stack key={foodId} gap={space.xs} style={{ width: layout.ingredientItem }}><IngredientPhoto foodId={foodId} overlap={shared[foodId]} /><Text role="caption" muted numberOfLines={1}>{label}</Text></Stack>)}
      </ScrollView>
      </Stack>
    </Pressable>
    <Stack gap={space.xs}><Text role="body-strong">Tools</Text><Text muted>{p?.tools ?? 'Knife, cutting board, mixing bowl, and cookware for this recipe.'}</Text></Stack>
    <Stack gap={space.xs}><Text role="body-strong">Description</Text><Text muted>{recipe.description}</Text></Stack>
    <Stack gap={space.xs}><Text role="body-strong">Nutrition Info</Text><Row>{[['Calories', p?.calories ?? '—'], ['Protein', recipe.nutrition.proteinG == null ? '—' : `${recipe.nutrition.proteinG}g`], ['Carbs', recipe.nutrition.carbohydrateG == null ? '—' : `${recipe.nutrition.carbohydrateG}g`], ['Fat', recipe.nutrition.fatG == null ? '—' : `${recipe.nutrition.fatG}g`]].map(([name, value]) => <Stack key={name} gap={space.xxs} style={{ flex: 1 }}><Text role="body-strong">{value}</Text><Text role="caption" muted>{name}</Text></Stack>)}</Row><Text role="small" muted>Per serving · Unavailable values shown as —</Text></Stack>
    <Stack gap={space.sm}><Text role="body-strong">Method</Text>{recipe.steps.map((step, i) => <Stack key={step} gap={space.xs}><Text role="label">{i + 1} · Step {i + 1}</Text><Text muted>{step}</Text></Stack>)}</Stack>
    {recipe.scalingNotes.length ? <Stack gap={space.xs}><Text role="body-strong">Serving notes</Text>{recipe.scalingNotes.map(note => <Text key={note} muted>{note}</Text>)}</Stack> : null}
    {added ? <AddToPlan recipe={recipe} onClose={() => setAdded(false)} servings={servings} /> : null}
    <Dialog visible={sharing} title="Share this recipe" onClose={() => setSharing(false)}><Text>{title}</Text><Button label={data.savedRecipeIds.includes(recipe.id) ? 'Remove saved recipe' : 'Save recipe'} disabled={busy} onPress={() => void change(d => ({ ...d, savedRecipeIds: d.savedRecipeIds.includes(recipe.id) ? d.savedRecipeIds.filter(i => i !== recipe.id) : [...d.savedRecipeIds, recipe.id] }))} /><Button label="Back to recipe" variant="secondary" onPress={() => setSharing(false)} /></Dialog>
  </Screen>;
}
export function IngredientsScreen() {
  const { id, servings: initial, factor } = useLocalSearchParams<{ id: string; servings?: string; factor?: string }>();
  const { data } = useApp();
  const recipe = findRecipe(id);
  const [servings, setServings] = useState(Math.max(1, Math.min(12, Number(initial) || data.household.size)));
  const [added, setAdded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const swaps = useDraftSwaps(id ?? '');
  if (!recipe) return <Screen title="Recipe unavailable"><Button label="Browse recipes" onPress={() => router.replace('/recipes')} /></Screen>;
  const shared = sharedIngredientCounts(data, recipe.id);
  const categories = [...new Set(recipe.ingredients.map(i => i.aisle))];
  const portionFactor = Number(factor) || householdPortionFactor(data.household);
  const choose = (foodId: string, swap: { label: string; foodId?: string } | null) => { setDraftSwap(recipe.id, foodId, swap); setTyped(''); };
  return <Screen contentStyle={{ paddingTop: layout.recipeScreenTop }} back={() => router.back()} title="Ingredients" largeTitle footer={<RecipeActionBar recipe={recipe} servings={servings} setServings={setServings} onSaved={() => setAdded(true)} />}>
    <Text muted>Tap any ingredient to see what it does in the dish, or to swap it for something you’d rather use.</Text>
    {categories.map(category => <Stack key={category}><Text role="body-strong">{category}</Text>{recipe.ingredients.filter(i => i.aisle === category).map(item => {
      const swap = swaps[item.foodId];
      const open = selected === item.foodId;
      return <View key={item.foodId}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${swap?.label ?? item.label}. ${open ? 'Hide details' : 'Show details'}`} onPress={() => { setSelected(open ? null : item.foodId); setTyped(''); }}><Row style={{ gap: space.md }}>
          <IngredientPhoto foodId={swap?.foodId ?? item.foodId} overlap={shared[item.foodId]} /><Stack gap={0} style={{ flex: 1 }}><Text role="body-strong">{swap?.label ?? item.label}</Text>{swap ? <Text role="caption" muted>instead of {item.label.toLowerCase()}</Text> : item.preparation ? <Text role="caption">{item.preparation}</Text> : null}</Stack><Text muted style={item.preparation ? { alignSelf: 'flex-start' } : undefined}>{ingredientQuantity({ ...item, amount: item.amount * servings * portionFactor / recipe.baseServings })}</Text>
        </Row></Pressable>
        {open ? <Stack gap={space.sm} style={{ paddingVertical: space.sm, paddingLeft: layout.ingredientPhoto + space.md }}>
          <Text muted>{ingredientRole(item.foodId, item.aisle)}</Text>
          <Text role="label">Swap for</Text>
          <Row style={{ flexWrap: 'wrap' }}>{(swapOptions[item.foodId] ?? []).map(option => <Chip key={option.label} label={option.label} selected={swap?.label === option.label} onPress={() => choose(item.foodId, { label: option.label, ...(option.foodId ? { foodId: option.foodId } : {}) })} />)}</Row>
          {(swapOptions[item.foodId] ?? []).some(option => swap?.label === option.label && option.note) ? <Text role="small" muted>{(swapOptions[item.foodId] ?? []).find(option => swap?.label === option.label)?.note}</Text> : null}
          <Row style={{ gap: space.sm }}>
            <TextInput value={typed} onChangeText={setTyped} placeholder="Something else" placeholderTextColor={colors.muted} maxLength={60} accessibilityLabel={`Something else instead of ${item.label}`}
              style={{ ...typography.small, flex: 1, color: colors.ink, backgroundColor: colors.card, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.sm, minHeight: layout.fieldHeight }} />
            <Button compact label="Use" variant="secondary" disabled={!typed.trim()} onPress={() => choose(item.foodId, { label: typed.trim() })} />
          </Row>
          {swap ? <Button compact label={`Use ${item.label.toLowerCase()} after all`} variant="ghost" onPress={() => choose(item.foodId, null)} /> : null}
        </Stack> : null}
      </View>;
    })}</Stack>)}
    {added ? <AddToPlan recipe={recipe} servings={servings} onClose={() => setAdded(false)} /> : null}
  </Screen>;
}
const styles = StyleSheet.create({ counterButton: { minHeight: token('component.control.min-height'), justifyContent: 'center', alignItems: 'center' } });
