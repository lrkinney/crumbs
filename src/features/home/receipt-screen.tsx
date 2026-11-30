import { View } from 'react-native';
import { Image } from 'expo-image';
import { AppScreen } from '@/components/app-screen';
import { Row, Stack, Text } from '@/components/ui';
import { warningText } from '@/components/budget-dock';
import { recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { localDate, mealCostMinor, money, weekBudgetDays } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const noon = (date: string) => new Date(`${date}T12:00:00`);
/** Meals added in the last ten minutes carry a timestamp in their id: call them "just added". */
const justAdded = (meal: Meal) => { const t = Number(/^meal-(\d+)-/.exec(meal.id)?.[1]); return Number.isFinite(t) && Date.now() - t < 10 * 60 * 1000; };

/** This week's plan as a receipt: every meal with its price and a running total, and a line where the total passes the budget. */
export function ReceiptScreen() {
  const { data } = useApp();
  const today = localDate();
  const budget = data.household.budgetMinor;
  const days = weekBudgetDays(data, today, budget);
  let running = 0, crossed = false;
  const rows: { key: string; node: React.ReactNode }[] = [];
  for (const day of days) {
    const meals = data.meals.filter(m => m.date === day.date);
    const label = weekday.format(noon(day.date)).toUpperCase();
    if (!meals.length) { rows.push({ key: day.date, node: <Line label={label} muted name="Nothing planned" price="–" running="" /> }); continue; }
    for (const meal of meals) {
      const recipe = findRecipe(meal.recipeId);
      if (!recipe) continue;
      const cost = mealCostMinor(meal);
      running += cost;
      if (!crossed && running > budget) { crossed = true; rows.push({ key: `cut-${meal.id}`, node: <Cut amount={budget} /> }); }
      rows.push({ key: meal.id, node: <Line label={label} recipe={recipe} name={recipePresentation[recipe.id]?.title ?? recipe.title}
        detail={`${meal.status === 'cooked' ? 'cooked' : day.date === today ? 'today' : 'planned'} · ${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}${day.overMinor > 0 ? ` · over its share` : ''}${justAdded(meal) ? ' · just added' : ''}`}
        price={recipe.estimateMinor == null ? '—' : money(cost)} running={money(running)} cooked={meal.status === 'cooked'} hot={day.overMinor > 0} fresh={justAdded(meal)} /> });
    }
  }
  const over = running > budget;
  return <AppScreen title="This week’s plan" titleRole="title" navigation="index" bodyGap={space.lg}>
    <Stack gap={space.xs}>
      <Row style={{ justifyContent: 'flex-end', gap: space.sm }}><Text role="label-small" muted style={{ width: 64, textAlign: 'right' }}>MEAL</Text><Text role="label-small" muted style={{ width: 64, textAlign: 'right' }}>RUNNING</Text></Row>
      {rows.map(r => <View key={r.key}>{r.node}</View>)}
    </Stack>
    <Stack gap={space.xxs}>
      <Row style={{ justifyContent: 'space-between' }}><Text>Cooked + planned</Text><Text role="body-strong">{money(running)}</Text></Row>
      <Row style={{ justifyContent: 'space-between' }}><Text>Weekly budget</Text><Text role="body-strong">{money(budget)}</Text></Row>
    </Stack>
    <View accessible accessibilityLabel={`${over ? 'Over' : 'Left'} ${money(Math.abs(budget - running))}`} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderWidth: 2, borderColor: over ? colors.error : colors.brand, borderRadius: radius.control, paddingVertical: space.sm, paddingHorizontal: space.md }}>
      <Text role="label" style={{ color: over ? warningText : colors.brand }}>{over ? 'OVER' : 'LEFT'}</Text>
      <Text role="title" style={{ color: over ? warningText : colors.brand }}>{money(Math.abs(budget - running))}</Text>
    </View>
  </AppScreen>;
}

function Cut({ amount }: { amount: number }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.xxs }} accessible accessibilityLabel={`Budget of ${money(amount)} reached`}>
    <View style={{ flex: 1, height: 2, backgroundColor: token('semantic.color.status.warning') }} />
    <Text role="label-small" style={{ color: warningText }}>BUDGET REACHED · {money(amount)}</Text>
    <View style={{ flex: 1, height: 2, backgroundColor: token('semantic.color.status.warning') }} />
  </View>;
}

function Line({ label, recipe, name, detail, price, running, muted, cooked, hot, fresh }: { label: string; recipe?: ReturnType<typeof findRecipe>; name: string; detail?: string; price: string; running: string; muted?: boolean; cooked?: boolean; hot?: boolean; fresh?: boolean }) {
  return <Row style={{ gap: space.sm, paddingVertical: space.xs, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border, backgroundColor: fresh ? token('semantic.color.status.success-surface') : 'transparent' }}>
    <Text role="label-small" muted style={{ width: 30 }}>{label}</Text>
    {recipe ? <Image source={recipePlate(recipe, 'tile')} contentFit="contain" style={{ width: 32, height: 32 }} accessible={false} /> : <View style={{ width: 32 }} />}
    <Stack gap={0} style={{ flex: 1 }}><Text role="body" muted={muted}>{name}</Text>{detail ? <Text role="caption" muted>{detail}</Text> : null}</Stack>
    <Text role="body-strong" style={{ width: 64, textAlign: 'right', color: hot ? warningText : cooked ? colors.brand : colors.ink }}>{price}</Text>
    <Text role="small" muted style={{ width: 64, textAlign: 'right' }}>{running}</Text>
  </Row>;
}
