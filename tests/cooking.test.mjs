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
