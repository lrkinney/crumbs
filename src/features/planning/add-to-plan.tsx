import { Pressable } from 'react-native';
import { RecipeImage } from '@/features/recipes/recipe-card';
import { findRecipe, recipes } from '@/fixtures/recipes';
import { BudgetImpact, warningText } from '@/components/budget-dock';
import { PlanCalendar } from './plan-calendar';
import { useState } from 'react';
import { router } from 'expo-router';
import { clearDraftSwaps, useDraftSwaps } from '@/state/draft-swaps';
import { restrictionLabel, restrictionsIn } from '@/services/restrictions';
import { MEAL_SLOTS, mealGoal, nextFreeSlot, slotLabel, slotOf } from '@/services/meal-slots';
import type { MealSlot } from '@/models/domain';
import { Button, Chip, Dialog, Row, Stack, Stepper, Text } from '@/components/ui';
import type { Meal, Recipe } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { addMeal, householdPortionFactor, localDate, dateLabel, money, recipeCostMinor, weekBounds, weekBudgetStatus } from '@/services/planning';
import { space, token } from '@/theme';
import { recipePresentation } from '@/fixtures/recipe-presentation';

export function AddToPlan({ recipe, onClose, meal, servings: initialServings }: { recipe: Recipe; onClose: () => void; meal?: Meal; servings?: number }) {
  const { data, change, busy, error } = useApp();
  const [servings, setServings] = useState(initialServings ?? meal?.servings ?? data.household.size);
  const [date, setDate] = useState(meal?.date ?? '');
  const [slotChoice, setSlotChoice] = useState<MealSlot | null>(meal ? slotOf(meal) : null);
  const [saved, setSaved] = useState(false);
  const draftSwaps = useDraftSwaps(recipe.id);
  // A recipe with something on the avoid list asks before it goes in the plan.
  const hits = restrictionsIn(recipe, data.household.avoidedIngredients ?? []);
  const flagged = hits.length > 0 && !meal;
  const [overviewOpen, setOverviewOpen] = useState(true);
  // Once the week has as many dinners as the Dinners goal, the confirmation turns into a nudge to go and shop.
  const goal = mealGoal(data.household);
  const week = date ? weekBounds(date) : null;
  const plannedThisWeek = week ? data.meals.filter(m => m.status === 'planned' && m.date >= week.start && m.date <= week.end).length : 0;
  const weekDone = saved && !meal && plannedThisWeek >= goal;
  const dayMeals = data.meals.filter(m => m.date === date);
  const slot = slotChoice ?? nextFreeSlot(dayMeals, data.household);
  const plannedOnDay = data.meals.filter(planned => planned.date === date && planned.status === 'planned');
  // What this meal does to that week's budget, and a cheaper recipe that still fits when it would go over.
  const factor = householdPortionFactor(data.household);
  const when = date || localDate();
  const add = recipeCostMinor(recipe, servings, factor, data.sales, when);
  const status = date && recipe.estimateMinor != null ? weekBudgetStatus(data, date, meal?.id) : null;
  const after = status ? status.leftMinor - add : 0;
  const over = !!status && add > 0 && after < 0;
  const cheaper = over && status ? recipes.filter(r => r.id !== recipe.id && r.estimateMinor != null && recipeCostMinor(r, servings, factor, data.sales, when) < add && recipeCostMinor(r, servings, factor, data.sales, when) <= status.leftMinor)
    .sort((a, b) => recipeCostMinor(b, servings, factor, data.sales, when) - recipeCostMinor(a, servings, factor, data.sales, when))[0] : undefined;
  const submit = async () => {
    if (!date || busy) return;
    const ok = await change(current => meal
      ? { ...current, meals: current.meals.map(m => m.id === meal.id ? { ...m, servings, date, slot } : m) }
      : addMeal(current, { id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, recipeId: recipe.id, date, servings, slot, status: 'planned', portionFactor: householdPortionFactor(current.household), ...(Object.keys(draftSwaps).length ? { swaps: draftSwaps } : {}) }));
    if (ok) { if (!meal) clearDraftSwaps(recipe.id); setSaved(true); }
  };
  return <Dialog title={weekDone ? 'Your week is planned!' : saved ? `${recipePresentation[recipe.id]?.title ?? recipe.title} added to your plan!` : meal ? 'Edit your meal' : 'Which day should we add it to?'} visible onClose={onClose}>
    {saved ? <Stack gap={space.xl}><Text muted>{weekDone ? `That’s ${plannedThisWeek} ${plannedThisWeek === 1 ? 'meal' : 'meals'}, your goal for the week. Ready to see what you need to buy?` : `Added to ${dateLabel(date)}, ${slotLabel(slot).toLowerCase()}. ${meal ? 'Keep browsing or view your plan.' : `${plannedThisWeek} of ${goal} meals planned this week.`}`}</Text>
      <Row style={{ gap: space.lg }}><Button label="Keep Browsing" variant={weekDone ? 'secondary' : 'primary'} style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); router.replace('/recipes'); }} testID="keep-browsing" />
        {weekDone ? <Button label="Go to list" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); router.navigate('/shop'); }} testID="go-to-list" />
          : <Button label="Go to Plan" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); router.navigate({ pathname: '/plan', params: { date } }); }} />}</Row>
    </Stack> : <Stack>
      <Text role="card">{recipe.title}</Text><Text muted>Choose a day. You can change this later.</Text>
      <PlanCalendar date={date} onChange={value => { setDate(value); setOverviewOpen(true); }} weekOf={meal?.date ?? (data.planStart && data.planStart > localDate() ? data.planStart : localDate())} disabled={busy} pager />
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
      {date ? <Row style={{ flexWrap: 'wrap' }}>{MEAL_SLOTS.map(value => <Chip key={value} label={slotLabel(value)} selected={slot === value} onPress={() => setSlotChoice(value)} />)}</Row> : null}
      <Stepper bare label="Servings" value={servings} onChange={setServings} disabled={busy} />
      {status ? <Stack gap={space.xs}>
        <BudgetImpact status={status} addMinor={add} />
        {over ? <Text role="body-strong" style={{ color: warningText }} accessibilityRole="alert">This puts you {money(-after)} over your weekly budget.</Text> : null}
        {cheaper ? <Pressable accessibilityRole="button" accessibilityLabel={`See ${recipePresentation[cheaper.id]?.title ?? cheaper.title}, a cheaper recipe that fits`} onPress={() => { onClose(); router.push({ pathname: '/recipes/[id]', params: { id: cheaper.id } }); }}>
          <Stack gap={space.xxs}><Text role="small" muted>A cheaper idea that still fits</Text>
            <Row style={{ gap: space.xs }}><RecipeImage recipe={cheaper} size={token('foundation.space.48')} compact />
              <Stack gap={0} style={{ flex: 1 }}><Text role="body-strong">{recipePresentation[cheaper.id]?.title ?? cheaper.title}</Text>
                <Text role="small" muted>{money(recipeCostMinor(cheaper, servings, factor, data.sales, when))} · leaves {money(status.leftMinor - recipeCostMinor(cheaper, servings, factor))}</Text></Stack></Row></Stack>
        </Pressable> : null}
      </Stack> : null}
      {flagged ? <Text role="body-strong" style={{ color: warningText }} accessibilityRole="alert">{restrictionLabel(hits)} from your avoid list: {[...new Set(hits.flatMap(h => h.ingredients))].join(', ').toLowerCase()}.</Text> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {(over || flagged) && !meal ? <Row style={{ gap: space.md }}>
        <Button label="Add anyway" variant="secondary" style={{ flex: 1 }} disabled={!date} onPress={() => void submit()} busy={busy} testID="confirm-add-to-plan" />
        {over ? <Button label="See cheaper" style={{ flex: 1 }} disabled={busy} onPress={() => { onClose(); router.replace({ pathname: '/recipes', params: { fits: '1' } }); }} />
          : <Button label="Find another" style={{ flex: 1 }} disabled={busy} onPress={() => { onClose(); router.replace('/recipes'); }} />}
      </Row> : <Button label={meal ? 'Save changes' : date ? `Add to ${dateLabel(date)}, ${slotLabel(slot).toLowerCase()}` : 'Choose a day to continue'} disabled={!date} onPress={() => void submit()} busy={busy} testID="confirm-add-to-plan" />}
      <Button label="Cancel" variant="ghost" onPress={onClose} disabled={busy} />
    </Stack>}
  </Dialog>;
}
