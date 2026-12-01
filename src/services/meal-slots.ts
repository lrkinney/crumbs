import type { Household, Meal, MealSlot } from '../models/domain.ts';

export const MEAL_SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner'];
export const slotLabel = (slot: MealSlot) => slot[0].toUpperCase() + slot.slice(1);
/** The meal of the day; meals saved before slots existed are dinners. */
export const slotOf = (meal: Pick<Meal, 'slot'>): MealSlot => meal.slot ?? 'dinner';
const order = (meal: Pick<Meal, 'slot'>) => MEAL_SLOTS.indexOf(slotOf(meal));
/** The meals a household plans (dinner unless it chose others), in day order. */
export const plannedSlots = (household: Pick<Household, 'mealSlots'>): MealSlot[] => household.mealSlots?.length ? MEAL_SLOTS.filter(s => household.mealSlots!.includes(s)) : ['dinner'];

/** Earliest first: by date, then breakfast, lunch, dinner. */
export const sortMeals = <T extends Pick<Meal, 'date' | 'slot'>>(meals: readonly T[]) => [...meals].sort((a, b) => a.date.localeCompare(b.date) || order(a) - order(b));
/** The meal that stands for a day: the first still to cook (in day order), else the dinner, else the last meal of the day. */
export function mainMeal<T extends Pick<Meal, 'status' | 'slot'>>(dayMeals: readonly T[]): T | undefined {
  const sorted = [...dayMeals].sort((a, b) => order(a) - order(b));
  return sorted.find(m => m.status === 'planned') ?? sorted.find(m => slotOf(m) === 'dinner') ?? sorted.at(-1);
}
/** Which slot a new meal should go in on a day: the first of the household's meals that day has nothing in yet, else dinner. */
export function nextFreeSlot(dayMeals: readonly Pick<Meal, 'slot' | 'status'>[], household: Pick<Household, 'mealSlots'>): MealSlot {
  const taken = new Set(dayMeals.filter(m => m.status === 'planned').map(slotOf));
  return plannedSlots(household).find(s => !taken.has(s)) ?? 'dinner';
}
/** How many meals a plan week aims for: its days times the meals planned each day. */
export const mealGoal = (household: Pick<Household, 'mealSlots' | 'mealTarget'>) => (household.mealTarget ?? 7) * plannedSlots(household).length;
