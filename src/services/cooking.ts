import { cookGuides, type CookGuide, type CookStep } from '../fixtures/cook-guides.ts';
import { findRecipe } from '../fixtures/recipes.ts';
import type { AppData, Meal, Recipe, Unit } from '../models/domain.ts';
import { getFirstWeekday, localDate, mealIngredients, weekBounds } from './planning.ts';

/** Kitchen basics that are assumed to be on hand: they never block cooking and are not taken out of the pantry. */
export const STAPLES = new Set(['olive-oil', 'vegetable-oil', 'black-pepper', 'salt', 'water']);
const MERGEABLE = new Set(['mince', 'chop', 'dice', 'slice', 'trim']);
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const noon = (date: string) => new Date(`${date}T12:00:00`);

/** The authored guide for a recipe, or its original steps split into sentences until it is authored. */
export function guideFor(recipe: Recipe): CookGuide & { authored: boolean } {
  const guide = cookGuides[recipe.id];
  if (guide) return { ...guide, authored: true };
  const sentences = recipe.steps.flatMap(step => step.split(/(?<=\.)\s+(?=[A-Z])/)).map(s => s.trim()).filter(Boolean);
  return { recipeId: recipe.id, authored: false, steps: sentences.map((text, i) => ({ id: `s${i + 1}`, title: `Step ${i + 1}`, text, action: 'cook' as const })) };
}

/** The name an ingredient goes by in this meal: the swap when there is one. */
export function ingredientName(recipe: Recipe, foodId: string, meal?: Pick<Meal, 'swaps'>) {
  const swap = meal?.swaps?.[foodId];
  if (swap) return swap.label;
  return recipe.ingredients.find(i => i.foodId === foodId)?.label ?? foodId.replace(/-/g, ' ');
}
/** Step text with {foodId} written out as the ingredient's name, or its swap. */
export function stepText(step: CookStep, recipe: Recipe, meal?: Pick<Meal, 'swaps'>) {
  return step.text.replace(/\{([a-z0-9-]+)\}/g, (_, foodId: string) => ingredientName(recipe, foodId, meal).toLowerCase());
}

export interface Need { foodId: string; trackId?: string; label: string; original: string; amount: number; unit: Unit; staple: boolean; swapped: boolean }
/** What this meal needs, scaled to its servings, with swaps applied. A typed-in swap has no `trackId`, so the pantry is not checked for it. */
export function mealNeeds(meal: Meal): Need[] {
  return mealIngredients(meal).map(item => {
    const swap = meal.swaps?.[item.foodId];
    return { foodId: item.foodId, trackId: swap ? swap.foodId : item.foodId, label: swap ? swap.label : item.label, original: item.label,
      amount: item.amount, unit: item.unit, staple: STAPLES.has(item.foodId), swapped: !!swap };
  });
}
export function pantryHas(data: AppData, foodId: string | undefined, unit: Unit) {
  return foodId ? data.pantry.filter(p => p.foodId === foodId && p.unit === unit).reduce((sum, p) => sum + p.amount, 0) : 0;
}
/** Ingredients the pantry doesn't have enough of for this meal. Staples and typed-in swaps are never missing. */
export function missingFor(data: AppData, meal: Meal) {
  return mealNeeds(meal).filter(n => !n.staple && n.trackId).map(n => ({ ...n, have: pantryHas(data, n.trackId, n.unit) })).filter(n => n.have < n.amount - 0.0001);
}
/** The ingredients a step uses, with this meal's amounts. */
export function stepUses(step: CookStep, meal: Meal) {
  const needs = mealNeeds(meal);
  return (step.uses ?? []).flatMap(use => {
    const need = needs.find(n => n.foodId === use.foodId);
    return need ? [{ ...need, amount: need.amount * (use.part ?? 1) }] : [];
  });
}

/** Sunday of the week containing `date`. */
export const weekStartOf = (date: string) => weekBounds(date).start;
/** This week's prep day: the one chosen for this week, otherwise the usual prep day (Sunday unless changed). */
export function prepDateFor(data: AppData, date = localDate()) {
  const start = weekStartOf(date);
  const override = data.prepOverrides?.[start];
  if (override) return override;
  // prepDay is a weekday (0 = Sunday); find that weekday within the week, which may not start on Sunday.
  const d = noon(start); d.setDate(d.getDate() + (((data.household.prepDay ?? 0) - getFirstWeekday() + 7) % 7));
  return localDate(d);
}

export interface PrepTask { key: string; title: string; detail: string; store: string; days: number; pairs: string[]; done: boolean }
/**
 * Prep-ahead work for the week: every "ahead" step of the meals still to cook on or after prep day. Single-ingredient cutting jobs are
 * merged across meals ("Mince the garlic · 6 cloves · Tue, Thu"); everything else stays one task per meal.
 */
export function prepTasks(data: AppData, date = localDate()): PrepTask[] {
  const { start, end } = weekBounds(date);
  const prepDay = prepDateFor(data, date);
  const done = new Set(data.prepDone?.[start] ?? []);
  const meals = data.meals.filter(m => m.status === 'planned' && m.date >= start && m.date <= end && m.date >= prepDay).sort((a, b) => a.date.localeCompare(b.date));
  const tasks = new Map<string, { title: string; amount: number; unit?: Unit; foodId?: string; label?: string; days: Set<string>; recipes: string[]; store: string; keep: number; pairs: string[] }>();
  for (const meal of meals) {
    const recipe = findRecipe(meal.recipeId);
    if (!recipe || !cookGuides[recipe.id]) continue;
    for (const step of cookGuides[recipe.id].steps.filter(s => s.ahead)) {
      const single = step.uses?.length === 1 && MERGEABLE.has(step.action) ? stepUses(step, meal)[0] : undefined;
      const key = single ? `${step.action}:${single.trackId ?? single.label}:${single.unit}` : `${meal.id}:${step.id}`;
      const task = tasks.get(key) ?? { title: step.title, amount: 0, unit: single?.unit, foodId: single?.foodId, label: single?.label, days: new Set<string>(), recipes: [], store: step.ahead!.store, keep: step.ahead!.days, pairs: [] };
      if (single) task.amount += single.amount;
      task.days.add(weekday.format(noon(meal.date)));
      task.recipes.push(recipe.title);
      if (step.ahead!.days < task.keep) { task.keep = step.ahead!.days; task.store = step.ahead!.store; }
      task.pairs.push(`${meal.id}:${step.id}`);
      tasks.set(key, task);
    }
  }
  return [...tasks.entries()].map(([key, t]) => ({
    key, title: t.title, store: t.store, days: t.keep, pairs: t.pairs, done: t.pairs.every(p => done.has(p)),
    detail: t.unit && t.foodId ? `${amountText(t.amount, t.unit, t.label ?? '')} · for ${[...t.days].join(', ')}` : `For ${[...t.days].join(', ')} · ${[...new Set(t.recipes)].join(', ')}`,
  }));
}
function amountText(amount: number, unit: Unit, label: string) {
  const rounded = Math.round(amount * 100) / 100;
  if (unit === 'each') return `${rounded} ${label.toLowerCase() === 'garlic' ? (rounded === 1 ? 'clove' : 'cloves') : label.toLowerCase()}`;
  return `${Math.round(rounded)} ${unit} ${label.toLowerCase()}`;
}
/** Tick or untick a prep task for the week. */
export function setPrepDone(data: AppData, date: string, task: Pick<PrepTask, 'pairs'>, done: boolean): AppData {
  const start = weekStartOf(date);
  const current = new Set(data.prepDone?.[start] ?? []);
  for (const pair of task.pairs) if (done) current.add(pair); else current.delete(pair);
  return { ...data, prepDone: { ...data.prepDone, [start]: [...current] } };
}
/** Whether a step of this meal was already done on prep day. */
export function isPrepped(data: AppData, meal: Meal, stepId: string) {
  return (data.prepDone?.[weekStartOf(meal.date)] ?? []).includes(`${meal.id}:${stepId}`);
}
/** Choose this week's prep day, optionally making its weekday the usual one. */
export function choosePrepDay(data: AppData, date: string, makeUsual: boolean): AppData {
  const start = weekStartOf(date);
  if (makeUsual) {
    const { [start]: _removed, ...rest } = data.prepOverrides ?? {};
    return { ...data, household: { ...data.household, prepDay: noon(date).getDay() }, prepOverrides: rest };
  }
  return { ...data, prepOverrides: { ...data.prepOverrides, [start]: date } };
}

/** Swap an ingredient for this meal only (or undo the swap with `null`). */
export function swapIngredient(data: AppData, mealId: string, foodId: string, swap: { label: string; foodId?: string } | null): AppData {
  return { ...data, meals: data.meals.map(m => {
    if (m.id !== mealId) return m;
    const { [foodId]: _old, ...rest } = m.swaps ?? {};
    const swaps = swap ? { ...rest, [foodId]: { label: swap.label.trim(), ...(swap.foodId ? { foodId: swap.foodId } : {}) } } : rest;
    return Object.keys(swaps).length ? { ...m, swaps } : (({ swaps: _s, ...plain }) => plain)(m);
  }) };
}

export interface UsedUp { key: string; foodId: string; label: string; unit: Unit; need: number; have: number }
/** What finishing this meal would take out of the pantry: every ingredient that is in the pantry, at most what is there. */
export function usedUp(data: AppData, meal: Meal): UsedUp[] {
  const totals = new Map<string, UsedUp>();
  for (const n of mealNeeds(meal)) {
    if (!n.trackId || n.staple) continue;
    const key = `${n.trackId}|${n.unit}`;
    const have = pantryHas(data, n.trackId, n.unit);
    if (have <= 0) continue;
    const prev = totals.get(key);
    totals.set(key, { key, foodId: n.trackId, label: n.label, unit: n.unit, need: (prev?.need ?? 0) + n.amount, have });
  }
  return [...totals.values()];
}
/** Mark the meal cooked and take the confirmed amounts out of the pantry. `amounts` is keyed like `usedUp` ("foodId|unit"). */
export function finishMeal(data: AppData, mealId: string, amounts: Record<string, number>): AppData {
  const pantry = data.pantry.map(p => ({ ...p }));
  for (const [key, amount] of Object.entries(amounts)) {
    const [foodId, unit] = key.split('|');
    let remaining = Math.max(0, amount);
    for (const stock of pantry.filter(p => p.foodId === foodId && p.unit === unit)) {
      const used = Math.min(stock.amount, remaining);
      stock.amount -= used; remaining -= used;
    }
  }
  return { ...data, pantry: pantry.filter(p => p.amount > 0.0001), meals: data.meals.map(m => m.id === mealId ? { ...m, status: 'cooked' } : m), purchasedKeys: [] };
}
