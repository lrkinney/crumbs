/**
 * Curated ingredient swaps, keyed by the ingredient being replaced. A swap with a `foodId` is a food in the catalog, so the pantry check
 * can look for it; one without is just a name. `note` says how to use it (amount or method) and is shown under the choice.
 * People can always type something else instead.
 */
export interface SwapOption { label: string; foodId?: string; note?: string }

export const swaps: Record<string, SwapOption[]> = {
  'coconut-aminos': [{ label: 'Soy sauce', foodId: 'soy-sauce', note: 'Use half as much; it’s saltier' }, { label: 'Tamari', note: 'Same amount, gluten-free' }],
  honey: [{ label: 'Brown sugar', foodId: 'brown-sugar', note: 'Same amount; stir until it dissolves' }, { label: 'Maple syrup', note: 'Same amount' }],
  sriracha: [{ label: 'Chili garlic sauce', note: 'Same amount' }, { label: 'Hot sauce', note: 'Start with half and taste' }],
  'lime-juice': [{ label: 'Lime', foodId: 'lime', note: 'About 2 limes for 30 ml' }, { label: 'Rice vinegar', foodId: 'rice-vinegar', note: 'Use half as much' }],
  chicken: [{ label: 'Firm tofu', foodId: 'tofu', note: 'Press it first; brown 3–4 min a side' }, { label: 'Chicken thighs', note: 'Cook until 165°F / 74°C' }],
  asparagus: [{ label: 'Green beans', foodId: 'green-beans', note: 'Cook a couple of minutes longer' }, { label: 'Broccoli', foodId: 'broccoli', note: 'Cut into small florets' }],
  rice: [{ label: 'Quinoa', note: 'Same amount; about 15 min' }, { label: 'Couscous', note: 'Same amount; just add boiling water' }],
  'olive-oil': [{ label: 'Vegetable oil', foodId: 'vegetable-oil', note: 'Same amount' }, { label: 'Butter', foodId: 'butter', note: 'Same amount; keep the heat medium' }],
  garlic: [{ label: 'Garlic powder', note: '¼ tsp for each clove' }],
  cucumber: [{ label: 'Bell pepper', foodId: 'bell-pepper', note: 'Diced the same way' }],
  tomato: [{ label: 'Cherry tomatoes', foodId: 'cherry-tomatoes', note: 'Halved' }, { label: 'Roasted red peppers', note: 'From a jar, drained' }],
  'red-onion': [{ label: 'Onion', foodId: 'onion', note: 'Slice it thinly' }, { label: 'Shallot', note: 'Use 2 for a medium onion' }],
  lemon: [{ label: 'Lime', foodId: 'lime', note: 'Same amount of juice' }, { label: 'Bottled lemon juice', note: '2 tbsp for each lemon' }],
  yogurt: [{ label: 'Sour cream', note: 'Same amount' }, { label: 'Labneh', note: 'Loosen with a splash of water' }],
  feta: [{ label: 'Halloumi', foodId: 'halloumi', note: 'Grill or fry it first' }, { label: 'Goat cheese', note: 'Crumbled' }],
  pita: [{ label: 'Bread', foodId: 'bread', note: 'Toast and serve open' }, { label: 'Tortillas', note: 'Warm and wrap' }],
  'dried-oregano': [{ label: 'Dried thyme', foodId: 'dried-thyme', note: 'Same amount' }, { label: 'Italian seasoning', note: 'Same amount' }],
  zucchini: [{ label: 'Eggplant', foodId: 'eggplant', note: 'Cook a few minutes longer' }, { label: 'Yellow squash', note: 'Same way' }],
  eggplant: [{ label: 'Zucchini', foodId: 'zucchini', note: 'Cooks a little faster' }, { label: 'Mushrooms', note: 'Quartered' }],
  'bell-pepper': [{ label: 'Zucchini', foodId: 'zucchini', note: 'Same size pieces' }, { label: 'Mushrooms', note: 'Quartered' }],
  onion: [{ label: 'Red onion', foodId: 'red-onion', note: 'Same amount' }, { label: 'Leek', note: 'White part, sliced and rinsed' }],
  basil: [{ label: 'Parsley', foodId: 'parsley', note: 'Same amount' }, { label: 'Spinach', foodId: 'spinach', note: 'Stir in until wilted' }],
  lentils: [{ label: 'Chickpeas', note: 'Canned, drained' }, { label: 'White beans', note: 'Canned, drained' }],
  'dried-thyme': [{ label: 'Dried oregano', foodId: 'dried-oregano', note: 'Same amount' }, { label: 'Herbes de Provence', note: 'Same amount' }],
  tofu: [{ label: 'Tempeh', note: 'Steam 10 min first' }],
  'vegetable-stock': [{ label: 'Chicken stock', note: 'Same amount' }, { label: 'Water and a pinch of salt', note: 'Same amount' }],
  parsley: [{ label: 'Basil', foodId: 'basil', note: 'Same amount' }, { label: 'Cilantro', note: 'Same amount' }],
  butter: [{ label: 'Olive oil', foodId: 'olive-oil', note: 'Same amount' }],
  'spaghetti-dried': [{ label: 'Linguine', note: 'Same amount and time' }, { label: 'Whole-wheat spaghetti', note: 'A minute or two longer' }],
  capers: [{ label: 'Green olives', note: 'Chopped' }],
  bread: [{ label: 'Pita', foodId: 'pita', note: 'Toasted' }, { label: 'Sourdough', note: 'Thick slices, toasted' }],
  paprika: [{ label: 'Smoked paprika', foodId: 'smoked-paprika', note: 'Same amount, smokier' }, { label: 'Chili powder', note: 'Use half as much' }],
};
