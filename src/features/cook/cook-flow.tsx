import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, TextInput, View, type ViewInstance, type ViewStyle } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppScreen } from '@/components/app-screen';
import { FoodImage } from '@/components/food-image';
import { stepPhotos } from '@/features/cook/step-photos.generated';
import { Celebration } from '@/features/cook/celebration';
import { StepVisual, Tag, layoutOf, stepTags } from '@/features/cook/step-visual';
import { Button, Dialog, Icon, IconButton, Row, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { warningText } from '@/components/budget-dock';
import type { CookStep } from '@/fixtures/cook-guides';
import { findRecipe } from '@/fixtures/recipes';
import { recipePresentation } from '@/fixtures/recipe-presentation';
import { swaps } from '@/fixtures/swaps';
import type { Meal, Recipe, Unit } from '@/models/domain';
import { useApp } from '@/state/app-state';
import { finishMeal, guideFor, isPrepped, missingFor, stepText, stepUses, swapIngredient, usedUp } from '@/services/cooking';
import { ingredientQuantity } from '@/services/quantities';
import { colors, radius, space, token, typography } from '@/theme';
import { layout } from '@/theme/layout';

const qty = (n: { foodId: string; label: string; amount: number; unit: Unit }) => ingredientQuantity({ foodId: n.foodId, label: n.label, amount: n.amount, unit: n.unit, aisle: '' });
const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const webPanY = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none' } : {}) as ViewStyle;
const webNone = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : {}) as ViewStyle;

/** Cook a planned meal: check the pantry, then one action per step, then confirm what was used. */
export function CookFlow() {
  const { mealId } = useLocalSearchParams<{ mealId: string }>();
  const { data } = useApp();
  const meal = data.meals.find(m => m.id === mealId);
  const recipe = meal ? findRecipe(meal.recipeId) : undefined;
  const [stage, setStage] = useState<'check' | 'steps' | 'celebrate' | 'finish'>(() => meal && missingFor(data, meal).length ? 'check' : 'steps');
  const [swapFor, setSwapFor] = useState<string | null>(null);
  if (!meal || !recipe) return <AppScreen title="Meal unavailable"><Button label="Back to Cook" onPress={() => router.replace('/cook')} /></AppScreen>;
  if (meal.status === 'cooked') return <AppScreen title="Cooked" subtitle="Good food. Fewer crumbs."><Text muted>{recipePresentation[recipe.id]?.title ?? recipe.title} is marked as cooked.</Text><Button label="Back to Cook" onPress={() => router.replace('/cook')} /></AppScreen>;
  const swapSheet = <SwapSheet meal={meal} recipe={recipe} foodId={swapFor} onClose={() => setSwapFor(null)} />;
  if (stage === 'check') return <><MissingCheck meal={meal} recipe={recipe} onSwap={setSwapFor} onProceed={() => setStage('steps')} />{swapSheet}</>;
  if (stage === 'celebrate') return <Celebration meal={meal} recipe={recipe} onContinue={() => setStage('finish')} />;
  if (stage === 'finish') return <FinishSummary meal={meal} recipe={recipe} onBack={() => setStage('steps')} />;
  return <><Steps meal={meal} recipe={recipe} onSwap={setSwapFor} onFinish={() => setStage('celebrate')} />{swapSheet}</>;
}

/** Before starting: which ingredients the pantry is short of, with a way back, a way on, and swaps. */
function MissingCheck({ meal, recipe, onSwap, onProceed }: { meal: Meal; recipe: Recipe; onSwap: (foodId: string) => void; onProceed: () => void }) {
  const { data } = useApp();
  const missing = missingFor(data, meal);
  const title = recipePresentation[recipe.id]?.title ?? recipe.title;
  return <AppScreen title={missing.length ? 'Before you start' : 'Ready when you are'} subtitle={missing.length ? `Your pantry is short of ${missing.length} ${missing.length === 1 ? 'thing' : 'things'} for ${title} (${meal.servings} ${meal.servings === 1 ? 'serving' : 'servings'}).` : 'Everything you need is in your pantry.'}
    footer={<Row style={{ gap: space.md }}>
      <Button label="Go back" variant="secondary" style={{ flex: 1 }} onPress={() => router.canGoBack() ? router.back() : router.replace('/cook')} />
      <Button label={missing.length ? 'Proceed anyway' : 'Start cooking'} style={{ flex: 1 }} onPress={onProceed} />
    </Row>}>
    <Stack gap={0}>{missing.map((m, i) => <Row key={m.foodId} style={{ gap: space.sm, paddingVertical: space.sm, borderBottomWidth: i === missing.length - 1 ? 0 : token('semantic.border.default'), borderBottomColor: colors.border }}>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="body-strong">{m.label}</Text>
        {m.swapped ? <Text role="caption" muted>instead of {m.original.toLowerCase()}</Text> : null}
        <Text role="small" style={{ color: warningText }}>Need {qty(m)} · have {m.have > 0 ? qty({ ...m, amount: m.have }) : 'none'}</Text>
      </Stack>
      <Pressable accessibilityRole="button" accessibilityLabel={`Swap ${m.label}`} hitSlop={space.xs} onPress={() => onSwap(m.foodId)}><Text role="label" style={{ color: colors.brand }}>Swap</Text></Pressable>
    </Row>)}</Stack>
    {missing.length ? <Text role="small" muted>Salt, pepper, water and cooking oil are assumed to be in your kitchen.</Text> : null}
  </AppScreen>;
}

interface Timer { left: number; endsAt?: number; done?: boolean }
/** Tap-to-start timers that keep running while you move between steps. */
function useTimers() {
  const [timers, setTimers] = useState<Record<string, Timer>>({});
  const [, tick] = useState(0);
  const [finished, setFinished] = useState<string | null>(null);
  const running = Object.values(timers).some(t => t.endsAt);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      tick(n => n + 1);
      setTimers(current => {
        let changed = false;
        const next = { ...current };
        for (const [key, t] of Object.entries(current)) if (t.endsAt && t.endsAt <= Date.now()) { next[key] = { left: 0, done: true }; changed = true; setFinished(key); }
        return changed ? next : current;
      });
    }, 500);
    return () => clearInterval(id);
  }, [running]);
  const left = (key: string) => { const t = timers[key]; return t ? (t.endsAt ? t.endsAt - Date.now() : t.left) : undefined; };
  return {
    timers, left, finished, clearFinished: () => setFinished(null),
    start: (key: string, minutes: number) => setTimers(t => ({ ...t, [key]: { left: 0, endsAt: Date.now() + (t[key] && !t[key].done && t[key].left > 0 ? t[key].left : minutes * 60000) } })),
    pause: (key: string) => setTimers(t => ({ ...t, [key]: { left: Math.max(0, (t[key]?.endsAt ?? Date.now()) - Date.now()) } })),
    reset: (key: string) => setTimers(t => { const { [key]: _gone, ...rest } = t; return rest; }),
  };
}

function Steps({ meal, recipe, onSwap, onFinish }: { meal: Meal; recipe: Recipe; onSwap: (foodId: string) => void; onFinish: () => void }) {
  const { data } = useApp();
  const guide = guideFor(recipe);
  const steps = guide.steps;
  const [index, setIndex] = useState(0);
  const timers = useTimers();
  const title = recipePresentation[recipe.id]?.title ?? recipe.title;
  const prepped = steps.map(s => isPrepped(data, meal, s.id));
  const go = (i: number) => setIndex(Math.max(0, Math.min(steps.length - 1, i)));
  const runningKey = Object.keys(timers.timers).find(k => timers.timers[k].endsAt);
  const finishedStep = timers.finished ? steps.find(s => s.id === timers.finished) : undefined;

  return <View style={{ flex: 1, backgroundColor: colors.canvas }}>
    <SafeAreaView edges={['top', 'left', 'right']} style={{ backgroundColor: colors.canvas, boxShadow: [{ offsetX: 0, offsetY: 1, blurRadius: 12, color: 'rgba(0,0,0,0.08)' }], zIndex: 2 }}>
      <View style={{ width: '100%', maxWidth: layout.canvasWidth, alignSelf: 'center', paddingHorizontal: space.gutter, paddingTop: space.xs, paddingBottom: space.sm, gap: space.xs }}>
        <Row style={{ gap: space.sm }}>
          <IconButton name="back" label="Leave cooking" compact onPress={() => router.canGoBack() ? router.back() : router.replace('/cook')} />
          <Text role="body-strong" numberOfLines={1} style={{ flex: 1 }}>{title}</Text>
          {runningKey ? <Pressable accessibilityRole="button" accessibilityLabel={`Timer ${clock(timers.left(runningKey) ?? 0)}, go to its step`} onPress={() => go(steps.findIndex(s => s.id === runningKey))}
            style={{ backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: space.xxs }}>
            <Text role="label-small" style={{ color: colors.onBrand, fontVariant: ['tabular-nums'] }}>⏱ {clock(timers.left(runningKey) ?? 0)}</Text>
          </Pressable> : null}
        </Row>
        <StepBar count={steps.length} index={index} prepped={prepped} onChange={go} />
        <Text role="caption" muted accessibilityLiveRegion="polite">Step {index + 1} of {steps.length} · {steps[index].title}</Text>
      </View>
    </SafeAreaView>
    {finishedStep ? <Pressable accessibilityRole="alert" onPress={() => { go(steps.findIndex(s => s.id === finishedStep.id)); timers.clearFinished(); }}
      style={{ backgroundColor: budgetColors.over, paddingHorizontal: space.gutter, paddingVertical: space.sm }}>
      <Text role="body-strong" style={{ color: warningText, textAlign: 'center' }}>Timer done: {finishedStep.title}</Text>
    </Pressable> : null}
    <Pager count={steps.length} index={index} onChange={go}>
      {steps.map((step, i) => <StepPage key={step.id} step={step} meal={meal} recipe={recipe} prepped={prepped[i]} authored={guide.authored} timers={timers} onSwap={onSwap} />)}
    </Pager>
    <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.canvas }}>
      <Row style={{ width: '100%', maxWidth: layout.canvasWidth, alignSelf: 'center', gap: space.md, padding: space.gutter, paddingTop: space.sm }}>
        <Button label="Back" variant="secondary" style={{ flex: 1 }} disabled={index === 0} onPress={() => go(index - 1)} />
        <Button label={index === steps.length - 1 ? 'Finish' : 'Next step'} style={{ flex: 2 }} onPress={() => index === steps.length - 1 ? onFinish() : go(index + 1)} />
      </Row>
    </SafeAreaView>
  </View>;
}

/** The step bar: one pill per step (done, prepped ahead, current, still to come). Tap a pill or drag along the bar to move. */
function StepBar({ count, index, prepped, onChange }: { count: number; index: number; prepped: boolean[]; onChange: (i: number) => void }) {
  const box = useRef<ViewInstance>(null);
  const rect = useRef({ x: 0, w: 1 });
  const pick = (pageX: number) => onChange(Math.floor(((pageX - rect.current.x) / rect.current.w) * count));
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: e => { const x = e.nativeEvent.pageX; box.current?.measure((_x, _y, w, _h, pageX) => { rect.current = { x: pageX, w }; pick(x); }); },
    onPanResponderMove: (_, g) => pick(g.moveX),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [count]);
  return <View ref={box} {...responder.panHandlers} style={[{ flexDirection: 'row', gap: space.xxs, paddingVertical: space.xs, alignItems: 'center' }, webNone]}
    accessible accessibilityRole="adjustable" accessibilityLabel={`Step ${index + 1} of ${count}`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={e => onChange(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
    {Array.from({ length: count }, (_, i) => <View key={i} style={{ flex: 1, height: i === index ? 8 : 5, borderRadius: radius.pill,
      backgroundColor: i < index ? colors.brand : i === index ? colors.brand : prepped[i] ? budgetColors.planned : colors.border, opacity: i === index || i < index || prepped[i] ? 1 : 0.55 }} />)}
  </View>;
}

/** Steps side by side; swipe sideways to move between them (vertical swipes still scroll the step). */
function Pager({ count, index, onChange, children }: { count: number; index: number; onChange: (i: number) => void; children: React.ReactNode }) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const indexRef = useRef(index); indexRef.current = index;
  const widthRef = useRef(width); widthRef.current = width;
  useEffect(() => { x.value = withTiming(-index * width, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [index, width, x]);
  const responder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => cancelAnimation(x),
    onPanResponderMove: (_, g) => {
      const atEdge = (indexRef.current === 0 && g.dx > 0) || (indexRef.current === count - 1 && g.dx < 0);
      x.value = -indexRef.current * widthRef.current + (atEdge ? g.dx * 0.3 : g.dx);
    },
    onPanResponderRelease: (_, g) => {
      const w = widthRef.current, i = indexRef.current;
      const next = g.dx < -w * 0.2 || g.vx < -0.4 ? i + 1 : g.dx > w * 0.2 || g.vx > 0.4 ? i - 1 : i;
      const clamped = Math.max(0, Math.min(count - 1, next));
      if (clamped === i) x.value = withTiming(-i * w, { duration: 220 }); else onChange(clamped);
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [count]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <View style={[{ flex: 1, overflow: 'hidden' }, webPanY]} onLayout={e => setWidth(e.nativeEvent.layout.width)} {...responder.panHandlers}>
    {width > 0 ? <Animated.View style={[{ flexDirection: 'row', width: width * count, flex: 1 }, style]}>
      {(Array.isArray(children) ? children : [children]).map((child, i) => <View key={i} style={{ width, flex: 1 }}>{child}</View>)}
    </Animated.View> : null}
  </View>;
}

function StepPage({ step, meal, recipe, prepped, authored, timers, onSwap }: { step: CookStep; meal: Meal; recipe: Recipe; prepped: boolean; authored: boolean; timers: ReturnType<typeof useTimers>; onSwap: (foodId: string) => void }) {
  const uses = stepUses(step, meal);
  const t = timers.timers[step.id], left = timers.left(step.id);
  const [detail, setDetail] = useState<string | null>(null);
  const open = uses.find(u => u.foodId === detail);
  return <ScrollView contentContainerStyle={{ width: '100%', maxWidth: layout.canvasWidth, alignSelf: 'center', padding: space.gutter, paddingBottom: space.xxl, gap: space.lg }}>
    <StepVisual step={step} ids={uses.map(u => u.trackId ?? u.foodId)} photo={stepPhotos[`${recipe.id}/${step.id}`]} />
    {prepped ? <Row style={{ gap: space.xs }}><Icon name="check" size={18} color={colors.brand} /><Text role="label" style={{ color: colors.brand }}>Done on prep day</Text></Row> : null}
    <Stack gap={space.sm}>
      {layoutOf(step, stepPhotos[`${recipe.id}/${step.id}`]) === 'fact' ? null : <Text role="title" accessibilityRole="header">{step.title}</Text>}
      {stepTags(step).length ? <Row style={{ gap: space.xs, flexWrap: 'wrap' }}>{stepTags(step).map(tag => <Tag key={tag}>{tag}</Tag>)}</Row> : null}
      <Text style={{ ...typography.body, fontSize: 18, lineHeight: 27, color: colors.ink }}>{stepText(step, recipe, meal)}</Text>
      {!authored ? <Text role="caption" muted>Detailed steps for this recipe are on the way.</Text> : null}
    </Stack>
    {step.timer ? <Row style={{ gap: space.sm, alignItems: 'center' }}>
      {t ? <Text role="title" style={{ fontVariant: ['tabular-nums'], minWidth: 72 }}>{t.done ? 'Done' : clock(left ?? 0)}</Text> : null}
      {t?.endsAt ? <Button compact label="Pause" variant="secondary" onPress={() => timers.pause(step.id)} />
        : <Button compact label={t && !t.done ? 'Resume' : `Start ${step.timer} min timer`} onPress={() => timers.start(step.id, step.timer!)} />}
      {t ? <Button compact label="Reset" variant="ghost" onPress={() => timers.reset(step.id)} /> : null}
    </Row> : null}
    {uses.length ? <Stack gap={space.sm}>
      <Text role="body-strong">You’ll need</Text>
      <Row style={{ gap: space.sm, flexWrap: 'wrap' }}>{uses.map(u => <Pressable key={u.foodId} accessibilityRole="button" accessibilityLabel={`${u.label}, ${qty(u)}. Details`} onPress={() => setDetail(u.foodId)}
        style={({ pressed }) => ({ width: 100, alignItems: 'center', gap: space.xxs, paddingVertical: space.sm, paddingHorizontal: space.xs, borderRadius: radius.card, backgroundColor: colors.card, opacity: pressed ? 0.6 : 1 })}>
        <FoodImage foodId={u.trackId ?? u.foodId} size={64} />
        <Text role="small" numberOfLines={2} style={{ textAlign: 'center' }}>{u.label}</Text>
        <Text role="label-small" muted>{qty(u)}</Text>
        {u.swapped ? <View style={{ position: 'absolute', top: space.xs, right: space.xs, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand }} /> : null}
      </Pressable>)}</Row>
    </Stack> : null}
    <Dialog visible={!!open} title={open?.label ?? ''} onClose={() => setDetail(null)}>
      {open ? <Stack gap={space.md} style={{ alignItems: 'center' }}>
        <FoodImage foodId={open.trackId ?? open.foodId} size={120} />
        <Text role="title">{qty(open)}</Text>
        {open.swapped ? <Text muted>Instead of {open.original.toLowerCase()}</Text> : <Text muted>Scaled to {meal.servings} {meal.servings === 1 ? 'serving' : 'servings'}</Text>}
      </Stack> : null}
      <Button label="Swap this ingredient" variant="ghost" onPress={() => { const id = detail!; setDetail(null); onSwap(id); }} />
    </Dialog>
  </ScrollView>;
}

/** Swap an ingredient for this meal only: a curated list, or something typed in. */
function SwapSheet({ meal, recipe, foodId, onClose }: { meal: Meal; recipe: Recipe; foodId: string | null; onClose: () => void }) {
  const { change, busy } = useApp();
  const [other, setOther] = useState('');
  useEffect(() => setOther(''), [foodId]);
  if (!foodId) return null;
  const original = recipe.ingredients.find(i => i.foodId === foodId)?.label ?? foodId;
  const current = meal.swaps?.[foodId];
  const apply = (swap: { label: string; foodId?: string } | null) => void change(d => swapIngredient(d, meal.id, foodId, swap)).then(ok => { if (ok) onClose(); });
  return <Dialog visible title={`Swap ${original.toLowerCase()}`} onClose={onClose}>
    <Text muted>Just for this meal. {current ? `You’re using ${current.label.toLowerCase()} now.` : ''}</Text>
    <Stack gap={0}>{(swaps[foodId] ?? []).map(option => <Pressable key={option.label} accessibilityRole="button" disabled={busy} onPress={() => apply(option)}
      style={({ pressed }) => ({ paddingVertical: space.sm, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border, opacity: pressed ? 0.6 : 1 })}>
      <Row style={{ justifyContent: 'space-between' }}><Text role="body-strong">{option.label}</Text>{current?.label === option.label ? <Icon name="check" size={18} color={colors.brand} /> : null}</Row>
      {option.note ? <Text role="small" muted>{option.note}</Text> : null}
    </Pressable>)}</Stack>
    <Stack gap={space.xs}>
      <Text role="body-strong">Something else</Text>
      <TextInput value={other} onChangeText={setOther} placeholder={`What are you using instead of ${original.toLowerCase()}?`} placeholderTextColor={colors.muted} maxLength={60}
        style={{ ...typography.body, color: colors.ink, backgroundColor: colors.card, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md, minHeight: layout.fieldHeight }} />
      <Button label="Use this instead" disabled={!other.trim() || busy} onPress={() => apply({ label: other.trim() })} />
    </Stack>
    {current ? <Button label={`Use ${original.toLowerCase()} after all`} variant="ghost" disabled={busy} onPress={() => apply(null)} /> : null}
  </Dialog>;
}

/** After the last step: what comes out of the pantry. Each line can be all of it, half, or none. */
function FinishSummary({ meal, recipe, onBack }: { meal: Meal; recipe: Recipe; onBack: () => void }) {
  const { data, change, busy } = useApp();
  const lines = usedUp(data, meal);
  const [share, setShare] = useState<Record<string, 1 | 0.5 | 0>>({});
  const skipped = missingFor(data, meal).filter(m => !lines.some(l => l.foodId === m.trackId)).map(m => m.label);
  const typed = Object.entries(meal.swaps ?? {}).filter(([, s]) => !s.foodId).map(([, s]) => s.label);
  const amount = (key: string, need: number, have: number) => Math.min(need, have) * (share[key] ?? 1);
  const done = () => void change(d => finishMeal(d, meal.id, Object.fromEntries(lines.map(l => [l.key, amount(l.key, l.need, l.have)])))).then(ok => { if (ok) router.replace('/cook'); });
  return <AppScreen title="Nice work" subtitle={`Here’s what comes out of your pantry for ${recipePresentation[recipe.id]?.title ?? recipe.title}. Change anything that’s different.`}
    footer={<Row style={{ gap: space.md }}>
      <Button label="Back to steps" variant="secondary" style={{ flex: 1 }} onPress={onBack} />
      <Button label="Done" style={{ flex: 1 }} busy={busy} onPress={done} />
    </Row>}>
    {lines.length ? <Stack gap={0}>{lines.map(l => <Stack key={l.key} gap={space.xs} style={{ paddingVertical: space.sm, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text role="body-strong">{l.label}</Text>
        <Text role="body-strong">{amount(l.key, l.need, l.have) > 0 ? qty({ foodId: l.foodId, label: l.label, amount: amount(l.key, l.need, l.have), unit: l.unit }) : 'none'}</Text>
      </Row>
      <Row style={{ gap: space.xs }}>{([[1, 'All of it'], [0.5, 'Half'], [0, 'None']] as const).map(([value, label]) => {
        const on = (share[l.key] ?? 1) === value;
        return <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setShare(s => ({ ...s, [l.key]: value }))}
          style={{ paddingHorizontal: space.sm, paddingVertical: space.xxs + 2, borderRadius: radius.pill, backgroundColor: on ? colors.brand : colors.subtle }}>
          <Text role="small" style={{ color: on ? colors.onBrand : colors.ink }}>{label}</Text>
        </Pressable>;
      })}</Row>
    </Stack>)}</Stack> : <Text muted>Nothing from your pantry was used.</Text>}
    {skipped.length || typed.length ? <Text role="small" muted>Not taken from the pantry: {[...skipped, ...typed].join(', ')}.</Text> : null}
    <Text role="small" muted>Salt, pepper, water and cooking oil aren’t tracked.</Text>
  </AppScreen>;
}

