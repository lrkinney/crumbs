import { PlanCalendar } from './plan-calendar';
import { PlanRecap } from './plan-recap';
import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Dialog, Row, Stack, Text } from '@/components/ui';
import { AppScreen, SettingsRow } from '@/components/app-screen';
import { salesActive } from '@/services/sales';
import { slotLabel, slotOf, sortMeals } from '@/services/meal-slots';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { localDate } from '@/services/planning';
import { AddToPlan } from './add-to-plan';
import { recipePlate } from '@/features/recipes/recipe-card';
import { colors, space, token } from '@/theme';

export function PlanScreen() {
  const { data, change, busy, error } = useApp();
  const { date: requestedDate } = useLocalSearchParams<{ date?: string }>();
  const [editing, setEditing] = useState<Meal | null>(null);
  const [removing, setRemoving] = useState<Meal | null>(null);
  const [menuMeal, setMenuMeal] = useState<Meal | null>(null);
  const [moveDate, setMoveDate] = useState('');
  // Open on today, or on the plan's first day when the plan starts later.
  const opening = data.planStart && data.planStart > localDate() ? data.planStart : localDate();
  const [date, setDate] = useState(opening);
  useEffect(() => { setDate(requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : opening); }, [opening, requestedDate]);
  const editingRecipe = editing ? findRecipe(editing.recipeId) : undefined;
  if (!data.meals.length) return <PlanRecap />;
  const onDate = sortMeals(data.meals.filter(m => m.date === date));
  return <AppScreen title="Current Plan" largeTitle back={false} bodyGap={space.md}>
    <PlanCalendar date={date} onChange={setDate} weekOf={date} pager />
    <Stack gap={space.lg} style={{ paddingTop: space.xl }}>
      {onDate.length ? onDate.map(meal => { const r = findRecipe(meal.recipeId); if (!r) return null;
        return <Pressable key={meal.id} accessibilityRole="button" accessibilityLabel={`Options for ${r.title}`} onPress={() => { setMenuMeal(meal); setMoveDate(meal.date); }}>
          <Row style={{ gap: space.gutter }}><Image source={recipePlate(r)} contentFit="contain" style={{ width: token('component.screen.action-bar-height'), aspectRatio: 1 }} />
            <Stack gap={space.xxs} style={{ flex: 1 }}><Text role="label-small" style={{ color: colors.brand }}>{slotLabel(slotOf(meal)).toUpperCase()}</Text><Text role="body-strong">{recipePresentation[r.id]?.title ?? r.title}</Text><Text role="small" muted>{r.minutes} min · {meal.servings} servings</Text>{meal.status === 'cooked' ? <Text role="small" muted>Cooked</Text> : null}</Stack>
          </Row>
        </Pressable>;
      }) : <Stack><Text role="section">Your next plan starts here</Text><Text muted>Choose your first recipe to start a plan. Shared ingredients will help you decide what to add next.</Text></Stack>}
      <Stack gap={space.md}>
        <Button label="Browse recipes" onPress={() => router.push('/recipes')} />
        <Button label="Review week & groceries" onPress={() => router.navigate('/shop')} />
      </Stack>
      <SettingsRow last title="Weekly sales" value={salesActive(data.sales, localDate()) ? `${data.sales!.store} · ${data.sales!.items.length} on sale` : 'Add a store flyer'} onPress={() => router.push('/sales')} />
    </Stack>
    <Dialog visible={!!menuMeal} title={menuMeal ? recipePresentation[menuMeal.recipeId]?.title ?? findRecipe(menuMeal.recipeId)?.title ?? 'Meal options' : 'Meal options'} onClose={() => setMenuMeal(null)}>
      {menuMeal ? <Stack gap={space.xs}>
        <Text role="body-strong">Move to another day</Text>
        <PlanCalendar date={moveDate} onChange={setMoveDate} weekOf={moveDate || menuMeal.date} disabled={busy} pager />
        <Stack gap={space.xs} style={{ paddingTop: space.xs }}>
        <Button label={moveDate === menuMeal.date ? 'Choose another day' : `Move to ${new Date(`${moveDate}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`} disabled={busy || !moveDate || moveDate === menuMeal.date} onPress={async () => { if (await change(current => ({ ...current, meals: current.meals.map(m => m.id === menuMeal.id ? { ...m, date: moveDate } : m) }))) { setDate(moveDate); setMenuMeal(null); } }} />
        <Button label="Open recipe" variant="secondary" onPress={() => { const id = menuMeal.recipeId; setMenuMeal(null); router.push({ pathname: '/recipes/[id]', params: { id } }); }} />
        {menuMeal.status === 'planned' ? <Button label="Cook" variant="secondary" onPress={() => { const id = menuMeal.id; setMenuMeal(null); router.push({ pathname: '/cook/[mealId]', params: { mealId: id } }); }} /> : <Text role="small" muted>This meal is already cooked.</Text>}
        <Button label="Cancel" variant="ghost" onPress={() => setMenuMeal(null)} />
        </Stack>
      </Stack> : null}
    </Dialog>
    {editing && editingRecipe ? <AddToPlan recipe={editingRecipe} meal={editing} onClose={() => setEditing(null)} /> : null}
    <Dialog visible={!!removing} title="Remove this meal?" onClose={() => setRemoving(null)}><Text>Your shopping list will update to match.</Text>{error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <Button label="Remove meal" busy={busy} onPress={async () => { if (await change(d => ({ ...d, meals: d.meals.filter(m => m.id !== removing?.id) }))) setRemoving(null); }} /><Button label="Keep meal" variant="secondary" disabled={busy} onPress={() => setRemoving(null)} />
    </Dialog>
  </AppScreen>;
}
