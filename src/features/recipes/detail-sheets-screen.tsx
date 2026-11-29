import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FoodImage } from '@/components/food-image';
import { Button, Dialog, Icon, IconButton, Row, Screen, Sheet, Stack, Text, type IconName } from '@/components/ui';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { useApp } from '@/state/app-state';
import { householdPortionFactor, money } from '@/services/planning';
import { ingredientQuantity } from '@/services/quantities';
import { AddToPlan } from '@/features/planning/add-to-plan';
import { colors, radius, space, token } from '@/theme';
import { layout } from '@/theme/layout';
import { RecipeImage } from './recipe-card';
import { RecipeActionBar } from './detail-screen';

type SheetKey = 'ingredients' | 'method' | 'nutrition' | 'notes';

/** Recipe page v2: a calm summary page; the detail lives in page sheets. The previous page is kept at /recipes/classic/[id]. */
export function SheetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = findRecipe(id);
  const { data, change, busy } = useApp();
  const [servings, setServings] = useState(data.household.size);
  const [added, setAdded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [open, setOpen] = useState<SheetKey | null>(null);
  if (!recipe) return <Screen title="Recipe unavailable" back={() => router.back()}><Button label="Browse recipes" onPress={() => router.replace('/recipes')} /></Screen>;
  const p = recipePresentation[recipe.id];
  const title = p?.title ?? recipe.title;
  const portionFactor = householdPortionFactor(data.household);
  const n = recipe.nutrition;
  const g = (v: number | null | undefined) => v == null ? '—' : `${v}g`;
  const facts: { icon: IconName; value: string; label: string }[] = [
    { icon: 'whisk', value: p?.prep != null ? `${p.prep} mins` : '—', label: 'Prep Time' },
    { icon: 'chef', value: p?.cook != null ? `${p.cook} mins` : `${recipe.minutes} mins`, label: 'Cook Time' },
    { icon: 'dollar', value: p?.priceMinor != null ? money(p.priceMinor) : '$—', label: 'Per serving' },
    { icon: 'fire', value: p?.calories != null ? String(p.calories) : '—', label: 'Calories' },
  ];
  const categories = [...new Set(recipe.ingredients.map(i => i.aisle))];
  const sections: { key: SheetKey; label: string; summary: string }[] = [
    { key: 'ingredients', label: 'Ingredients', summary: `${recipe.ingredients.length} items · for ${servings} serving${servings === 1 ? '' : 's'}` },
    { key: 'method', label: 'Method', summary: `${recipe.steps.length} steps` },
    { key: 'nutrition', label: 'Nutrition', summary: `${p?.calories ?? '—'} kcal · ${g(n.proteinG)} protein per serving` },
    { key: 'notes', label: 'Tools & notes', summary: p?.tools ?? 'Knife, cutting board, mixing bowl, and cookware' },
  ];
  return <Screen contentStyle={{ paddingTop: layout.recipeScreenTop }} footer={<RecipeActionBar recipe={recipe} servings={servings} setServings={setServings} onSaved={() => setAdded(true)} />}>
    <View style={{ height: layout.heroPlate + space.lg - token('foundation.space.6') }}>
      <View style={{ paddingTop: space.lg - token('foundation.space.6') }}><RecipeImage recipe={recipe} large /></View>
      <Row style={{ position: 'absolute', top: 0, left: 0, right: 0, justifyContent: 'space-between' }}>
        <IconButton name="back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/recipes')} />
        <IconButton name="share" label="Share this recipe" onPress={() => setSharing(true)} />
      </Row>
    </View>
    <Stack gap={space.xs}><Text role="display" accessibilityRole="header">{title}</Text><Text muted>{recipe.description}</Text></Stack>
    <Row style={{ gap: 0 }}>{facts.map(fact => <Stack key={fact.label} gap={space.xxs} style={{ flex: 1, alignItems: 'center' }}>
      <Icon name={fact.icon} color={colors.muted} /><Text muted>{fact.value}</Text><Text role="caption" muted>{fact.label}</Text>
    </Stack>)}</Row>
    <Stack gap={space.sm}>{sections.map(section => <Pressable key={section.key} accessibilityRole="button" accessibilityLabel={`${section.label}, ${section.summary}`} accessibilityHint="Opens a sheet" testID={`recipe-sheet-${section.key}`}
      onPress={() => setOpen(section.key)} style={({ pressed }) => ({ backgroundColor: pressed ? token('semantic.color.action.secondary-pressed') : colors.card, borderRadius: radius.card, padding: token('component.card.padding') })}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Stack gap={space.xxs} style={{ flex: 1 }}><Text role="body-strong">{section.label}</Text><Text role="small" muted numberOfLines={1}>{section.summary}</Text></Stack>
        <Text muted>›</Text>
      </Row>
      {section.key === 'ingredients' ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs, paddingTop: space.sm }}>
        {recipe.ingredients.map(i => <View key={i.foodId} style={{ width: layout.ingredientItem }}><FoodImage foodId={i.foodId} /></View>)}
      </ScrollView> : null}
    </Pressable>)}</Stack>

    <Sheet visible={open === 'ingredients'} onClose={() => setOpen(null)} title="Ingredients" subtitle={`Quantities for ${servings} serving${servings === 1 ? '' : 's'}`} tall>
      {categories.map(category => <Stack key={category} gap={space.sm}><Text role="body-strong">{category}</Text>
        {recipe.ingredients.filter(i => i.aisle === category).map(item => <Row key={item.foodId} style={{ gap: space.md, alignItems: 'flex-start' }}>
          <FoodImage foodId={item.foodId} />
          <Stack gap={0} style={{ flex: 1 }}><Text role="body-strong">{item.label}</Text>{item.preparation ? <Text role="caption" muted>{item.preparation}</Text> : null}</Stack>
          <Text muted>{ingredientQuantity({ ...item, amount: item.amount * servings * portionFactor / recipe.baseServings })}</Text>
        </Row>)}
      </Stack>)}
    </Sheet>
    <Sheet visible={open === 'method'} onClose={() => setOpen(null)} title="Method" subtitle={`${recipe.steps.length} steps`} tall>
      {recipe.steps.map((step, i) => <Row key={step} style={{ alignItems: 'flex-start', gap: space.md }}>
        <View style={{ width: space.lg, height: space.lg, borderRadius: radius.pill, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}><Text role="caption" style={{ color: colors.onBrand }}>{i + 1}</Text></View>
        <Text style={{ flex: 1 }}>{step}</Text>
      </Row>)}
    </Sheet>
    <Sheet visible={open === 'nutrition'} onClose={() => setOpen(null)} title="Nutrition" subtitle="Estimated, per serving">
      <Row style={{ alignItems: 'flex-start' }}>{[['Calories', p?.calories ?? '—'], ['Protein', g(n.proteinG)], ['Carbs', g(n.carbohydrateG)], ['Fat', g(n.fatG)]].map(([name, value]) =>
        <Stack key={name} gap={space.xxs} style={{ flex: 1 }}><Text role="card">{value}</Text><Text role="caption" muted>{name}</Text></Stack>)}</Row>
      <Text role="small" muted>Approximate values. Unavailable values are shown as —.</Text>
    </Sheet>
    <Sheet visible={open === 'notes'} onClose={() => setOpen(null)} title="Tools & notes">
      <Stack gap={space.xs}><Text role="body-strong">Tools</Text><Text muted>{p?.tools ?? 'Knife, cutting board, mixing bowl, and cookware for this recipe.'}</Text></Stack>
      {recipe.scalingNotes.length ? <Stack gap={space.xs}><Text role="body-strong">Serving notes</Text>{recipe.scalingNotes.map(note => <Text key={note} muted>{note}</Text>)}</Stack> : null}
    </Sheet>

    {added ? <AddToPlan recipe={recipe} onClose={() => setAdded(false)} servings={servings} /> : null}
    <Dialog visible={sharing} title="Share this recipe" onClose={() => setSharing(false)}><Text>{title}</Text>
      <Button label={data.savedRecipeIds.includes(recipe.id) ? 'Remove saved recipe' : 'Save recipe'} disabled={busy} onPress={() => void change(d => ({ ...d, savedRecipeIds: d.savedRecipeIds.includes(recipe.id) ? d.savedRecipeIds.filter(i => i !== recipe.id) : [...d.savedRecipeIds, recipe.id] }))} />
      <Button label="Back to recipe" variant="secondary" onPress={() => setSharing(false)} /></Dialog>
  </Screen>;
}
