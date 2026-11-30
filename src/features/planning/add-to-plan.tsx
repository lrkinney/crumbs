import { Pressable } from 'react-native';
import { RecipeImage } from '@/features/recipes/recipe-card';
import { findRecipe, recipes } from '@/fixtures/recipes';
import { BudgetImpact, warningText } from '@/components/budget-dock';
import { PlanCalendar } from './plan-calendar';
import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Dialog, Row, Stack, Stepper, Text } from '@/components/ui';
import type { Meal, Recipe } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { addMeal, householdPortionFactor, localDate, dateLabel, money, recipeCostMinor, weekBudgetStatus } from '@/services/planning';
import { space, token } from '@/theme';
import { recipePresentation } from '@/fixtures/recipe-presentation';

export function AddToPlan({ recipe, onClose, meal, servings: initialServings }: { recipe: Recipe; onClose: () => void; meal?: Meal; servings?: number }) {
  const { data, change, busy, error } = useApp();
  const [servings, setServings] = useState(initialServings ?? meal?.servings ?? data.household.size);
  const [date, setDate] = useState(meal?.date ?? '');
  const [saved, setSaved] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(true);
  const plannedOnDay = data.meals.filter(planned => planned.date === date && planned.status === 'planned');
  // What this meal does to that week's budget, and a cheaper recipe that still fits when it would go over.
  const factor = householdPortionFactor(data.household);
  const add = recipeCostMinor(recipe, servings, factor);
  const status = date && recipe.estimateMinor != null ? weekBudgetStatus(data, date, meal?.id) : null;
  const after = status ? status.leftMinor - add : 0;
  const over = !!status && add > 0 && after < 0;
  const cheaper = over && status ? recipes.filter(r => r.id !== recipe.id && r.estimateMinor != null && recipeCostMinor(r, servings, factor) < add && recipeCostMinor(r, servings, factor) <= status.leftMinor)
    .sort((a, b) => recipeCostMinor(b, servings, factor) - recipeCostMinor(a, servings, factor))[0] : undefined;
  const submit = async () => {
    if (!date || busy) return;
    const ok = await change(current => meal
      ? { ...current, meals: current.meals.map(m => m.id === meal.id ? { ...m, servings, date } : m) }
      : addMeal(current, { id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, recipeId: recipe.id, date, servings, status: 'planned', portionFactor: householdPortionFactor(current.household) }));
    if (ok) setSaved(true);
  };
  return <Dialog title={saved ? `${recipePresentation[recipe.id]?.title ?? recipe.title} added to your plan!` : meal ? 'Edit your meal' : 'Which day should we add it to?'} visible onClose={onClose}>
    {saved ? <Stack gap={space.xl}><Text muted>Added to {dateLabel(date)}. Keep browsing or view your plan.</Text>
      <Row style={{ gap: space.lg }}><Button label="Keep Browsing" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); router.replace('/recipes'); }} testID="keep-browsing" />
        <Button label="Go to Plan" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); router.navigate({ pathname: '/plan', params: { date } }); }} /></Row>
    </Stack> : <Stack>
      <Text role="card">{recipe.title}</Text><Text muted>Choose a day. You can change this later.</Text>
      <PlanCalendar date={date} onChange={value => { setDate(value); setOverviewOpen(true); }} weekOf={meal?.date ?? data.planStart ?? localDate()} disabled={busy} />
      {date ? <Stack gap={space.xxs}>
        {plannedOnDay.length ? <Pressable hitSlop={space.sm} accessibilityRole="button" accessibilityState={{ expanded: overviewOpen }} accessibilityLabel={`Already planned for ${dateLabel(date)}`} onPress={() => setOverviewOpen(open => !open)}>
          <Row style={{ justifyContent: 'space-between' }}><Text role="body-strong">Already planned · {dateLabel(date)}</Text><Text muted>{overviewOpen ? '⌃' : '⌄'}</Text></Row>
        </Pressable> : null}
        {overviewOpen || !plannedOnDay.length ? <Stack gap={space.xs}>
          {plannedOnDay.length ? plannedOnDay.map(planned => {
            const existing = findRecipe(planned.recipeId);
            if (!existing) return null;
            return <Row key={planned.id} style={{ gap: space.xs }}>
              <RecipeImage recipe={existing} size={token('foundation.space.48')} compact />
              <Text role="body" style={{ flex: 1 }}>{recipePresentation[existing.id]?.title ?? existing.title}</Text>
            </Row>;
          }) : <Text role="small" muted>No meals planned for this day yet.</Text>}
        </Stack> : null}
      </Stack> : null}
      <Stepper bare label="Servings" value={servings} onChange={setServings} disabled={busy} />
      {status ? <Stack gap={space.xs}>
        <BudgetImpact status={status} addMinor={add} />
        {over ? <Text role="body-strong" style={{ color: warningText }} accessibilityRole="alert">This puts you {money(-after)} over your weekly budget.</Text> : null}
        {cheaper ? <Pressable accessibilityRole="button" accessibilityLabel={`See ${recipePresentation[cheaper.id]?.title ?? cheaper.title}, a cheaper recipe that fits`} onPress={() => { onClose(); router.push({ pathname: '/recipes/[id]', params: { id: cheaper.id } }); }}>
          <Stack gap={space.xxs}><Text role="small" muted>A cheaper idea that still fits</Text>
            <Row style={{ gap: space.xs }}><RecipeImage recipe={cheaper} size={token('foundation.space.48')} compact />
              <Stack gap={0} style={{ flex: 1 }}><Text role="body-strong">{recipePresentation[cheaper.id]?.title ?? cheaper.title}</Text>
                <Text role="small" muted>{money(recipeCostMinor(cheaper, servings, factor))} · leaves {money(status.leftMinor - recipeCostMinor(cheaper, servings, factor))}</Text></Stack></Row></Stack>
        </Pressable> : null}
      </Stack> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {over && !meal ? <Row style={{ gap: space.md }}>
        <Button label="Add anyway" variant="secondary" style={{ flex: 1 }} onPress={() => void submit()} busy={busy} testID="confirm-add-to-plan" />
        <Button label="See cheaper" style={{ flex: 1 }} disabled={busy} onPress={() => { onClose(); router.replace({ pathname: '/recipes', params: { fits: '1' } }); }} />
      </Row> : <Button label={meal ? 'Save changes' : date ? `Add to ${dateLabel(date)}` : 'Choose a day to continue'} disabled={!date} onPress={() => void submit()} busy={busy} testID="confirm-add-to-plan" />}
      <Button label="Cancel" variant="ghost" onPress={onClose} disabled={busy} />
    </Stack>}
  </Dialog>;
}
