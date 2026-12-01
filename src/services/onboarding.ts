import type { AppData, Household, PantryItem } from '../models/domain.ts';

/** After sign-up (the welcome screen, then the email form if that was chosen): name, eating, goals, avoids, pantry, budget, and who is cooking (with the invite link). */
export const onboardingSteps = ['profile', 'dietary', 'goals', 'avoid', 'pantry', 'budget', 'portions'] as const;
export type OnboardingStep = 'welcome' | typeof onboardingSteps[number] | 'targets' | 'account' | 'review';
export const avoidanceGroups = [
  { title: 'Dairy & eggs', items: [['Milk', 'Milk and dairy'], ['Eggs', 'Egg ingredients']] },
  { title: 'Nuts & legumes', items: [['Peanuts', 'Peanut ingredients'], ['Tree nuts', 'Almonds, walnuts and other nuts'], ['Soy', 'Soy ingredients']] },
  { title: 'Grains & seafood', items: [['Wheat', 'Wheat and gluten preference'], ['Fish and shellfish', 'Fish, shrimp and other seafood']] },
] as const;
export const nutritionGoals = [['Balanced meals', 'A mix of foods through the week'], ['Higher protein', 'Prioritize protein in your meals'], ['More vegetables', 'Make room for more plant foods'], ['More variety', 'Explore different foods and cuisines']] as const;
export const pantryStarters: PantryItem[] = [
  { id: 'onboarding-rice', foodId: 'rice', label: 'Rice', amount: 454, unit: 'g', aisle: 'Cupboard', storage: 'cupboard' },
  { id: 'onboarding-eggs', foodId: 'eggs', label: 'Eggs', amount: 6, unit: 'each', aisle: 'Protein', storage: 'fridge' },
  { id: 'onboarding-chicken', foodId: 'chicken', label: 'Chicken breast', amount: 340, unit: 'g', aisle: 'Protein', storage: 'fridge' },
  { id: 'onboarding-spinach', foodId: 'spinach', label: 'Spinach', amount: 142, unit: 'g', aisle: 'Produce', storage: 'fridge' },
];
export interface OnboardingDraft {
  household: Household;
  pantry: PantryItem[];
}
export function nextOnboardingStep(step: OnboardingStep): OnboardingStep {
  if (step === 'welcome' || step === 'account') return 'profile';
  if (step === 'targets') return 'goals';
  const index = onboardingSteps.indexOf(step as typeof onboardingSteps[number]);
  return onboardingSteps[index + 1] ?? 'review';
}
export function onboardingProgress(step: OnboardingStep) {
  if (step === 'welcome' || step === 'account') return 0;
  if (step === 'targets') return 3;
  const index = onboardingSteps.indexOf(step as typeof onboardingSteps[number]);
  return index < 0 ? onboardingSteps.length : index + 1;
}
export const APP_URL = 'https://crumbs-phi-three.vercel.app';
/** A short random code for a household's invite link. */
export const newInviteCode = (random: () => number = Math.random) => Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(random() * 31)]).join('');
/** A personal link to share, like https://crumbs-phi-three.vercel.app/join/alex-7k2xq9. There is no server behind it yet. */
export function inviteLink(name: string, code: string) {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 20);
  return `${APP_URL}/join/${slug ? `${slug}-` : ''}${code}`;
}
export function commitOnboarding(data: AppData, draft: OnboardingDraft, complete: boolean): AppData {
  return { ...data, onboardingComplete: complete || data.onboardingComplete, household: { ...draft.household }, pantry: draft.pantry.map(item => ({ ...item })) };
}
