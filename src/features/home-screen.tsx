import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Stack, Text } from '@/components/ui';
import { AppScreen } from '@/components/app-screen';
import { PlateWheel, type WheelPlate } from '@/components/plate-wheel';
import { QuietRow } from '@/features/home/home-hero';
import { CitrusBudget } from '@/features/home/citrus-wheel';
import { WeeklyBudgetV2 } from '@/features/home/weekly-budget-v2';
import { PlanCalendar } from '@/features/planning/plan-calendar';
import { emptyPlate, recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { localDate, money, weekBudgetDays } from '@/services/planning';
import { colors, space, token } from '@/theme';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);
/** The meal that stands for a day: the first one still to cook, otherwise the first one. */
const mealOf = (meals: Meal[]) => meals.find(m => m.status === 'planned') ?? meals[0];

/** Home: a plate wheel with one plate per day, the selected day's meal as the headline, the week chart, then quiet links. */
export function HomeScreen() {
  const { data } = useApp();
  const today = localDate();
  const [date, setDate] = useState(today);
  const budget = data.household.budgetMinor;
  const days = weekBudgetDays(data, today, budget);
  const selected = Math.max(0, days.findIndex(d => d.date === date));
  const byDay = days.map(d => data.meals.filter(m => m.date === d.date));
  const titles: Record<string, string[]> = {};
  for (const meal of data.meals) { const r = findRecipe(meal.recipeId); if (r) (titles[meal.date] ??= []).push(recipePresentation[r.id]?.title ?? r.title); }
  const plates: WheelPlate[] = days.map((d, i) => {
    const recipe = mealOf(byDay[i]) ? findRecipe(mealOf(byDay[i])!.recipeId) : undefined;
    // The empty plate is for days with nothing planned (recipePlate gives the same one to a recipe without a photo).
    return { key: d.date, source: recipe ? recipePlate(recipe, 'tile') : emptyPlate('tile') };
  });
  const meals = byDay[selected] ?? [];
  const meal = mealOf(meals);
  const recipe = meal ? findRecipe(meal.recipeId) : undefined;
  const title = recipe ? recipePresentation[recipe.id]?.title ?? recipe.title : date === today ? 'Nothing planned today' : 'Nothing planned yet';
  const evening = new Date().getHours() >= 15;
  const tomorrow = new Date(`${today}T12:00:00`); tomorrow.setDate(tomorrow.getDate() + 1);
  const lead = date === today ? (meal?.status === 'cooked' ? 'Cooked today' : evening ? 'Tonight' : 'Today') : date === localDate(tomorrow) ? 'Tomorrow' : weekday.format(noon(date));
  const planned = data.meals.filter(m => m.status === 'planned');
  const hour = new Date().getHours();
  const greeting = `Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${data.household.name}`;
  const open = () => recipe ? router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } }) : router.push('/recipes');
  const action = meal && recipe
    ? <Button label={date === today && meal.status === 'planned' ? 'Begin Cooking' : 'Review Plan'} style={{ minHeight: token('component.button.height.large') }}
        onPress={() => date === today && meal.status === 'planned' ? router.push({ pathname: '/cook/[mealId]', params: { mealId: meal.id } }) : router.navigate({ pathname: '/plan', params: { date } })} />
    : planned.length ? <Button label="Browse recipes" variant="secondary" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/recipes')} />
    : <Button label="Plan your week" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/plan-setup')} />;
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
        <Text muted>{recipe && meal ? `${recipe.minutes} min · ${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}${meals.length > 1 ? ` · +${meals.length - 1} more` : ''}`
          : planned.length ? 'Swipe the plates to see other days, or pick something from the library.' : 'Pick something from the library, or plan the whole week in a few taps.'}</Text>
      </Stack>
      {action}
    </Stack>
    <Stack gap={space.xs}>
      <Text role="label" style={{ color: colors.brand }}>PROPOSED</Text>
      <CitrusBudget days={days} budgetMinor={budget} today={today} selected={selected} onSelect={i => setDate(days[i].date)} plate={plates[selected].source} titles={titles} />
    </Stack>
    <Stack gap={space.xs}>
      <Text role="label" muted>CURRENT</Text>
      <WeeklyBudgetV2 days={days} budgetMinor={budget} today={today} date={date} titles={titles} onSelectDate={setDate} />
    </Stack>
    <Stack gap={0}>
      {planned.length ? <QuietRow title="Your week is ready" description="Review meals and your grocery list" onPress={() => router.navigate('/plan')} /> : null}
      <QuietRow title="Use it while it’s fresh" description={`${data.pantry[0]?.label ?? 'Your pantry'} · check what you have`} onPress={() => router.navigate('/pantry')} />
      <QuietRow title="Your kitchen" description={`${data.household.size} ${data.household.size === 1 ? 'person' : 'people'} · ${money(budget)} a week`} onPress={() => router.push('/household')} last />
    </Stack>
  </AppScreen>;
}
