import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Chip, Field, Row, Stack, Stepper, Text } from '@/components/ui';
import { AppScreen, SettingsRow } from '@/components/app-screen';
import { InlineRow } from '@/components/inline-row';
import { useApp } from '@/state/app-state';
import { localDate, money, nextDays } from '@/services/planning';
import { salesActive } from '@/services/sales';
import { colors, token } from '@/theme';

type Open = 'week' | 'people' | 'dinners' | 'budget' | null;

/** The Plan tab before anything is planned: your week, household, dinners and budget at a glance, each editable in place, and a way into Browse. */
export function PlanRecap() {
  const { data, change, busy, error } = useApp();
  const [open, setOpen] = useState<Open>(null);
  const [budget, setBudget] = useState(String(data.household.budgetMinor / 100));
  const [invalid, setInvalid] = useState('');
  const toggle = (row: Exclude<Open, null>) => setOpen(current => current === row ? null : row);
  const options = nextDays(14);
  const start = data.planStart ?? localDate();
  const days = nextDays(7, new Date(`${start}T12:00:00`));
  const weekLabel = `${days[0].label.split(', ').slice(1).join(', ')} – ${days[6].label.split(', ').slice(1).join(', ')}`;
  const saveBudget = async () => {
    const amount = Number(budget);
    if (!Number.isFinite(amount) || amount < .01 || amount > 10000) { setInvalid('Enter an amount from $0.01 to $10,000.'); return; }
    setInvalid('');
    if (await change(d => ({ ...d, household: { ...d.household, budgetMinor: Math.round(amount * 100) } }))) setOpen(null);
  };
  return <AppScreen title="Plan your week" largeTitle back={false}
    footer={<Button label="Browse recipes" style={{ minHeight: token('component.button.height.default') }} onPress={() => router.push('/recipes')} />}>
    <Stack gap={0}>
      <InlineRow label="Week" value={weekLabel} open={open === 'week'} onToggle={() => toggle('week')}>
        <Text role="small" muted>Pick the day your week starts on.</Text>
        <Row style={{ flexWrap: 'wrap' }}>{options.map((date, i) => <Chip key={date.value} label={i === 0 ? `Today · ${date.label.split(', ')[1]}` : date.label} selected={date.value === start} onPress={() => void change(d => ({ ...d, planStart: date.value }))} />)}</Row>
      </InlineRow>
      <InlineRow label="Household" value={`${data.household.size} ${data.household.size === 1 ? 'person' : 'people'} · ${(data.household.portionSize ?? 'Standard').toLowerCase()} portions`} open={open === 'people'} onToggle={() => toggle('people')}>
        <Stepper bare label="People" value={data.household.size} disabled={busy} onChange={size => void change(d => ({ ...d, household: { ...d.household, size } }))} />
      </InlineRow>
      <InlineRow label="Dinners to plan" value={`${data.household.mealTarget ?? 7} dinners`} open={open === 'dinners'} onToggle={() => toggle('dinners')}>
        <Stepper bare label="Dinners" value={data.household.mealTarget ?? 7} max={7} disabled={busy} onChange={mealTarget => void change(d => ({ ...d, household: { ...d.household, mealTarget } }))} />
      </InlineRow>
      <InlineRow label="Weekly grocery budget" value={`${money(data.household.budgetMinor)} estimate`} open={open === 'budget'} onToggle={() => toggle('budget')}>
        <Field label="Weekly amount ($)" value={budget} onChangeText={setBudget} keyboardType="decimal-pad" error={invalid} />
        <Button label="Save budget" busy={busy} onPress={() => void saveBudget()} />
      </InlineRow>
      <SettingsRow last title="Weekly sales" value={salesActive(data.sales, localDate()) ? `${data.sales!.store} · ${data.sales!.items.length} on sale` : 'Add a store flyer'} onPress={() => router.push('/sales')} />
    </Stack>
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
  </AppScreen>;
}
