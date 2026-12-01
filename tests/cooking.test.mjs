import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialData } from '../src/fixtures/initial-data.ts';
import { findRecipe, recipes } from '../src/fixtures/recipes.ts';
import { cookGuides } from '../src/fixtures/cook-guides.ts';
import { swaps } from '../src/fixtures/swaps.ts';
import { parseData } from '../src/services/validation.ts';
import { choosePrepDay, finishMeal, guideFor, isPrepped, missingFor, prepDateFor, prepTasks, setPrepDone, stepText, swapIngredient, usedUp } from '../src/services/cooking.ts';

const catalog = new Set(JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8')).map(i => i.foodId ?? i.id));

test('every authored guide only names ingredients its recipe has, and uses every ingredient somewhere', () => {
  for (const guide of Object.values(cookGuides)) {
    const recipe = findRecipe(guide.recipeId);
    assert.ok(recipe, guide.recipeId);
    const own = new Set(recipe.ingredients.map(i => i.foodId));
    const ids = new Set(guide.steps.map(s => s.id));
    assert.equal(ids.size, guide.steps.length, `${guide.recipeId}: step ids must be unique`);
    const mentioned = new Set();
    for (const step of guide.steps) {
      for (const [, id] of step.text.matchAll(/\{([a-z0-9-]+)\}/g)) { assert.ok(own.has(id), `${guide.recipeId}/${step.id} names {${id}}`); mentioned.add(id); }
      for (const use of step.uses ?? []) { assert.ok(own.has(use.foodId), `${guide.recipeId}/${step.id} uses ${use.foodId}`); mentioned.add(use.foodId); }
      if (step.timer !== undefined) assert.ok(step.timer > 0);
      if (step.ahead) assert.ok(step.ahead.days >= 1 && step.ahead.store.length > 5);
    }
    for (const id of own) assert.ok(mentioned.has(id), `${guide.recipeId}: ${id} is never used in a step`);
  }
});
test('authored parts of an ingredient add up to no more than the recipe amount', () => {
  for (const guide of Object.values(cookGuides)) for (const foodId of new Set(guide.steps.flatMap(s => (s.uses ?? []).map(u => u.foodId)))) {
    const parts = guide.steps.flatMap(s => (s.uses ?? []).filter(u => u.foodId === foodId && u.part !== undefined).map(u => u.part));
    if (parts.length) assert.ok(parts.reduce((a, b) => a + b, 0) <= 1.0001, `${guide.recipeId}: ${foodId} parts add up to more than 1`);
  }
});
test('swap targets with a foodId are real foods in the catalog', () => {
  for (const [from, options] of Object.entries(swaps)) for (const o of options) if (o.foodId) assert.ok(catalog.has(o.foodId), `${from} -> ${o.foodId}`);
});
test('recipes without a guide fall back to one sentence per step', () => {
  const recipe = recipes.find(r => !cookGuides[r.id]);
  const guide = guideFor(recipe);
  assert.equal(guide.authored, false);
  assert.ok(guide.steps.length >= recipe.steps.length);
  assert.ok(guide.steps.every(s => s.text.length > 0 && !/\{/.test(s.text)));
});

const meal = (id, recipeId, date, extra = {}) => ({ id, recipeId, date, servings: 2, status: 'planned', ...extra });
test('the start check is amount-aware, ignores staples, and follows swaps', () => {
  const d = initialData();
  d.pantry = [{ id: 'p1', foodId: 'chicken', label: 'Chicken Breast', amount: 100, unit: 'g', aisle: 'Protein', storage: 'fridge' }];
  const m = meal('m1', 'honey-sriracha-chicken', '2026-12-02');
  const missing = missingFor(d, m);
  const chicken = missing.find(x => x.foodId === 'chicken');
  assert.equal(chicken.amount, 300); assert.equal(chicken.have, 100);
  assert.ok(!missing.some(x => x.foodId === 'olive-oil'), 'olive oil is a staple');
  const typed = { ...m, swaps: { 'coconut-aminos': { label: 'Tamari' } } };
  assert.ok(!missingFor(d, typed).some(x => x.foodId === 'coconut-aminos'), 'a typed-in swap is not checked');
  const tracked = { ...m, swaps: { honey: { label: 'Brown sugar', foodId: 'brown-sugar' } } };
  assert.equal(missingFor(d, tracked).find(x => x.foodId === 'honey').label, 'Brown sugar');
});
test('swaps change the step text and can be undone', () => {
  let d = initialData(); d.meals = [meal('m1', 'honey-sriracha-chicken', '2026-12-02')];
  d = swapIngredient(d, 'm1', 'coconut-aminos', { label: 'Soy sauce', foodId: 'soy-sauce' });
  const step = cookGuides['honey-sriracha-chicken'].steps.find(s => s.id === 'sauce');
  assert.match(stepText(step, findRecipe('honey-sriracha-chicken'), d.meals[0]), /soy sauce/);
  d = swapIngredient(d, 'm1', 'coconut-aminos', null);
  assert.equal(d.meals[0].swaps, undefined);
  assert.doesNotThrow(() => parseData(JSON.stringify(swapIngredient(d, 'm1', 'honey', { label: 'Maple syrup' }))));
});
test('prep day defaults to Sunday, can be moved for one week or made the usual day', () => {
  let d = initialData();
  assert.equal(prepDateFor(d, '2026-12-02'), '2026-11-29');
  d = choosePrepDay(d, '2026-12-01', false);
  assert.equal(prepDateFor(d, '2026-12-02'), '2026-12-01');
  assert.equal(prepDateFor(d, '2026-12-09'), '2026-12-06', 'other weeks keep the usual day');
  d = choosePrepDay(d, '2026-12-03', true);
  assert.equal(d.household.prepDay, 4);
  assert.equal(prepDateFor(d, '2026-12-09'), '2026-12-10');
  assert.doesNotThrow(() => parseData(JSON.stringify(d)));
});
test('prep tasks merge cutting jobs across meals and remember what is done', () => {
  let d = initialData();
  d.meals = [meal('a', 'honey-sriracha-chicken', '2026-12-01'), meal('b', 'tomato-lentil-ratatouille', '2026-12-03'), meal('c', 'chicken-souvlaki', '2026-12-05', { status: 'cooked' })];
  const tasks = prepTasks(d, '2026-11-29');
  const garlic = tasks.find(t => t.key.startsWith('mince:garlic'));
  assert.deepEqual(garlic.pairs, ['a:garlic', 'b:garlic']);
  assert.match(garlic.detail, /4 cloves · for Tue, Thu/);
  assert.ok(tasks.some(t => t.key === 'a:sauce'), 'a sauce stays its own task');
  assert.ok(!tasks.some(t => t.pairs.some(p => p.startsWith('c:'))), 'cooked meals are not prepped');
  d = setPrepDone(d, '2026-11-29', garlic, true);
  assert.equal(prepTasks(d, '2026-11-29').find(t => t.key === garlic.key).done, true);
  assert.equal(isPrepped(d, d.meals[1], 'garlic'), true);
  assert.doesNotThrow(() => parseData(JSON.stringify(d)));
});
test('finishing takes the confirmed amounts out of the pantry and marks the meal cooked', () => {
  let d = initialData();
  d.pantry = [{ id: 'p1', foodId: 'chicken', label: 'Chicken Breast', amount: 500, unit: 'g', aisle: 'Protein', storage: 'fridge' }, { id: 'p2', foodId: 'olive-oil', label: 'Olive oil', amount: 100, unit: 'ml', aisle: 'Cupboard', storage: 'cupboard' }];
  d.meals = [meal('m1', 'honey-sriracha-chicken', '2026-12-02')];
  const used = usedUp(d, d.meals[0]);
  assert.deepEqual(used.map(u => [u.key, u.need, u.have]), [['chicken|g', 300, 500]], 'staples are left alone');
  d = finishMeal(d, 'm1', { 'chicken|g': 250 });
  assert.equal(d.pantry.find(p => p.foodId === 'chicken').amount, 250);
  assert.equal(d.meals[0].status, 'cooked');
});

test('every guided step without a clip or headline number has a photo shot, and every shot names a real step', async () => {
  const { SHOTS } = await import('../scripts/lib/step-shots.mjs');
  const wanted = [];
  for (const guide of Object.values(cookGuides)) for (const step of guide.steps) if (!step.media && !step.fact) wanted.push(`${guide.recipeId}/${step.id}`);
  assert.deepEqual(Object.keys(SHOTS).sort(), wanted.sort());
});

test('shared ingredients count the other planned recipes that use them', async () => {
  const { sharedIngredientCounts } = await import('../src/services/planning.ts');
  const d = initialData();
  d.meals = [meal('a', 'honey-sriracha-chicken', '2026-12-01'), meal('b', 'chicken-souvlaki', '2026-12-02'), meal('c', 'tofu-piccata', '2026-12-03', { status: 'cooked' })];
  const counts = sharedIngredientCounts(d, 'honey-sriracha-chicken');
  assert.equal(counts.chicken, 1, 'souvlaki also uses chicken');
  assert.equal(counts.asparagus, undefined, 'no other planned recipe uses asparagus');
  assert.equal(sharedIngredientCounts(d, 'tofu-piccata').garlic, 2, 'both planned recipes use garlic');
  assert.deepEqual(sharedIngredientCounts(initialData(), 'tofu-piccata'), {}, 'nothing planned, nothing shared');
});

test('avoided ingredients are matched by food for the named choices and by name for typed ones', async () => {
  const { restrictionsIn, restrictionLabel } = await import('../src/services/restrictions.ts');
  const { allergenFoods } = await import('../src/fixtures/allergens.ts');
  const catalog = JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8')).map(i => i.foodId);
  for (const [group, foods] of Object.entries(allergenFoods)) for (const id of foods) assert.ok(catalog.includes(id), `${group}: ${id} is not a real food`);
  const tofu = findRecipe('tofu-piccata'), souvlaki = findRecipe('chicken-souvlaki');
  assert.deepEqual(restrictionsIn(tofu, ['Soy']).map(h => h.avoided), ['Soy']);
  assert.deepEqual(restrictionsIn(tofu, ['Peanuts']), []);
  assert.ok(restrictionsIn(souvlaki, ['Milk']).some(h => h.ingredients.includes('Feta')));
  assert.equal(restrictionsIn(souvlaki, ['cucumber']).length, 1, 'typed names match ingredient names');
  assert.deepEqual(restrictionsIn(souvlaki, ['x']), [], 'one-letter names never match');
  assert.equal(restrictionLabel([{ avoided: 'Soy', ingredients: [] }, { avoided: 'Wheat', ingredients: [] }, { avoided: 'Milk', ingredients: [] }]), 'Contains soy, wheat and milk');
});

test('nutrition goals turn into per-serving limits, and recipes are checked against them', async () => {
  const { goalLimits, withinNutrition } = await import('../src/services/nutrition-filter.ts');
  assert.equal(goalLimits({}), null);
  assert.deepEqual(goalLimits({ nutritionGoals: ['Higher protein'] }), { minProtein: 25, maxCalories: undefined });
  assert.deepEqual(goalLimits({ nutritionGoals: ['Balanced meals'], nutritionTargets: { calories: 2000, protein: 120 } }), { minProtein: 40, maxCalories: 770 });
  assert.equal(withinNutrition({ nutrition: { calories: 500, proteinG: 30 } }, { minProtein: 30, maxCalories: 600 }), true);
  assert.equal(withinNutrition({ nutrition: { calories: 700, proteinG: 30 } }, { maxCalories: 600 }), false);
  assert.equal(withinNutrition({ nutrition: { calories: 500, proteinG: null } }, { minProtein: 20 }), false, 'unknown protein does not match a protein minimum');
  assert.equal(withinNutrition({ nutrition: { calories: 500, proteinG: null } }, {}), true);
});

test('every ingredient role names a real food', () => {
  return import('../src/fixtures/ingredient-roles.ts').then(({ ingredientRoles, ingredientRole }) => {
    const catalog = JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8'));
    const ids = new Set(catalog.map(i => i.foodId));
    for (const id of Object.keys(ingredientRoles)) assert.ok(ids.has(id), `${id} is not a real food`);
    for (const i of catalog) assert.ok(ingredientRole(i.foodId, i.aisle).length > 10);
  });
});

test('swaps change what goes on the shopping list', async () => {
  const { shoppingList } = await import('../src/services/planning.ts');
  const d = initialData(); d.pantry = [];
  d.meals = [meal('a', 'honey-sriracha-chicken', '2026-12-01', { swaps: { chicken: { label: 'Firm tofu', foodId: 'tofu' }, honey: { label: 'Date syrup' } } })];
  const list = shoppingList(d);
  assert.ok(!list.some(i => i.foodId === 'chicken'), 'the swapped-out food is not bought');
  const tofu = list.find(i => i.foodId === 'tofu');
  assert.ok(tofu && tofu.label === 'Firm tofu' && tofu.aisle === 'Protein');
  const syrup = list.find(i => i.label === 'Date syrup');
  assert.ok(syrup && syrup.foodId === 'custom-date-syrup' && syrup.aisle === 'Other' && syrup.unit === 'ml', 'a typed swap keeps the original amount and unit');
  const plain = shoppingList({ ...d, meals: [{ ...d.meals[0], swaps: undefined }] });
  assert.ok(plain.some(i => i.foodId === 'chicken'));
});

test('sales lower a recipe\'s cost only for the sale ingredients, and only until they end', async () => {
  const { recipeCostMinor, weekBudgetStatus } = await import('../src/services/planning.ts');
  const { recipeSavingsMinor, demoFlyer, saleItemsIn } = await import('../src/services/sales.ts');
  const recipe = findRecipe('honey-sriracha-chicken');
  const sales = { store: 'Test', validThrough: '2026-12-05', items: [{ foodId: 'chicken', label: 'Chicken Breast', percentOff: 50 }] };
  // 300 g of chicken for 2 servings (a base recipe serves 2): 2.99 per 454 g, half off
  const saving = recipeSavingsMinor(recipe, 2, 1, sales, '2026-12-02');
  assert.equal(saving, Math.round(2.99 * 300 / 454 * 0.5 * 100));
  assert.equal(recipeCostMinor(recipe, 2, 1, sales, '2026-12-02'), recipeCostMinor(recipe, 2, 1) - saving);
  assert.equal(recipeSavingsMinor(recipe, 2, 1, sales, '2026-12-06'), 0, 'expired sales save nothing');
  assert.equal(recipeSavingsMinor(findRecipe('tofu-piccata'), 2, 1, sales, '2026-12-02'), 0, 'no chicken, no saving');
  assert.deepEqual(saleItemsIn(recipe, sales, '2026-12-02').map(i => i.foodId), ['chicken']);
  const d = initialData(); d.meals = [meal('a', 'honey-sriracha-chicken', '2026-12-02')];
  const without = weekBudgetStatus(d, '2026-12-02').plannedMinor;
  assert.equal(weekBudgetStatus({ ...d, sales }, '2026-12-02').plannedMinor, without - recipeSavingsMinor(recipe, 2, 1, sales, '2026-12-02'));
  assert.doesNotThrow(() => parseData(JSON.stringify({ ...d, sales })));
  assert.throws(() => parseData(JSON.stringify({ ...d, sales: { ...sales, items: [{ foodId: 'chicken', label: 'x', percentOff: 120 }] } })));
  const flyer = demoFlyer('2026-12-05'); assert.ok(flyer.items.length >= 8 && flyer.items.every(i => i.label && i.percentOff > 0));
});

test('every food with a swap group gets suggestions, curated ones first, and group members are real foods', async () => {
  const { swapSuggestions } = await import('../src/services/swap-suggestions.ts');
  const { swapGroups } = await import('../src/fixtures/swap-groups.ts');
  const catalog = JSON.parse(readFileSync(new URL('../data/ingredients.json', import.meta.url), 'utf8'));
  const ids = new Set(catalog.map(i => i.foodId));
  for (const group of swapGroups) for (const id of group) assert.ok(ids.has(id), `${id} is not a real food`);
  assert.equal(swapSuggestions('coconut-aminos')[0].label, 'Soy sauce', 'hand-picked first');
  assert.ok(swapSuggestions('spinach').some(o => o.label === 'Rocket'), 'group members follow');
  assert.ok(swapSuggestions('onion').length > 0);
  for (const group of swapGroups) for (const id of group) { const s = swapSuggestions(id); assert.ok(s.length > 0 && s.length <= 7 && !s.some(o => o.foodId === id), `${id}`); }
});

test('a group suggestion that is the same as a hand-picked one is not listed twice', async () => {
  const { swapSuggestions } = await import('../src/services/swap-suggestions.ts');
  const labels = swapSuggestions('chicken').map(o => o.label.toLowerCase());
  assert.equal(labels.filter(l => l.startsWith('chicken thigh')).length, 1);
});

test('weeks start on the weekday the plan starts on, for budgets and prep day too', async () => {
  const { weekBounds, setFirstWeekday, firstWeekdayOf, weekBudgetStatus } = await import('../src/services/planning.ts');
  assert.deepEqual(weekBounds('2026-12-02'), { start: '2026-11-29', end: '2026-12-05' }, 'Sunday start by default');
  assert.deepEqual(weekBounds('2026-12-02', 2), { start: '2026-12-01', end: '2026-12-07' });
  assert.deepEqual(weekBounds('2026-12-01', 2), { start: '2026-12-01', end: '2026-12-07' }, 'the first day is in its own week');
  assert.deepEqual(weekBounds('2026-12-07', 2), { start: '2026-12-01', end: '2026-12-07' }, 'and so is the last');
  assert.equal(firstWeekdayOf('2026-12-01'), 2);
  assert.equal(firstWeekdayOf(undefined), 0);
  try {
    setFirstWeekday(2);
    // a Tue-Mon plan: meals on the Sunday and Monday at the end belong to the same week and the same budget as the Tuesday
    const d = initialData(); d.planStart = '2026-12-01';
    d.meals = [meal('a', 'honey-sriracha-chicken', '2026-12-01'), meal('b', 'chicken-souvlaki', '2026-12-06'), meal('c', 'tofu-piccata', '2026-12-07')];
    const together = weekBudgetStatus(d, '2026-12-01').plannedMinor;
    assert.equal(together, weekBudgetStatus(d, '2026-12-07').plannedMinor, 'Tuesday and the following Monday are one week');
    assert.ok(together > weekBudgetStatus({ ...d, meals: d.meals.slice(0, 1) }, '2026-12-01').plannedMinor);
    assert.equal(prepDateFor(d, '2026-12-03'), '2026-12-06', 'a usual prep day of Sunday falls on the Sunday inside the Tue-Mon week');
    assert.equal(prepDateFor({ ...d, household: { ...d.household, prepDay: 2 } }, '2026-12-03'), '2026-12-01');
  } finally { setFirstWeekday(0); }
});

test('meal slots: ordering, the main meal of a day, the next free slot and the weekly goal', async () => {
  const { sortMeals, mainMeal, nextFreeSlot, mealGoal, plannedSlots, slotOf } = await import('../src/services/meal-slots.ts');
  const m = (id, date, slot, status = 'planned') => ({ id, date, slot, status });
  assert.deepEqual(sortMeals([m('d', '2026-12-02', 'dinner'), m('b', '2026-12-02', 'breakfast'), m('x', '2026-12-01', undefined)]).map(x => x.id), ['x', 'b', 'd'], 'unslotted meals sort as dinners');
  assert.equal(slotOf({}), 'dinner');
  assert.equal(mainMeal([m('b', 'd', 'breakfast'), m('d', 'd', 'dinner')]).id, 'b', 'the first still to cook');
  assert.equal(mainMeal([m('b', 'd', 'breakfast', 'cooked'), m('d', 'd', 'dinner', 'cooked')]).id, 'd', 'all cooked: the dinner');
  assert.equal(mainMeal([]), undefined);
  const both = { mealSlots: ['dinner', 'lunch'] };
  assert.deepEqual(plannedSlots(both), ['lunch', 'dinner']);
  assert.deepEqual(plannedSlots({}), ['dinner']);
  assert.equal(nextFreeSlot([], both), 'lunch');
  assert.equal(nextFreeSlot([m('l', 'd', 'lunch')], both), 'dinner');
  assert.equal(nextFreeSlot([m('l', 'd', 'lunch'), m('d', 'd', 'dinner')], both), 'dinner', 'everything taken: another dinner');
  assert.equal(mealGoal({ mealTarget: 5, mealSlots: ['lunch', 'dinner'] }), 10);
  assert.equal(mealGoal({}), 7);
  const d = initialData(); d.household.mealSlots = ['lunch', 'dinner']; d.meals = [{ id: 'a', recipeId: 'tofu-piccata', date: '2026-12-02', servings: 2, status: 'planned', slot: 'lunch' }];
  assert.doesNotThrow(() => parseData(JSON.stringify(d)));
  d.household.mealSlots = ['brunch']; assert.throws(() => parseData(JSON.stringify(d)));
});
