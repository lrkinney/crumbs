import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { AppScreen } from '@/components/app-screen';
import { Button, Row, Stack, Text } from '@/components/ui';
import { QuietRow } from '@/features/home/home-hero';
import { recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { guideFor, prepDateFor, prepTasks } from '@/services/cooking';
import { localDate, weekBounds } from '@/services/planning';
import { colors, space, token } from '@/theme';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const shortDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);
const titleOf = (meal: Meal) => { const r = findRecipe(meal.recipeId); return r ? recipePresentation[r.id]?.title ?? r.title : 'Recipe'; };
const start = (meal: Meal) => router.push({ pathname: '/cook/[mealId]', params: { mealId: meal.id } });

/** Cook tab: today's meal first, then prep day, then the rest of the week. */
export function CookHome() {
  const { data } = useApp();
  const today = localDate();
  const { start: weekStart, end } = weekBounds(today);
  const week = data.meals.filter(m => m.date >= weekStart && m.date <= end).sort((a, b) => a.date.localeCompare(b.date));
  const todays = week.filter(m => m.date === today);
  const hero = todays.find(m => m.status === 'planned') ?? todays[0];
  const rest = week.filter(m => m !== hero && m.date >= today);
  const prepDay = prepDateFor(data, today);
  const tasks = prepTasks(data, today);
  const done = tasks.filter(t => t.done).length;
  const prepStatus = !tasks.length ? 'Nothing to prep ahead this week' : done === tasks.length ? 'All prepped' : prepDay === today ? `Today · ${tasks.length - done} ${tasks.length - done === 1 ? 'task' : 'tasks'} to get ahead` : prepDay > today ? `${weekday.format(noon(prepDay))} · ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} to get ahead` : `${done} of ${tasks.length} done · catch up any time`;

  if (!week.length) return <AppScreen title="Cook" back={false}>
    <Stack gap={space.sm}><Text role="section">Nothing to cook this week</Text><Text muted>Plan a few meals and they’ll show up here, ready to cook step by step.</Text></Stack>
    <Button label="Plan your week" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/plan-setup')} />
  </AppScreen>;

  return <AppScreen title="Cook" back={false} bodyGap={space.xl}>
    {hero ? <HeroMeal meal={hero} today={today} /> : <Stack gap={space.xs}><Text role="label" style={{ color: colors.brand }}>Today</Text><Text role="section">Nothing to cook today</Text>
      <Text muted>{rest[0] ? `Next up: ${titleOf(rest[0])} on ${weekday.format(noon(rest[0].date))}.` : 'Your cooked meals are below.'}</Text></Stack>}
    <QuietRow title={`Prep day · ${shortDate.format(noon(prepDay))}`} description={prepStatus} onPress={() => router.push('/prep')} last />
    {rest.length ? <Stack gap={space.sm}>
      <Text role="section" accessibilityRole="header">This week</Text>
      {rest.map(meal => <WeekRow key={meal.id} meal={meal} />)}
    </Stack> : null}
  </AppScreen>;
}

function HeroMeal({ meal, today }: { meal: Meal; today: string }) {
  const recipe = findRecipe(meal.recipeId);
  if (!recipe) return null;
  const steps = guideFor(recipe).steps.length;
  const cooked = meal.status === 'cooked';
  return <Stack gap={space.md}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${titleOf(meal)}`} onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } })} style={{ alignItems: 'center' }}>
      <Image source={recipePlate(recipe, 'hero')} contentFit="contain" style={{ width: 220, height: 220 }} accessible={false} />
    </Pressable>
    <Stack gap={space.xs}>
      <Text role="label" style={{ color: colors.brand }}>{cooked ? 'Cooked today' : meal.date === today && new Date().getHours() >= 15 ? 'Tonight' : 'Today'}</Text>
      <Text role="display" accessibilityRole="header">{titleOf(meal)}</Text>
      <Text muted>{recipe.minutes} min · {meal.servings} {meal.servings === 1 ? 'serving' : 'servings'} · {steps} steps</Text>
    </Stack>
    {cooked ? null : <Button label="Start cooking" style={{ minHeight: token('component.button.height.large') }} onPress={() => start(meal)} />}
  </Stack>;
}

function WeekRow({ meal }: { meal: Meal }) {
  const recipe = findRecipe(meal.recipeId);
  if (!recipe) return null;
  const cooked = meal.status === 'cooked';
  return <Pressable accessibilityRole="button" accessibilityLabel={`${cooked ? '' : 'Cook '}${titleOf(meal)}, ${weekday.format(noon(meal.date))}`} disabled={cooked} onPress={() => start(meal)}
    style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
    <Row style={{ gap: space.sm, paddingVertical: space.xs, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border }}>
      <Image source={recipePlate(recipe, 'tile')} contentFit="contain" style={{ width: 52, height: 52 }} accessible={false} />
      <Stack gap={0} style={{ flex: 1 }}>
        <Text role="caption" muted>{weekday.format(noon(meal.date))}</Text>
        <Text role="body-strong">{titleOf(meal)}</Text>
      </Stack>
      <View><Text role="label" style={{ color: cooked ? colors.muted : colors.brand }}>{cooked ? 'Cooked' : 'Start ›'}</Text></View>
    </Row>
  </Pressable>;
}
