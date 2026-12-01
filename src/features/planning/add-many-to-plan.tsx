import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Chip, Dialog, Row, Stack, Text } from '@/components/ui';
import { BudgetImpact, warningText } from '@/components/budget-dock';
import { RecipeImage } from '@/features/recipes/recipe-card';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal, MealSlot, Recipe } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { addMeal, dateLabel, householdPortionFactor, localDate, money, recipeCostMinor, weekBounds, weekBudgetStatus } from '@/services/planning';
import { MEAL_SLOTS, mealGoal, plannedSlots, slotLabel, slotOf } from '@/services/meal-slots';
import { restrictionLabel, restrictionsIn } from '@/services/restrictions';
import { space, token } from '@/theme';
import { PlanCalendar } from './plan-calendar';

/** Which slot each of `count` new meals gets on a day: the meals the household plans first, then the others, in day order, skipping slots already planned. */
export function assignSlots(count: number, dayMeals: Pick<Meal, 'slot' | 'status'>[], household: Parameters<typeof plannedSlots>[0]): MealSlot[] {
  const taken = new Set(dayMeals.filter(m => m.status === 'planned').map(slotOf));
  const mine = plannedSlots(household);
  const free = [...mine.filter(s => !taken.has(s)), ...MEAL_SLOTS.filter(s => !taken.has(s) && !mine.includes(s))];
  return Array.from({ length: count }, (_, i) => free[i] ?? 'dinner');
}

/** Add several recipes to one day in one go: pick the day, check each one's meal, and they all go in together. */
export function AddManyToPlan({ recipes, onClose, onAdded }: { recipes: Recipe[]; onClose: () => void; onAdded: () => void }) {
  const { data, change, busy, error } = useApp();
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<Record<string, MealSlot>>({});
  const [saved, setSaved] = useState(false);
  const factor = householdPortionFactor(data.household);
  const servings = data.household.size;
  const dayMeals = data.meals.filter(m => m.date === date);
  const assigned = assignSlots(recipes.length, dayMeals, data.household);
  const slotFor = (r: Recipe, i: number) => slots[r.id] ?? assigned[i];
  const when = date || localDate();
  const costs = recipes.map(r => recipeCostMinor(r, servings, factor, data.sales, when));
  const add = costs.reduce((a, b) => a + b, 0);
  const status = date ? weekBudgetStatus(data, date) : null;
  const over = !!status && add > 0 && status.leftMinor - add < 0;
  const avoided = data.household.avoidedIngredients ?? [];
  const flaggedRecipes = recipes.filter(r => restrictionsIn(r, avoided).length);
  const week = date ? weekBounds(date) : null;
  const plannedThisWeek = week ? data.meals.filter(m => m.status === 'planned' && m.date >= week.start && m.date <= week.end).length : 0;
  const weekDone = saved && plannedThisWeek >= mealGoal(data.household);

  const submit = async () => {
    if (!date || busy) return;
    const ok = await change(current => recipes.reduce((d, r, i) => addMeal(d, { id: `meal-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`, recipeId: r.id, date, servings, slot: slotFor(r, i), status: 'planned', portionFactor: householdPortionFactor(d.household) }), current));
    if (ok) setSaved(true);
  };
  const titleOf = (r: Recipe) => recipePresentation[r.id]?.title ?? r.title;

  return <Dialog visible title={weekDone ? 'Your week is planned!' : saved ? `${recipes.length} meals added!` : `Add ${recipes.length} meals`} onClose={() => { onClose(); if (saved) onAdded(); }}>
    {saved ? <Stack gap={space.xl}>
      <Text muted>{weekDone ? `That’s ${plannedThisWeek} meals, your goal for the week. Ready to see what you need to buy?` : `Added to ${dateLabel(date)}. ${plannedThisWeek} of ${mealGoal(data.household)} meals planned this week.`}</Text>
      <Row style={{ gap: space.lg }}>
        <Button label="Keep Browsing" variant={weekDone ? 'secondary' : 'primary'} style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); onAdded(); }} />
        {weekDone ? <Button label="Go to list" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); onAdded(); router.navigate('/shop'); }} />
          : <Button label="Go to Plan" style={{ flex: 1, minHeight: token('component.button.height.large') }} onPress={() => { onClose(); onAdded(); router.navigate({ pathname: '/plan', params: { date } }); }} />}
      </Row>
    </Stack> : <Stack gap={space.md}>
      <Text muted>Choose a day. Each meal goes in its own slot, and you can change them.</Text>
      <PlanCalendar date={date} onChange={setDate} weekOf={data.planStart && data.planStart > localDate() ? data.planStart : localDate()} disabled={busy} pager />
      {recipes.map((r, i) => <Stack key={r.id} gap={space.xs}>
        <Row style={{ gap: space.xs }}><RecipeImage recipe={r} size={token('foundation.space.48')} compact /><Text role="body-strong" style={{ flex: 1 }} numberOfLines={2}>{titleOf(r)}</Text><Text role="small" muted>{money(costs[i])}</Text></Row>
        {date ? <Row style={{ flexWrap: 'wrap' }}>{MEAL_SLOTS.map(value => <Chip key={value} label={slotLabel(value)} selected={slotFor(r, i) === value} onPress={() => setSlots(current => ({ ...current, [r.id]: value }))} />)}</Row> : null}
      </Stack>)}
      {status ? <Stack gap={space.xs}>
        <BudgetImpact status={status} addMinor={add} />
        {over ? <Text role="body-strong" style={{ color: warningText }} accessibilityRole="alert">These put you {money(add - status.leftMinor)} over your weekly budget.</Text> : null}
      </Stack> : null}
      {flaggedRecipes.length ? <Text role="body-strong" style={{ color: warningText }} accessibilityRole="alert">{flaggedRecipes.map(r => `${titleOf(r)}: ${restrictionLabel(restrictionsIn(r, avoided)).toLowerCase()}`).join('. ')}.</Text> : null}
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {over || flaggedRecipes.length ? <Row style={{ gap: space.md }}>
        <Button label="Add anyway" variant="secondary" style={{ flex: 1 }} disabled={!date} busy={busy} onPress={() => void submit()} />
        <Button label="Review picks" style={{ flex: 1 }} disabled={busy} onPress={onClose} />
      </Row> : <Button label={date ? `Add ${recipes.length} to ${dateLabel(date)}` : 'Choose a day to continue'} disabled={!date} busy={busy} onPress={() => void submit()} />}
      <Button label="Cancel" variant="ghost" onPress={onClose} disabled={busy} />
    </Stack>}
  </Dialog>;
}
