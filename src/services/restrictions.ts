import { allergenFoods } from '../fixtures/allergens.ts';
import type { Recipe } from '../models/domain.ts';

export interface RestrictionHit { avoided: string; ingredients: string[] }
const norm = (s: string) => s.trim().toLowerCase();

/**
 * The avoided ingredients a recipe contains. Onboarding's named choices (Milk, Soy...) match by foodId; anything typed in matches an ingredient's
 * name. Returns one entry per avoided item that is in the recipe, with the ingredients that triggered it.
 */
export function restrictionsIn(recipe: Recipe, avoided: readonly string[]): RestrictionHit[] {
  const hits: RestrictionHit[] = [];
  for (const item of avoided) {
    const foods = allergenFoods[item];
    const needle = norm(item);
    const found = recipe.ingredients.filter(i => foods ? foods.includes(i.foodId) : needle.length > 1 && (norm(i.label).includes(needle) || i.foodId.replace(/-/g, ' ').includes(needle)));
    if (found.length) hits.push({ avoided: item, ingredients: [...new Set(found.map(i => i.label))] });
  }
  return hits;
}
/** "Contains soy and wheat", for a warning label. */
export function restrictionLabel(hits: RestrictionHit[]) {
  const names = hits.map(h => h.avoided.toLowerCase());
  return `Contains ${names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(' and ')}`;
}
