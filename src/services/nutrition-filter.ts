import type { Household, Recipe } from '../models/domain.ts';

export interface NutritionLimits { minProtein?: number; maxCalories?: number }
/** A "Higher protein" goal means at least this much protein in a serving. */
export const HIGHER_PROTEIN_G = 25;
const MEALS_PER_DAY = 3;

/**
 * What "matches my goals" means per serving, from onboarding: the Higher protein goal, and any daily protein or calorie target spread over three meals
 * (calories get a 15% allowance, since a dinner is usually a bit bigger than a third of the day). Null when nothing was set.
 */
export function goalLimits(household: Pick<Household, 'nutritionGoals' | 'nutritionTargets'>): NutritionLimits | null {
  const protein = [household.nutritionGoals?.includes('Higher protein') ? HIGHER_PROTEIN_G : 0, household.nutritionTargets?.protein ? Math.round(household.nutritionTargets.protein / MEALS_PER_DAY) : 0];
  const minProtein = Math.max(...protein) || undefined;
  const maxCalories = household.nutritionTargets?.calories ? Math.round(household.nutritionTargets.calories / MEALS_PER_DAY * 1.15 / 10) * 10 : undefined;
  return minProtein || maxCalories ? { minProtein, maxCalories } : null;
}
/** Whether a recipe is within the limits. A recipe with no figure for something that is limited does not match. */
export function withinNutrition(recipe: Pick<Recipe, 'nutrition'>, limits: NutritionLimits) {
  if (limits.minProtein && !((recipe.nutrition.proteinG ?? -1) >= limits.minProtein)) return false;
  if (limits.maxCalories && !((recipe.nutrition.calories ?? Infinity) <= limits.maxCalories)) return false;
  return true;
}
