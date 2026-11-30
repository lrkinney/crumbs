import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Stack, Text } from '@/components/ui';
import { AppScreen, SettingsRow } from '@/components/app-screen';
import { PlanCalendar } from '@/features/planning/plan-calendar';
import { DayPlan } from '@/features/home/day-plan';
import { WeeklyBudgetV2 } from '@/features/home/weekly-budget-v2';
import { HomeHero, QuietRow } from '@/features/home/home-hero';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { useApp } from '@/state/app-state';
import { dayHeading, localDate, money, weekBudgetDays } from '@/services/planning';
import { colors, space, token } from '@/theme';

export function HomeScreen() {
  const { data } = useApp();
  const today = localDate();
  const [date, setDate] = useState(today);
  const planned = data.meals.filter(m => m.status === 'planned');
  const onDate = data.meals.filter(m => m.date === date);
  const budget = data.household.budgetMinor;
  const days = weekBudgetDays(data, today, budget);
  const tomorrowDate = new Date(`${today}T12:00:00`); tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const spent = days.reduce((sum, d) => sum + d.spentMinor, 0);
  const plannedCost = days.reduce((sum, d) => sum + d.plannedMinor, 0);
  const titles: Record<string, string[]> = {};
  for (const meal of data.meals) { const r = findRecipe(meal.recipeId); if (r) (titles[meal.date] ??= []).push(recipePresentation[r.id]?.title ?? r.title); }
  return <AppScreen title="" back={false} bodyGap={space.xl}>
    <Text role="label" style={{ color: colors.brand }}>PROPOSED</Text>
    <HomeHero meals={data.meals} today={today} tomorrow={localDate(tomorrowDate)} name={data.household.name} spentMinor={spent} plannedMinor={plannedCost} budgetMinor={budget} />
    <WeeklyBudgetV2 days={days} budgetMinor={budget} today={today} date={today} compact titles={titles} />
    <Stack gap={0}>
      {planned.length ? <QuietRow title="Your week is ready" description="Review meals and your grocery list" onPress={() => router.navigate('/plan')} /> : null}
      <QuietRow title="Use it while it’s fresh" description={`${data.pantry[0]?.label ?? 'Your pantry'} · check what you have`} onPress={() => router.navigate('/pantry')} />
      <QuietRow title="Your kitchen" description={`${data.household.size} ${data.household.size === 1 ? 'person' : 'people'} · ${money(budget)} a week`} onPress={() => router.push('/household')} last />
    </Stack>
    <View style={{ height: space.xl }} />
    <Text role="label" muted>CURRENT</Text>
    <Text role="section" accessibilityRole="header">{dayHeading(date, today)}</Text>
    <Stack gap={space.md}>
      <PlanCalendar date={date} onChange={setDate} weekOf={today} />
      <DayPlan date={date} today={today} meals={onDate} />
    </Stack>
    <WeeklyBudgetV2 days={days} budgetMinor={budget} today={today} date={date} />
    {planned.length ? <Stack gap={space.sm}>
      <SettingsRow title="Your week is ready" description="Review meals and your grocery list" onPress={() => router.navigate('/plan')} />
      <SettingsRow title="Use it while it’s fresh" description={`${data.pantry[0]?.label ?? 'Your pantry'} · check what you have`} onPress={() => router.navigate('/pantry')} />
    </Stack> : <>
      <View style={{ marginHorizontal: -space.gutter, backgroundColor: colors.subtle, padding: space.gutter, paddingVertical: space.lg }}>
        <Stack gap={space.lg}><Stack gap={space.xs}><Text role="section">Getting started</Text><Text muted>It looks like you don’t have a plan created for this week yet, would you like to make one now?</Text></Stack>
          <Button label="Create a Plan" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/plan-setup')} /></Stack>
      </View>
      <Stack gap={space.xs}><Text role="section">Your kitchen setup</Text>
        <SettingsRow title="Portions" value={`${data.household.size} ${data.household.size === 1 ? 'person' : 'people'} · Standard portion`} style={{ paddingVertical: space.xs }} onPress={() => router.push('/onboarding?edit=portions')} />
      </Stack>
    </>}
  </AppScreen>;
}
