import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Stack, Text } from '@/components/ui';
import { AppScreen } from '@/components/app-screen';
import { PlateWheel, type WheelPlate } from '@/components/plate-wheel';
import { QuietRow } from '@/features/home/home-hero';
import { PaceCurve } from '@/features/home/pace-curve';
import { ReceiptSheet } from '@/features/home/receipt-sheet';
import { PlanCalendar } from '@/features/planning/plan-calendar';
import { emptyPlate, recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { localDate, money, weekBudgetDays } from '@/services/planning';
import { prepDateFor, prepTasks } from '@/services/cooking';
import { salesActive } from '@/services/sales';
import { mainMeal, slotLabel, slotOf, sortMeals } from '@/services/meal-slots';
import { colors, space, token } from '@/theme';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);
/** The meal that stands for a day: the first one still to cook, otherwise the first one. */
const mealOf = (meals: Meal[]) => mainMeal(meals);

/** Home: a plate wheel with one plate per day, the selected day's meal as the headline, the week chart, then quiet links. */
export function HomeScreen() {
  const { data } = useApp();
  const today = localDate();
  const [date, setDate] = useState(today);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const budget = data.household.budgetMinor;
  const days = weekBudgetDays(data, today, budget);
  const selected = Math.max(0, days.findIndex(d => d.date === date));
  const byDay = days.map(d => data.meals.filter(m => m.date === d.date));
  const plates: WheelPlate[] = days.map((d, i) => {
    const recipe = mealOf(byDay[i]) ? findRecipe(mealOf(byDay[i])!.recipeId) : undefined;
    // The empty plate is for days with nothing planned (recipePlate gives the same one to a recipe without a photo).
    return { key: d.date, source: recipe ? recipePlate(recipe, 'tile') : emptyPlate('tile'), extra: Math.max(0, byDay[i].length - 1) };
  });
  const meals = byDay[selected] ?? [];
  const meal = mealOf(meals);
  const recipe = meal ? findRecipe(meal.recipeId) : undefined;
  const title = recipe ? recipePresentation[recipe.id]?.title ?? recipe.title : date === today ? 'Nothing planned today' : 'Nothing planned yet';
  const evening = new Date().getHours() >= 15;
  const tomorrow = new Date(`${today}T12:00:00`); tomorrow.setDate(tomorrow.getDate() + 1);
  const lead = date === today ? (meal?.status === 'cooked' ? 'Cooked today' : meal && slotOf(meal) !== 'dinner' ? slotLabel(slotOf(meal)) : evening ? 'Tonight' : 'Today') : date === localDate(tomorrow) ? 'Tomorrow' : weekday.format(noon(date));
  const planned = data.meals.filter(m => m.status === 'planned');
  // A prep-day nudge on the day itself and the day before, while there's prep left.
  const prepDay = prepDateFor(data, today), prepLeft = prepTasks(data, today).filter(t => !t.done).length;
  const tomorrowDate = new Date(`${today}T12:00:00`); tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const prepPrompt = prepLeft && (prepDay === today || prepDay === localDate(tomorrowDate))
    ? { title: prepDay === today ? 'Prep day today' : 'Prep day tomorrow', description: `${prepLeft} ${prepLeft === 1 ? 'job' : 'jobs'} to get ahead on this week’s meals` } : null;
  const hour = new Date().getHours();
  const greeting = `Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${data.household.name}`;
  const open = () => recipe ? router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } }) : router.push('/recipes');
  const action = meal && recipe
    ? <Button label={date === today && meal.status === 'planned' ? 'Begin Cooking' : 'Review Plan'} style={{ minHeight: token('component.button.height.large') }}
        onPress={() => date === today && meal.status === 'planned' ? router.push({ pathname: '/cook/[mealId]', params: { mealId: meal.id } }) : router.navigate({ pathname: '/plan', params: { date } })} />
    : planned.length ? <Button label="Browse recipes" variant="secondary" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/recipes')} />
    : <Button label="Plan your week" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.navigate('/plan')} />;
  return <AppScreen title="" back={false} bodyGap={space.xl}
    headerLeft={<View style={{ flex: 1, paddingRight: space.sm }}><Text role="card" numberOfLines={1}>{greeting}</Text></View>}>
    <Stack gap={space.lg}>
      <PlateWheel plates={plates} selected={selected} onSelect={i => setDate(days[i].date)} onOpen={open}
        label={`${weekday.format(noon(date))}: ${recipe ? recipePresentation[recipe.id]?.title ?? recipe.title : 'nothing planned'}`} />
      {/* The same calendar tabs as before: always in view next to the wheel, follow it live as it turns, and tap to jump to a day. */}
      <PlanCalendar date={date} onChange={setDate} weekOf={today} />
      <Stack gap={space.xs}>
        <Text role="label" style={{ color: colors.brand }}>{lead} · {shortDate.format(noon(date))}</Text>
        <Text role="display" accessibilityRole="header">{title}</Text>
        <Text muted>{recipe && meal ? `${recipe.minutes} min · ${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}`
          : planned.length ? 'Swipe the plates to see other days, or pick something from the library.' : 'Pick something from the library, or plan the whole week in a few taps.'}</Text>
      </Stack>
      {action}
      {meals.length > 1 ? <Stack gap={0}>
        <Text role="label" style={{ color: colors.brand, paddingBottom: space.xs }}>{shortDate.format(noon(date)) === shortDate.format(noon(today)) ? 'Also today' : 'Also this day'}</Text>
        {sortMeals(meals).filter(m => m.id !== meal?.id).map((m, i, others) => { const r = findRecipe(m.recipeId); return r ? <QuietRow key={m.id} last={i === others.length - 1} title={recipePresentation[r.id]?.title ?? r.title}
          description={`${slotLabel(slotOf(m))} · ${r.minutes} min${m.status === 'cooked' ? ' · Cooked' : ''}`} onPress={() => m.status === 'planned' && date === today ? router.push({ pathname: '/cook/[mealId]', params: { mealId: m.id } }) : router.push({ pathname: '/recipes/[id]', params: { id: r.id } })} /> : null; })}
      </Stack> : null}
    </Stack>
    <PaceCurve days={days} budgetMinor={budget} today={today} onOpenReceipt={() => setReceiptOpen(true)} />
    <Stack gap={0}>
      {prepPrompt ? <QuietRow title={prepPrompt.title} description={prepPrompt.description} onPress={() => router.push('/prep')} /> : null}
      {planned.length ? <QuietRow title="Your week is ready" description="Review meals and your grocery list" onPress={() => router.navigate('/plan')} /> : null}
      <QuietRow title="Use it while it’s fresh" description={`${data.pantry[0]?.label ?? 'Your pantry'} · check what you have`} onPress={() => router.navigate('/pantry')} />
      <QuietRow title="Weekly sales" description={salesActive(data.sales, today) ? `${data.sales!.store} · ${data.sales!.items.length} on sale through ${new Date(`${data.sales!.validThrough}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })}` : 'Add this week’s store flyer'} onPress={() => router.push('/sales')} />
      <QuietRow title="Your kitchen" description={`${data.household.size} ${data.household.size === 1 ? 'person' : 'people'} · ${money(budget)} a week`} onPress={() => router.push('/household')} last />
    </Stack>
    <ReceiptSheet visible={receiptOpen} onClose={() => setReceiptOpen(false)} />
  </AppScreen>;
}
