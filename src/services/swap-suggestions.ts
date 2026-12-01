import foodCatalog from '../../data/ingredients.json' with { type: 'json' };
import { swapGroups } from '../fixtures/swap-groups.ts';
import { swaps, type SwapOption } from '../fixtures/swaps.ts';

const foods = foodCatalog as { foodId: string; label: string }[];
const MAX = 7;
/** "Chicken thighs" and "Chicken Thigh" are the same suggestion. */
const same = (label: string) => label.toLowerCase().replace(/\s+/g, ' ').replace(/(es|s)\b/g, '').trim();

/** Swaps to suggest for a food: the hand-picked ones (with their notes) first, then other foods from the same group, up to a handful. */
export function swapSuggestions(foodId: string): SwapOption[] {
  const picked = swaps[foodId] ?? [];
  const seen = new Set([foodId, ...picked.map(o => o.foodId).filter(Boolean) as string[]]);
  const labels = new Set(picked.map(o => same(o.label)));
  const extra: SwapOption[] = [];
  for (const group of swapGroups.filter(g => g.includes(foodId))) {
    for (const id of group) {
      const food = foods.find(f => f.foodId === id);
      if (!food || seen.has(id) || labels.has(same(food.label))) continue;
      seen.add(id); extra.push({ label: food.label, foodId: id });
    }
  }
  return [...picked, ...extra].slice(0, MAX);
}
