/**
 * Which foods each "ingredients to avoid" choice in onboarding covers, by foodId. Anything someone types in themselves is matched by name instead.
 * Where a product usually contains more than one allergen (soy sauce has soy and wheat, pesto has nut and cheese) it is listed under each.
 */
export const allergenFoods: Record<string, string[]> = {
  Milk: ['butter', 'salted-butter', 'unsalted-butter', 'creme-fraiche', 'reduced-fat-creme-fraiche', 'feta', 'garlic-herb-cream-cheese', 'yogurt', 'halloumi', 'parmesan', 'pecorino', 'vegetarian-hard-cheese', 'vegetarian-mozzarella', 'vegetarian-green-pesto', 'vegetarian-red-pesto'],
  Eggs: ['eggs', 'egg-noodles-dried', 'egg-noodles-ready-cooked'],
  Peanuts: ['roasted-peanuts', 'salted-peanuts', 'panang-curry-paste'],
  'Tree nuts': ['flaked-almonds', 'pine-nuts', 'vegetarian-green-pesto'],
  Soy: ['soy-sauce', 'light-soy-sauce', 'low-sodium-soy-sauce', 'tofu', 'tofu-extra-firm', 'edamame-shelled'],
  Wheat: ['plain-flour', 'bread', 'sourdough-bread', 'pita', 'wholemeal-tortillas', 'spaghetti-dried', 'wholemeal-spaghetti-dried', 'penne-dried', 'couscous-dried', 'gnocchi', 'egg-noodles-dried', 'egg-noodles-ready-cooked',
    'udon-noodles-ready-cooked', 'soba-noodles-dried', 'soy-sauce', 'light-soy-sauce', 'low-sodium-soy-sauce'],
  'Fish and shellfish': ['basa-fillet', 'salmon-fillet', 'prawns-raw-peeled', 'fish-sauce', 'oyster-sauce', 'dashi-stock'],
};
