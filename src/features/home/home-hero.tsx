import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Button, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { emptyPlate, recipePlate } from '@/features/recipes/recipe-card';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import type { Meal } from '@/models/domain';
import { money } from '@/services/planning';
import { colors, shadow, space, token } from '@/theme';

/**
 * Proposed Home hero. Mirrors the onboarding welcome collage (one large plate, two smaller ones, then a serif headline):
 * today's meal is the large plate, the week's budget is drawn as a round "plate" chart, tomorrow's meal is the small plate.
 */

// Annular sector from fraction a0 to a1 of the circle, starting at 12 o'clock and running clockwise.
function sector(a0: number, a1: number, inner: number, outer: number, c = 100) {
  const end = Math.min(a1, a0 + 0.9999);
  const pt = (f: number, r: number) => { const a = f * Math.PI * 2 - Math.PI / 2; return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`; };
  const large = end - a0 > 0.5 ? 1 : 0;
  return `M ${pt(a0, outer)} A ${outer} ${outer} 0 ${large} 1 ${pt(end, outer)} L ${pt(end, inner)} A ${inner} ${inner} 0 ${large} 0 ${pt(a0, inner)} Z`;
}
/** The week as a ring: solid for spent, outlined for planned (same language as the bars), tan for what's left, orange for any overage. */
function ringSvg(spentMinor: number, plannedMinor: number, budgetMinor: number) {
  const inner = 70, outer = 88, gap = 0.006;
  const total = spentMinor + plannedMinor;
  const scale = Math.max(budgetMinor, total, 1);
  const s = spentMinor / scale, p = plannedMinor / scale;
  const overFrac = total > budgetMinor ? (total - budgetMinor) / scale : 0;
  const parts = [`<circle cx="100" cy="100" r="${(inner + outer) / 2}" fill="none" stroke="${budgetColors.remaining}" stroke-width="${outer - inner}"/>`];
  if (s > 0) parts.push(`<path d="${sector(0, s, inner, outer)}" fill="${colors.brand}"/>`);
  if (p > 0) parts.push(`<path d="${sector(s + (s > 0 ? gap : 0), s + p - (overFrac > 0 ? overFrac : 0), inner + 0.75, outer - 0.75)}" fill="${budgetColors.remaining}" stroke="${colors.brand}" stroke-width="1.5"/>`);
  if (overFrac > 0) parts.push(`<path d="${sector(1 - overFrac, 1, inner, outer)}" fill="${budgetColors.over}"/>`);
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${parts.join('')}</svg>`)}`;
}

function BudgetPlate({ spentMinor, plannedMinor, budgetMinor }: { spentMinor: number; plannedMinor: number; budgetMinor: number }) {
  const total = spentMinor + plannedMinor;
  const over = total > budgetMinor;
  return <View accessible accessibilityLabel={`${over ? `${money(total - budgetMinor)} over` : `${money(budgetMinor - total)} left`} of your ${money(budgetMinor)} weekly budget`}
    style={[{ width: '100%', aspectRatio: 1, borderRadius: 999, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }, shadow]}>
    <Image source={{ uri: ringSvg(spentMinor, plannedMinor, budgetMinor) }} style={{ position: 'absolute', width: '86%', aspectRatio: 1 }} contentFit="contain" accessible={false} />
    <Text role="card">{money(Math.abs(budgetMinor - total))}</Text>
    <Text role="caption" muted>{over ? 'over this week' : 'left this week'}</Text>
  </View>;
}

function greeting(now: Date, name: string) {
  const h = now.getHours();
  return `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${name}`;
}

export function HomeHero({ meals, today, tomorrow, name, spentMinor, plannedMinor, budgetMinor }: {
  meals: Meal[]; today: string; tomorrow: string; name: string; spentMinor: number; plannedMinor: number; budgetMinor: number;
}) {
  const todays = meals.filter(m => m.date === today);
  const meal = todays.find(m => m.status === 'planned') ?? todays[0];
  const recipe = meal ? findRecipe(meal.recipeId) : undefined;
  const next = meals.find(m => m.date === tomorrow);
  const nextRecipe = next ? findRecipe(next.recipeId) : undefined;
  const evening = new Date().getHours() >= 15;
  const title = recipe ? recipePresentation[recipe.id]?.title ?? recipe.title : `Nothing planned ${evening ? 'tonight' : 'today'}`;
  const open = (id: string) => router.push({ pathname: '/recipes/[id]', params: { id } });
  return <Stack gap={space.lg}>
    <Text role="small" muted>{greeting(new Date(), name)}</Text>
    {/* Same proportions and positions as the onboarding welcome collage (362 × 244). */}
    <View style={{ width: '100%', aspectRatio: 362 / 244 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={recipe ? `Open ${title}` : 'Browse recipes'} onPress={() => recipe ? open(recipe.id) : router.push('/recipes')}
        style={{ position: 'absolute', width: '57%', aspectRatio: 1, left: '27%', top: 0 }}>
        <Image source={recipe ? recipePlate(recipe) : emptyPlate()} contentFit="contain" style={{ width: '100%', height: '100%', opacity: recipe ? 1 : 0.6 }} accessible={false} />
      </Pressable>
      <View style={{ position: 'absolute', width: '36%', left: '1%', top: '50%' }}>
        <BudgetPlate spentMinor={spentMinor} plannedMinor={plannedMinor} budgetMinor={budgetMinor} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={nextRecipe ? `Tomorrow: ${recipePresentation[nextRecipe.id]?.title ?? nextRecipe.title}` : 'Nothing planned tomorrow. Browse recipes'}
        onPress={() => nextRecipe ? open(nextRecipe.id) : router.push('/recipes')}
        style={{ position: 'absolute', width: '34%', aspectRatio: 1, right: 0, top: '52%', alignItems: 'center' }}>
        <Image source={nextRecipe ? recipePlate(nextRecipe) : emptyPlate()} contentFit="contain" style={{ width: '100%', height: '100%', opacity: nextRecipe ? 1 : 0.5 }} accessible={false} />
        <Text role="caption" muted style={{ position: 'absolute', bottom: -space.xs }}>{nextRecipe ? 'Tomorrow' : 'Tomorrow · nothing yet'}</Text>
      </Pressable>
    </View>
    <Stack gap={space.xs}>
      <Text role="label" style={{ color: colors.brand }}>{meal?.status === 'cooked' ? 'Cooked today' : evening ? 'Tonight' : 'Today'}</Text>
      <Text role="display" accessibilityRole="header">{title}</Text>
      <Text muted>{recipe && meal ? `${recipe.minutes} min · ${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}${todays.length > 1 ? ` · +${todays.length - 1} more today` : ''}`
        : 'Pick something from the library, or plan the whole week in a few taps.'}</Text>
    </Stack>
    {recipe && meal ? <Button label={meal.status === 'planned' ? 'Begin Cooking' : 'See the recipe'} style={{ minHeight: token('component.button.height.large') }}
      onPress={() => meal.status === 'planned' ? router.push({ pathname: '/cook/[mealId]', params: { mealId: meal.id } }) : open(recipe.id)} />
      : <Button label="Plan your week" style={{ minHeight: token('component.button.height.large') }} onPress={() => router.push('/plan-setup')} />}
  </Stack>;
}

/** A secondary Home row with no container: title, one muted line and a chevron, separated by a hairline. */
export function QuietRow({ title, description, onPress, last }: { title: string; description: string; onPress: () => void; last?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${description}`} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md, opacity: pressed ? 0.6 : 1,
      borderBottomWidth: last ? 0 : token('semantic.border.default'), borderBottomColor: colors.border })}>
    <Stack gap={space.xxs} style={{ flex: 1 }}><Text role="body-strong">{title}</Text><Text role="small" muted>{description}</Text></Stack>
    <Text muted>›</Text>
  </Pressable>;
}
