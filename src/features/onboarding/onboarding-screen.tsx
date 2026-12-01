import { useEffect, useState } from 'react';
import { BackHandler, Platform, Share, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Field, IconButton, Row, Screen, Stack, Stepper, Text } from '@/components/ui';
import { ChoiceCard } from '@/components/choice-card';
import { SettingsList, SettingsRow } from '@/components/app-screen';
import { PlateOrbit } from '@/components/plate-orbit';
import { photoPlates } from '@/features/recipes/recipe-card';
import { ingredientCatalog } from '@/fixtures/recipes';
import { useApp } from '@/state/app-state';
import type { Household, PantryItem } from '@/models/domain';
import { QuantityInput } from '@/components/quantity-input';
import { PantryQuantity, PantryRow } from '@/features/onboarding/pantry-row';
import { money } from '@/services/planning';
import { avoidanceGroups, commitOnboarding, inviteLink, newInviteCode, nextOnboardingStep, nutritionGoals, onboardingProgress, pantryStarters, type OnboardingStep } from '@/services/onboarding';
import { ingredientQuantity, inputUnits, toStoredQuantity, type InputUnit } from '@/services/quantities';
import { colors, radius, space, token } from '@/theme';
import { FoodAutocompleteField } from '@/components/food-autocomplete-field';
import { pantrySuggestions } from '@/services/pantry-suggestions';

const copy: Record<Exclude<OnboardingStep, 'welcome'>, { title: string; description: string; primary: string; secondary?: string }> = {
  profile: { title: 'What should we\ncall you?', description: '', primary: 'Continue' },
  avoid: { title: 'Any ingredients\nto avoid?', description: 'Select any that apply, or continue with none.', primary: 'Save and continue', secondary: 'No allergies or restrictions' },
  dietary: { title: 'How do you\nlike to eat?', description: 'Choose one eating preference.', primary: 'Continue', secondary: 'Skip preferences' },
  goals: { title: 'What matters\non your plate?', description: 'Choose any goals that fit your routine.', primary: 'Continue', secondary: 'Skip for now' },
  targets: { title: 'Your own\nnutrition targets.', description: 'Add targets you already use. Both fields are optional.', primary: 'Save targets', secondary: 'Leave targets blank' },
  pantry: { title: 'What’s already\nin your kitchen?', description: 'Start with a few items. We’ll use them to reduce repeat buys.', primary: 'Save pantry and continue', secondary: 'Add pantry items later' },
  budget: { title: 'What’s your\nweekly budget?', description: 'Set a grocery budget for everyone in this plan.', primary: 'Save budget', secondary: 'Set a budget later' },
  portions: { title: 'Who are you\ncooking for?', description: 'We’ll scale ingredients to your household and appetite.', primary: 'Save portions', secondary: 'Use default portions' },
  review: { title: 'Your kitchen,\nyour way.', description: 'Review your setup. Tap a row to make a change.', primary: 'Finish setup' },
  account: { title: 'Create your\naccount.', description: '', primary: 'Continue' },
};
/** There is no Google sign-in behind this yet: the button fills in this first name as if it came from the account. */
const simulatedGoogleAccount = { firstName: 'Brian' };
const toggle = (items: string[], value: string) => items.includes(value) ? items.filter(item => item !== value) : [...items, value];
const emailValid = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
function initialStep(editing?: string): OnboardingStep {
  if (editing === 'dietary' || editing === 'budget' || editing === 'portions' || editing === 'avoid' || editing === 'goals' || editing === 'pantry') return editing;
  return editing ? 'profile' : 'welcome';
}

export function OnboardingScreen({ editing }: { editing?: string }) {
  const { data, change, busy, error: saveError } = useApp();
  const [step, setStep] = useState<OnboardingStep>(() => initialStep(editing));
  const [history, setHistory] = useState<OnboardingStep[]>([]);
  const [reviewEditing, setReviewEditing] = useState(false);
  const [name, setName] = useState(editing || data.onboardingComplete ? data.household.name : '');
  const [size, setSize] = useState(data.household.size);
  // A fresh setup starts with nothing picked; editing later starts from what was saved.
  const returning = !!editing || data.onboardingComplete;
  const [budget, setBudget] = useState(returning ? String(data.household.budgetMinor / 100) : '');
  const [preference, setPreference] = useState<Household['dietaryPreference']>(data.household.dietaryPreference);
  const [portion, setPortion] = useState<NonNullable<Household['portionSize']>>(data.household.portionSize ?? 'Standard');
  const [avoided, setAvoided] = useState(data.household.avoidedIngredients ?? []);
  const [otherAvoided, setOtherAvoided] = useState('');
  const [goals, setGoals] = useState(data.household.nutritionGoals ?? []);
  const [calories, setCalories] = useState(String(data.household.nutritionTargets?.calories ?? ''));
  const [protein, setProtein] = useState(String(data.household.nutritionTargets?.protein ?? ''));
  const [pantry, setPantry] = useState(returning ? data.pantry : []);
  const [food, setFood] = useState('');
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<InputUnit>('each');
  const [shownUnit, setShownUnit] = useState<Record<string, InputUnit>>({});
  const [accountEmail, setAccountEmail] = useState(data.household.accountEmailDraft ?? '');
  const [accountDraft, setAccountDraft] = useState(data.household.accountEmailDraft);
  const [inviteCode] = useState(() => data.household.inviteCode ?? newInviteCode());
  const [copied, setCopied] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const allAvoided = [...new Set([...avoided, ...otherAvoided.split(',').map(s => s.trim()).filter(Boolean)])];
  function go(target: OnboardingStep) { setError(''); setHistory(h => [...h, step]); setStep(target); }
  function back() {
    setError('');
    if (step === 'account') setPassword('');
    if (editing && step !== 'targets') { if (router.canGoBack()) router.back(); else router.replace('/household'); return; }
    if (history.length) { setStep(history[history.length - 1]); setHistory(h => h.slice(0, -1)); }
    if (reviewEditing && history[history.length - 1] === 'review') setReviewEditing(false);
  }
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'welcome') return false;
      back(); return true;
    });
    return () => subscription.remove();
  });
  function validate() {
    if ((step === 'profile' || step === 'review') && (!name.trim() || name.trim().length > 60)) return 'Add a name with up to 60 characters.';
    if ((step === 'budget' || (step === 'review' && budget.trim())) && (!Number.isFinite(Number(budget)) || Number(budget) < .01 || Number(budget) > 10000)) return 'Enter a weekly budget between $0.01 and $10,000.';
    if ((step === 'targets' || step === 'review') && [calories, protein].some(s => s.trim() && (!Number.isFinite(Number(s)) || Number(s) <= 0))) return 'Use positive numbers for your targets, or leave them blank.';
    if ((step === 'avoid' || step === 'review') && allAvoided.some(s => s.length > 100)) return 'Keep each ingredient name under 100 characters.';
    if (step === 'account' && !emailValid(accountEmail.trim())) return 'Enter a valid email address.';
    if (step === 'account' && password.length < 8) return 'Use at least 8 characters for your password.';
    if (step === 'pantry' && food.trim()) return 'Tap Add to save this food, or clear the food field to continue.';
    return '';
  }
  async function save(complete: boolean) {
    const message = validate(); if (message) { setError(message); return; }
    const household: Household = { ...data.household, name: name.trim() || data.household.name, size, budgetMinor: budget.trim() ? Math.round(Number(budget) * 100) : data.household.budgetMinor, dietaryPreference: preference, portionSize: portion,
      avoidedIngredients: allAvoided, nutritionGoals: goals,
      nutritionTargets: { ...(calories.trim() ? { calories: Number(calories) } : {}), ...(protein.trim() ? { protein: Number(protein) } : {}) },
      accountEmailDraft: accountDraft, inviteCode };
    if (await change(d => commitOnboarding(d, { household, pantry }, complete))) router.replace(editing ? '/household' : '/');
  }
  function advance(skip = false) {
    if (busy) return;
    if (!skip) { const message = validate(); if (message) { setError(message); return; } }
    if (step === 'review') { void save(true); return; }
    if (skip) {
      if (step === 'avoid') { setAvoided([]); setOtherAvoided(''); }
      if (step === 'dietary') setPreference('Any');
      if (step === 'goals') setGoals([]);
      if (step === 'targets') { setCalories(''); setProtein(''); }
      if (step === 'pantry') { setPantry(returning ? data.pantry : []); setFood(''); }
      if (step === 'budget') setBudget(returning ? String(data.household.budgetMinor / 100) : '');
      if (step === 'portions') { setSize(data.household.size); setPortion(data.household.portionSize ?? 'Standard'); }
    }
    if (step === 'targets') { back(); return; }
    if (editing) { void save(false); return; }
    if (reviewEditing && step !== 'account') { setReviewEditing(false); go('review'); return; }
    if (step === 'account') { setAccountDraft(accountEmail.trim()); setPassword(''); }
    go(nextOnboardingStep(step));
  }
  async function copyInvite() {
    const link = inviteLink(name, inviteCode);
    try {
      if (Platform.OS === 'web') {
        try { await navigator.clipboard.writeText(link); } catch {
          // Older browsers and some embedded views block the clipboard API; fall back to copying from a hidden field.
          const field = document.createElement('textarea'); field.value = link; field.style.position = 'fixed'; field.style.opacity = '0';
          document.body.appendChild(field); field.select(); const ok = document.execCommand('copy'); document.body.removeChild(field);
          if (!ok) throw new Error('copy failed');
        }
      } else await Share.share({ message: link });
      setCopied(true); setTimeout(() => setCopied(false), 2200);
    } catch { setError('Couldn’t copy the link. Press and hold it to copy it yourself.'); }
  }
  function edit(target: OnboardingStep) { setReviewEditing(true); go(target); }
  function addFood() {
    if (!food.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) { setError('Add a food name and a positive amount.'); return; }
    const known = pantrySuggestions.find(i => [i.label.toLowerCase(), i.foodId].includes(food.trim().toLowerCase()));
    const foodId = known?.foodId ?? food.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const measured = toStoredQuantity(Number(amount), unit);
    const existing = pantry.find(i => i.foodId === foodId && i.unit === measured.unit);
    setPantry(items => existing ? items.map(i => i.id === existing.id ? { ...i, amount: i.amount + measured.amount } : i) : [...items, { id: `onboarding-${Date.now()}`, foodId, label: food.trim(), ...measured, aisle: known?.aisle ?? 'Other', storage: 'cupboard' }]);
    setFood(''); setAmount('1'); setError('');
  }
  /** Change an item's amount (and the unit it's shown in) from its quantity control. */
  function changeQuantity(item: PantryItem, value: number, next: InputUnit) {
    setShownUnit(units => ({ ...units, [item.id]: next }));
    setPantry(items => items.map(p => p.id === item.id ? { ...p, ...toStoredQuantity(value, next) } : p));
  }
  const footerStyle = { paddingTop: 0, paddingBottom: space.lg, gap: 0 };
  const ghostStyle = { minHeight: token('foundation.space.48') - space.xxs };
  if (step === 'welcome') return <Screen contentStyle={{ paddingTop: token('foundation.space.40') }}>
    <PlateOrbit images={photoPlates} />
    <Stack gap={space.xs}><Text role="display" accessibilityRole="header">Good food.{'\n'}Fewer crumbs.</Text><Text muted>Spend less, save time and make the most of what’s already in your kitchen.</Text></Stack>
    <Stack gap={space.sm}>
      <Button label="Continue with Google" onPress={() => { setName(simulatedGoogleAccount.firstName); go('profile'); }} />
      <Button label="Sign up with email" variant="secondary" onPress={() => go('account')} />
      <Button label="Skip for now" variant="ghost" style={ghostStyle} busy={busy} onPress={() => void save(true)} />
    </Stack>
    {saveError ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{saveError}</Text> : null}
  </Screen>;
  const current = copy[step];
  const progress = onboardingProgress(step);
  return <Screen key={step} contentStyle={{ paddingTop: token('foundation.space.28') }} footerContentStyle={footerStyle}
    footer={<><Button label={editing && step !== 'targets' ? 'Save changes' : reviewEditing && !['review', 'targets', 'account'].includes(step) ? 'Save and review' : current.primary} busy={busy} onPress={() => advance()} />{current.secondary && !editing && !reviewEditing ? <Button label={current.secondary} variant="ghost" style={ghostStyle} disabled={busy} onPress={() => advance(true)} /> : null}</>}>
    <Stack gap={space.sm}><Row style={{ justifyContent: 'space-between' }}><IconButton name="back" label="Go back" disabled={busy} onPress={back} /><Text role="small" muted>{editing ? 'Your kitchen' : progress ? `${progress} of 7` : ''}</Text></Row>
      <View accessibilityRole="progressbar" accessibilityLabel="Your kitchen setup" accessibilityValue={{ min: 0, max: 7, now: progress }} style={{ flexDirection: 'row', gap: space.xxs }}>{Array.from({ length: 7 }, (_, i) => <View key={i} style={{ height: space.xxs, flex: 1, borderRadius: token('foundation.radius.2'), backgroundColor: i < progress ? colors.brand : colors.border }} />)}</View>
    </Stack>
    <Stack gap={space.xs}><Text role="display" accessibilityRole="header">{current.title}</Text>{current.description ? <Text muted>{current.description}</Text> : null}</Stack>
    {step === 'profile' ? <Field label="Your name" value={name} onChangeText={setName} maxLength={60} autoComplete="given-name" /> : null}
    {step === 'avoid' ? <Stack gap={space.md}>{avoidanceGroups.map(group => <Stack key={group.title} gap={space.sm}><Text role="label">{group.title}</Text>{group.items.map(([title, description]) => <ChoiceCard key={title} multiple title={title} description={description} selected={avoided.includes(title)} onPress={() => setAvoided(items => toggle(items, title))} />)}</Stack>)}
      {avoided.filter(value => !avoidanceGroups.some(group => group.items.some(([title]) => title === value))).map(value => <ChoiceCard key={value} multiple title={value} selected onPress={() => setAvoided(items => toggle(items, value))} />)}
      <FoodAutocompleteField label="Another ingredient to avoid" value={otherAvoided} onChangeText={setOtherAvoided} placeholder="Type an ingredient to avoid"
        suggestions={pantrySuggestions.filter(item => !avoided.includes(item.label))}
        onSelect={item => { setAvoided(items => items.includes(item.label) ? items : [...items, item.label]); setOtherAvoided(''); }}
        onSubmit={value => { const name = value.trim(); if (name) { setAvoided(items => items.includes(name) ? items : [...items, name]); setOtherAvoided(''); } }} />
    </Stack> : null}
    {step === 'dietary' ? <Stack gap={space.sm}>{([
      ['Any', 'No preference', 'Keep all recipe options open'], ['Vegetarian', 'Vegetarian', 'No meat or fish'], ['Vegan', 'Vegan', 'Plant based recipes'], ['Pescatarian', 'Pescatarian', 'Fish and plant based recipes'],
    ] as const).map(([value, title, help]) => <ChoiceCard key={value} title={title} description={help} selected={preference === value} onPress={() => setPreference(value)} />)}</Stack> : null}
    {step === 'goals' ? <Stack gap={space.sm}>{nutritionGoals.map(([title, description]) => <ChoiceCard key={title} multiple title={title} description={description} selected={goals.includes(title)} onPress={() => setGoals(items => toggle(items, title))} />)}<Button label="Set optional nutrition targets" variant="ghost" onPress={() => go('targets')} />{calories || protein ? <Text muted>{[calories && `${calories} kcal`, protein && `${protein} g protein`].filter(Boolean).join(' · ')} per day</Text> : null}</Stack> : null}
    {step === 'targets' ? <Stack><Field label="Daily calories (kcal)" value={calories} onChangeText={setCalories} keyboardType="decimal-pad" /><Field label="Daily protein (g)" value={protein} onChangeText={setProtein} keyboardType="decimal-pad" /><Text muted>You can browse recipes without setting targets.</Text></Stack> : null}
    {step === 'pantry' ? <Stack gap={space.md}>
      <Stack gap={space.sm}>
        {pantryStarters.map(item => {
          const selected = pantry.find(p => p.foodId === item.foodId);
          return <PantryRow key={item.foodId} title={item.foodId === 'chicken' ? 'Chicken' : item.label} detail={selected ? selected.storage : `${ingredientQuantity(item, 'pantry')} · ${item.storage}`} selected={!!selected}
            onToggle={() => setPantry(items => selected ? items.filter(p => p.foodId !== item.foodId) : [...items, { ...item }])}
            quantity={selected ? <PantryQuantity item={selected} unit={shownUnit[selected.id]} onChange={changeQuantity} /> : undefined} />;
        })}
        {pantry.filter(item => !pantryStarters.some(p => p.foodId === item.foodId)).map(item => <PantryRow key={item.id} title={item.label} detail={item.storage} selected
          onToggle={() => setPantry(items => items.filter(p => p.id !== item.id))} quantity={<PantryQuantity item={item} unit={shownUnit[item.id]} onChange={changeQuantity} />} />)}
      </Stack>
      <Stack gap={space.sm} style={{ backgroundColor: colors.subtle, borderRadius: radius.card, padding: space.md }}>
        <FoodAutocompleteField label="Add another food" value={food} onChangeText={value => { setFood(value); const known = pantrySuggestions.find(i => i.label.toLowerCase() === value.trim().toLowerCase()); setUnit(known ? inputUnits(known)[0] : 'each'); }} suggestions={pantrySuggestions} onSelect={item => {
          setFood(item.label);
          const known = pantrySuggestions.find(i => i.foodId === item.foodId);
          if (known) setUnit(inputUnits(known)[0]);
        }} placeholder="Type any food or ingredient" />
        <QuantityInput label="Amount" value={Number(amount) > 0 ? Number(amount) : 1} unit={unit} units={inputUnits(ingredientCatalog.find(i => [i.label.toLowerCase(), i.foodId].includes(food.trim().toLowerCase())))} onChange={(value, next) => { setAmount(String(value)); setUnit(next); }} />
        <Button label="Add food" onPress={addFood} disabled={!food.trim()} />
        <Text role="small" muted>New foods go in your cupboard. You can change where they’re stored in Pantry.</Text>
      </Stack>
    </Stack> : null}
    {step === 'account' ? <Stack gap={space.md}><Field label="Email address" value={accountEmail} onChangeText={setAccountEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" /><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" /></Stack> : null}
    {step === 'budget' ? <Stack gap={space.sm}>{[[50, 'Keep grocery costs low'], [75, 'A little more flexibility'], [100, 'More room for your household']].map(([value, help]) => <ChoiceCard key={value} title={`$${value} / week`} description={String(help)} selected={Number(budget) === value} onPress={() => setBudget(String(value))} />)}<Field label="Or enter a weekly amount ($)" value={budget} onChangeText={setBudget} keyboardType="decimal-pad" /><Text muted>Recipe prices are estimates. Your budget can be changed anytime.</Text></Stack> : null}
    {step === 'portions' ? <Stack gap={space.lg}><Stepper bare label="People per meal" value={size} onChange={setSize} />
      <Stack gap={space.sm}><Text role="label">Usual portion size</Text>{([['Light', 'Smaller servings'], ['Standard', 'Regular servings'], ['Hearty', 'Larger servings']] as const).map(([value, help]) => <ChoiceCard key={value} title={value} description={help} selected={portion === value} onPress={() => setPortion(value)} />)}</Stack>
      <Stack gap={space.sm}><Stack gap={space.xxs}><Text role="label">Cooking with someone?</Text><Text muted>Send this link to a partner, roommate or family member. Once they join, you’ll share one meal plan, one pantry and one grocery list, so nobody buys the same thing twice.</Text></Stack>
        <View style={{ borderRadius: radius.control, borderWidth: token('semantic.border.default'), borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: space.md, paddingVertical: space.sm }}>
          <Text role="small" selectable numberOfLines={1} accessibilityLabel="Your invite link">{inviteLink(name, inviteCode)}</Text>
        </View>
        <Button label={copied ? 'Link copied' : 'Copy invite link'} variant="secondary" onPress={() => void copyInvite()} />
      </Stack>
    </Stack> : null}
    {step === 'review' ? <SettingsList><SettingsRow title="Name" value={name} onPress={() => edit('profile')} /><SettingsRow title="Diet" value={preference === 'Any' ? 'No preference' : preference} onPress={() => edit('dietary')} /><SettingsRow title="Goals" value={goals.join(', ') || 'No goals selected'} onPress={() => edit('goals')} /><SettingsRow title="Nutrition targets" value={[calories && `${calories} kcal`, protein && `${protein} g protein`].filter(Boolean).join(' · ') || 'Not set'} onPress={() => edit('targets')} /><SettingsRow title="Ingredients to avoid" value={allAvoided.join(', ') || 'None selected'} onPress={() => edit('avoid')} /><SettingsRow title="Pantry" value={`${pantry.length} ${pantry.length === 1 ? 'item' : 'items'} added`} onPress={() => edit('pantry')} /><SettingsRow title="Budget" value={money(budget.trim() ? Number(budget) * 100 : data.household.budgetMinor)} onPress={() => edit('budget')} /><SettingsRow title="Portions" value={`${size} ${size === 1 ? 'person' : 'people'} · ${portion}`} onPress={() => edit('portions')} /></SettingsList> : null}
    {error || saveError ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error || saveError}</Text> : null}
  </Screen>;
}
