import { useSyncExternalStore } from 'react';
import type { MealSwap } from '../models/domain.ts';

/**
 * Ingredient swaps chosen on a recipe's pages before the recipe is in the plan, by recipe. Adding the recipe to the plan saves them with the meal
 * (and clears them here). Kept in memory only: leaving the app drops anything that was not added.
 */
let drafts: Record<string, Record<string, MealSwap>> = {};
const EMPTY: Record<string, MealSwap> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());

export function setDraftSwap(recipeId: string, foodId: string, swap: MealSwap | null) {
  const { [foodId]: _old, ...rest } = drafts[recipeId] ?? {};
  const next = swap ? { ...rest, [foodId]: swap } : rest;
  const { [recipeId]: _gone, ...others } = drafts;
  drafts = Object.keys(next).length ? { ...others, [recipeId]: next } : others;
  emit();
}
export function clearDraftSwaps(recipeId: string) { const { [recipeId]: _gone, ...others } = drafts; drafts = others; emit(); }
export const getDraftSwaps = (recipeId: string) => drafts[recipeId] ?? EMPTY;
export function useDraftSwaps(recipeId: string) {
  return useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => drafts[recipeId] ?? EMPTY, () => EMPTY);
}
