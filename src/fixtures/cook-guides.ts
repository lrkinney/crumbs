/**
 * Hand-authored cooking guides: one action per step.
 *
 * - `text` names ingredients as {foodId}; the app writes in the ingredient's name, or the swap when one is chosen.
 * - `uses` lists the ingredients the step needs; `part` is the share of the recipe's amount used here (default all of it).
 * - `action` tags the step for the looping animation that will play in its visual slot (not built yet).
 * - `timer` is minutes for a tap-to-start timer.
 * - `ahead` marks a step that is safe to do on prep day, with how to store the result.
 *
 * Only these five recipes are authored so far; the other recipes fall back to their original steps until they are.
 */
export type CookAction =
  | 'preheat' | 'measure' | 'rinse' | 'drain' | 'trim' | 'mince' | 'chop' | 'dice' | 'slice' | 'whisk' | 'mix' | 'marinate'
  | 'boil' | 'simmer' | 'sear' | 'saute' | 'roast' | 'toast' | 'warm' | 'toss' | 'assemble' | 'season' | 'serve' | 'cook';

export interface StepIngredient { foodId: string; part?: number }
export interface PrepAhead { store: string; days: number }
/** Heat for a step: an oven temperature, or a burner level. Shown as the step's visual instead of an animation. */
export type StepHeat = { kind: 'oven'; temp: string } | { kind: 'stove'; level: 'low' | 'medium' | 'high' };
export interface CookStep { id: string; title: string; text: string; action: CookAction; uses?: StepIngredient[]; timer?: number; ahead?: PrepAhead; heat?: StepHeat; done?: string }
export interface CookGuide { recipeId: string; steps: CookStep[] }

const FRIDGE = (what: string, days: number): PrepAhead => ({ store: `Fridge, ${what}, up to ${days} ${days === 1 ? 'day' : 'days'}`, days });
const MINCE_GARLIC: Omit<CookStep, 'id'> = { title: 'Mince the garlic', action: 'mince', text: 'Peel the {garlic} and chop it very finely.', uses: [{ foodId: 'garlic' }], ahead: FRIDGE('covered', 2) };

const guides: Record<string, CookGuide> = {
  'honey-sriracha-chicken': { recipeId: 'honey-sriracha-chicken', steps: [
    { id: 'garlic', ...MINCE_GARLIC },
    { id: 'sauce', title: 'Whisk the sauce', action: 'whisk', text: 'Whisk the {honey}, {sriracha}, {coconut-aminos}, {lime-juice} and {garlic} together in a small bowl.',
      uses: [{ foodId: 'honey' }, { foodId: 'sriracha' }, { foodId: 'coconut-aminos' }, { foodId: 'lime-juice' }], ahead: FRIDGE('in a sealed jar', 3) },
    { id: 'asparagus', title: 'Trim the asparagus', action: 'trim', text: 'Snap or cut off the woody ends of the {asparagus}.', uses: [{ foodId: 'asparagus' }], ahead: FRIDGE('wrapped in a damp paper towel', 2) },
    { id: 'rice', title: 'Cook the rice', action: 'boil', text: 'Cook the {rice} following its package instructions, then keep it covered.', uses: [{ foodId: 'rice' }], timer: 15 },
    { id: 'chicken', title: 'Sear the chicken', action: 'sear', text: 'Heat the {olive-oil} in a skillet over medium heat. Cook the {chicken}, turning now and then, until the thickest part reaches 165°F / 74°C.',
      uses: [{ foodId: 'olive-oil' }, { foodId: 'chicken' }], timer: 12 },
    { id: 'greens', title: 'Cook the asparagus', action: 'saute', text: 'Move the chicken to one side and cook the {asparagus} in the same pan until just tender.', timer: 5 },
    { id: 'glaze', title: 'Glaze', action: 'simmer', text: 'Pour the sauce over the chicken and let it bubble until sticky and glossy.', timer: 2 },
    { id: 'serve', title: 'Serve', action: 'serve', text: 'Spoon the chicken and {asparagus} over the {rice}.' },
  ] },

  'chicken-souvlaki': { recipeId: 'chicken-souvlaki', steps: [
    { id: 'oven', title: 'Heat the oven', action: 'preheat', text: 'Heat the oven to 425°F / 220°C.' },
    { id: 'garlic', ...MINCE_GARLIC },
    { id: 'marinate', title: 'Marinate the chicken', action: 'marinate', text: 'Cut the {chicken} into bite-size pieces. Toss with most of the {olive-oil}, the {garlic}, the juice of half the {lemon} and the {dried-oregano}.',
      uses: [{ foodId: 'chicken' }, { foodId: 'olive-oil', part: 0.75 }, { foodId: 'lemon', part: 0.5 }, { foodId: 'dried-oregano' }], ahead: FRIDGE('covered, on the lowest shelf', 1) },
    { id: 'roast', title: 'Roast the chicken', action: 'roast', text: 'Spread the chicken on a baking sheet without crowding. Roast until the thickest piece reaches 165°F / 74°C.', timer: 22 },
    { id: 'veg', title: 'Chop the vegetables', action: 'dice', text: 'Dice the {cucumber}, {tomato} and {red-onion}.', uses: [{ foodId: 'cucumber' }, { foodId: 'tomato' }, { foodId: 'red-onion' }], ahead: FRIDGE('covered, tomato kept separate', 1) },
    { id: 'sauce', title: 'Make the yogurt sauce', action: 'mix', text: 'Stir the {yogurt} with the rest of the {lemon} juice and the remaining {olive-oil}.',
      uses: [{ foodId: 'yogurt' }, { foodId: 'lemon', part: 0.5 }, { foodId: 'olive-oil', part: 0.25 }], ahead: FRIDGE('covered', 3) },
    { id: 'pita', title: 'Warm the pita', action: 'warm', text: 'Warm the {pita} in a dry pan for about a minute on each side.', uses: [{ foodId: 'pita' }], timer: 2 },
    { id: 'serve', title: 'Fill and serve', action: 'assemble', text: 'Fill each {pita} with chicken, vegetables, yogurt sauce and crumbled {feta}.', uses: [{ foodId: 'feta' }] },
  ] },

  'tomato-lentil-ratatouille': { recipeId: 'tomato-lentil-ratatouille', steps: [
    { id: 'garlic', ...MINCE_GARLIC },
    { id: 'chop', title: 'Chop the vegetables', action: 'chop', text: 'Chop the {onion}, {eggplant}, {zucchini} and {bell-pepper} into bite-size pieces.',
      uses: [{ foodId: 'onion' }, { foodId: 'eggplant' }, { foodId: 'zucchini' }, { foodId: 'bell-pepper' }], ahead: FRIDGE('covered', 2) },
    { id: 'lentils', title: 'Drain the lentils', action: 'drain', text: 'Drain and rinse the {lentils}.', uses: [{ foodId: 'lentils' }] },
    { id: 'onion', title: 'Soften the onion', action: 'saute', text: 'Heat the {olive-oil} in a large pan over medium heat and cook the {onion} until soft.', uses: [{ foodId: 'olive-oil' }], timer: 5 },
    { id: 'veg', title: 'Add the vegetables', action: 'saute', text: 'Add the {garlic}, {eggplant}, {zucchini} and {bell-pepper}. Stir now and then as they soften.', timer: 8 },
    { id: 'simmer', title: 'Simmer', action: 'simmer', text: 'Stir in the {tomato}, {lentils} and {dried-thyme}. Simmer until the vegetables are tender and everything is hot.',
      uses: [{ foodId: 'tomato' }, { foodId: 'dried-thyme' }], timer: 12 },
    { id: 'finish', title: 'Finish with basil', action: 'season', text: 'Tear in the {basil}, taste, and season before serving.', uses: [{ foodId: 'basil' }] },
  ] },

  'tofu-piccata': { recipeId: 'tofu-piccata', steps: [
    { id: 'press', title: 'Press the tofu', action: 'drain', text: 'Drain the {tofu}, wrap it in a clean towel and press it under something heavy.', uses: [{ foodId: 'tofu' }], timer: 10, ahead: FRIDGE('wrapped', 2) },
    { id: 'cut', title: 'Slice the tofu and zucchini', action: 'slice', text: 'Cut the {tofu} into slabs and the {zucchini} into half-moons.', uses: [{ foodId: 'zucchini' }], ahead: FRIDGE('in separate containers', 2) },
    { id: 'garlic', ...MINCE_GARLIC },
    { id: 'pasta', title: 'Boil the spaghetti', action: 'boil', text: 'Cook the {spaghetti-dried} in well-salted boiling water. Save a mug of pasta water, then drain.', uses: [{ foodId: 'spaghetti-dried' }], timer: 10 },
    { id: 'tofu', title: 'Brown the tofu', action: 'sear', text: 'Heat most of the {olive-oil} in a skillet over medium heat. Brown the {tofu} on both sides.', uses: [{ foodId: 'olive-oil', part: 0.75 }], timer: 8 },
    { id: 'zucchini', title: 'Cook the zucchini', action: 'saute', text: 'Add the rest of the {olive-oil} and cook the {zucchini} until tender.', uses: [{ foodId: 'olive-oil', part: 0.25 }], timer: 4 },
    { id: 'sauce', title: 'Make the sauce', action: 'simmer', text: 'Add the {garlic}, {vegetable-stock}, the juice of the {lemon} and the {capers}. Let it bubble for a few minutes.',
      uses: [{ foodId: 'vegetable-stock' }, { foodId: 'lemon' }, { foodId: 'capers' }], timer: 3 },
    { id: 'finish', title: 'Finish and toss', action: 'toss', text: 'Stir in the {butter} and {parsley}, then toss with the {spaghetti-dried}. Loosen with pasta water if needed.',
      uses: [{ foodId: 'butter' }, { foodId: 'parsley' }] },
  ] },

  'spiced-chicken-feta-toasts': { recipeId: 'spiced-chicken-feta-toasts', steps: [
    { id: 'garlic', ...MINCE_GARLIC },
    { id: 'chop', title: 'Chop the tomato and parsley', action: 'chop', text: 'Chop the {tomato} and the {parsley}.', uses: [{ foodId: 'tomato' }, { foodId: 'parsley' }], ahead: FRIDGE('covered', 1) },
    { id: 'yogurt', title: 'Mix the lemon yogurt', action: 'mix', text: 'Stir the juice of the {lemon} into the {yogurt}.', uses: [{ foodId: 'yogurt' }, { foodId: 'lemon' }], ahead: FRIDGE('covered', 3) },
    { id: 'season', title: 'Season the chicken', action: 'season', text: 'Slice the {chicken} thinly and toss it with the {paprika} and {garlic}.', uses: [{ foodId: 'chicken' }, { foodId: 'paprika' }], ahead: FRIDGE('covered, on the lowest shelf', 1) },
    { id: 'cook', title: 'Cook the chicken', action: 'sear', text: 'Heat the {olive-oil} in a skillet over medium heat. Cook the chicken until the thickest piece reaches 165°F / 74°C.', uses: [{ foodId: 'olive-oil' }], timer: 9 },
    { id: 'toast', title: 'Toast the bread', action: 'toast', text: 'Toast the {bread} until golden.', uses: [{ foodId: 'bread' }], timer: 3 },
    { id: 'build', title: 'Build the toasts', action: 'assemble', text: 'Spread the toast with the lemon yogurt, then top with the chicken, {tomato}, crumbled {feta} and {parsley}. Serve straight away.', uses: [{ foodId: 'feta' }] },
  ] },
};

const stove = (level: 'low' | 'medium' | 'high'): StepHeat => ({ kind: 'stove', level });
/** Heat and "what done looks like", by `recipeId/stepId`. */
const extras: Record<string, Pick<CookStep, 'heat' | 'done'>> = {
  'honey-sriracha-chicken/garlic': { done: 'Very fine, no big pieces' },
  'honey-sriracha-chicken/rice': { heat: stove('low'), done: 'Tender, all the water absorbed' },
  'honey-sriracha-chicken/chicken': { heat: stove('medium'), done: '165°F / 74°C in the thickest part' },
  'honey-sriracha-chicken/greens': { heat: stove('medium'), done: 'Bright green and just tender' },
  'honey-sriracha-chicken/glaze': { heat: stove('medium'), done: 'Sticky and glossy' },
  'chicken-souvlaki/oven': { heat: { kind: 'oven', temp: '425°F / 220°C' } },
  'chicken-souvlaki/roast': { heat: { kind: 'oven', temp: '425°F / 220°C' }, done: '165°F / 74°C, golden at the edges' },
  'chicken-souvlaki/pita': { heat: stove('medium'), done: 'Warm and a little puffed' },
  'tomato-lentil-ratatouille/onion': { heat: stove('medium'), done: 'Soft and see-through' },
  'tomato-lentil-ratatouille/veg': { heat: stove('medium'), done: 'Starting to soften' },
  'tomato-lentil-ratatouille/simmer': { heat: stove('low'), done: 'Vegetables tender, everything hot' },
  'tofu-piccata/pasta': { heat: stove('high'), done: 'Tender with a little bite' },
  'tofu-piccata/tofu': { heat: stove('medium'), done: 'Golden on both sides' },
  'tofu-piccata/zucchini': { heat: stove('medium'), done: 'Tender with golden edges' },
  'tofu-piccata/sauce': { heat: stove('medium'), done: 'Bubbling and slightly thicker' },
  'spiced-chicken-feta-toasts/cook': { heat: stove('medium'), done: '165°F / 74°C in the thickest piece' },
  'spiced-chicken-feta-toasts/toast': { done: 'Golden and crisp' },
};
export const cookGuides: Record<string, CookGuide> = Object.fromEntries(Object.entries(guides).map(([id, g]) => [id,
  { ...g, steps: g.steps.map(step => ({ ...step, ...extras[`${id}/${step.id}`] })) }]));
