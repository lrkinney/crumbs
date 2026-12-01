export type Unit = 'g' | 'ml' | 'each';
export interface Ingredient { foodId: string; label: string; amount: number; unit: Unit; aisle: string; preparation?: string | null }
export interface Recipe {
  id: string; title: string; description: string; image: 'chicken' | 'souvlaki' | 'ratatouille' | 'tofu' | 'toasts' | null;
  baseServings: number; minutes: number; estimateMinor: number | null; tags: string[]; ingredients: Ingredient[]; steps: string[];
  nutrition: { calories: number | null; proteinG: number | null; carbohydrateG: number | null; fatG: number | null };
  scalingNotes: string[]; source: { url: string | null; notes: string };
}
/** An ingredient swapped for this meal only. `foodId` is set when the swap is a known food, so the pantry check can use it. */
export interface MealSwap { label: string; foodId?: string }
export type MealSlot = 'breakfast' | 'lunch' | 'dinner';
/** `slot` is the meal of the day; meals saved before slots existed count as dinner. */
export interface Meal { slot?: MealSlot; id: string; recipeId: string; date: string; servings: number; status: 'planned' | 'cooked'; portionFactor?: number; swaps?: Record<string, MealSwap> }
export interface PantryItem extends Ingredient { id: string; storage: 'fridge' | 'freezer' | 'cupboard'; useBy?: string }
export interface Household { name: string; size: number; budgetMinor: number; dietaryPreference: 'Any' | 'Vegetarian' | 'Vegan' | 'Pescatarian'; mealTarget?: number; portionSize?: 'Light' | 'Standard' | 'Hearty'; avoidedIngredients?: string[]; nutritionGoals?: string[]; nutritionTargets?: { calories?: number; protein?: number }; accountEmailDraft?: string; invitationEmailDraft?: string; inviteCode?: string; prepDay?: number; mealSlots?: MealSlot[] }
/** A store flyer's sales: ingredients with a percentage off, until a date. */
export interface Sales { store: string; validThrough: string; items: { foodId: string; label: string; percentOff: number }[] }
export interface AppData {
  schemaVersion: 1; onboardingComplete: boolean; household: Household;
  planStart?: string;
  /** This week's grocery sales, from a flyer. They lower the estimated cost of recipes that use those ingredients. */
  sales?: Sales;
  /** This week's prep day when it differs from the usual one, keyed by the week's Sunday. */
  prepOverrides?: Record<string, string>;
  /** Prep-ahead steps already done, keyed by the week's Sunday; each entry is "mealId:stepId". */
  prepDone?: Record<string, string[]>;
  meals: Meal[]; pantry: PantryItem[]; purchasedKeys: string[]; savedRecipeIds: string[];
}
export interface ShoppingItem extends Ingredient { key: string; purchased: boolean; requiredAmount?: number; purchase?: { kind: 'breast' | 'garlic'; count: number; size?: 'Medium' } }
export type Change = (data: AppData) => AppData;
