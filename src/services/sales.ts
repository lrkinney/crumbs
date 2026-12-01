import { ingredientPrices } from '../fixtures/ingredient-prices.ts';
import type { Recipe, Sales } from '../models/domain.ts';
import foodCatalog from '../../data/ingredients.json' with { type: 'json' };

/** Sales count until the end of their last day. */
export const salesActive = (sales: Sales | undefined, date: string): sales is Sales => !!sales && date <= sales.validThrough;

/**
 * What a recipe's sale ingredients save, in cents, for a number of servings: each sale ingredient's share of the recipe's cost (package price × amount used ÷ package size)
 * times its percentage off. Zero when there is no active sale or the recipe uses none of the sale ingredients.
 */
export function recipeSavingsMinor(recipe: Recipe, servings: number, portionFactor: number, sales: Sales | undefined, date: string) {
  if (!salesActive(sales, date)) return 0;
  const scale = servings * portionFactor / recipe.baseServings;
  let dollars = 0;
  for (const ingredient of recipe.ingredients) {
    const sale = sales.items.find(i => i.foodId === ingredient.foodId);
    const price = ingredientPrices[ingredient.foodId];
    if (sale && price) dollars += price[0] * ingredient.amount * scale / price[1] * sale.percentOff / 100;
  }
  return Math.round(dollars * 100);
}
/** Which of a recipe's ingredients are on sale. */
export const saleItemsIn = (recipe: Recipe, sales: Sales | undefined, date: string) => salesActive(sales, date) ? sales.items.filter(i => recipe.ingredients.some(r => r.foodId === i.foodId)) : [];

/** This week's sales from the demo flyer a store might publish, running until the end of the week containing `date`. There is no scanning behind it yet. */
export function demoFlyer(weekEnd: string): Sales {
  const label = (id: string) => (foodCatalog as { foodId: string; label: string }[]).find(f => f.foodId === id)?.label ?? id;
  return { store: 'Harbor Market', validThrough: weekEnd, items: ([['chicken', 30], ['asparagus', 25], ['tofu', 25], ['salmon-fillet', 30], ['prawns-raw-peeled', 25], ['zucchini', 20], ['tomato', 20], ['yogurt', 20], ['feta', 15]] as const)
    .map(([foodId, percentOff]) => ({ foodId, label: label(foodId), percentOff })) };
}
