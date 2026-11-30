import { View } from 'react-native';
import { Row, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { money } from '@/services/planning';
import { colors, space, token } from '@/theme';

export const warningText = token('semantic.color.status.warning-text');

interface Status { budgetMinor: number; spentMinor: number; plannedMinor: number; leftMinor: number }

/**
 * The compact weekly budget bar: spent, planned, an optional dashed slot for a meal that is being added, and the rest as the track.
 * When the week (with the meal) would go over, the bar is full and an orange tab sticks out past the end.
 */
export function BudgetBar({ status, addMinor = 0, height = 16 }: { status: Status; addMinor?: number; height?: number }) {
  const budget = Math.max(1, status.budgetMinor);
  const spent = Math.min(status.spentMinor, budget);
  const planned = Math.min(status.plannedMinor, budget - spent);
  const room = budget - spent - planned;
  const ghost = Math.min(addMinor, Math.max(0, room));
  const over = status.plannedMinor + status.spentMinor - budget > 0 || addMinor > Math.max(0, room);
  const pct = (minor: number) => `${(minor / budget) * 100}%` as const;
  return <View style={{ paddingRight: over ? space.sm : 0 }} accessible accessibilityRole="progressbar"
    accessibilityLabel={`Weekly budget: ${money(status.spentMinor)} spent, ${money(status.plannedMinor)} planned${addMinor ? `, ${money(addMinor)} for this meal` : ''}, ${status.leftMinor - addMinor >= 0 ? `${money(status.leftMinor - addMinor)} left` : `${money(addMinor - status.leftMinor)} over`}`}>
    <View style={{ height, borderRadius: height / 2, backgroundColor: budgetColors.remaining, flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ width: pct(spent), backgroundColor: budgetColors.spent }} />
      <View style={{ width: pct(planned), backgroundColor: budgetColors.planned }} />
      {ghost > 0 ? <View style={{ width: pct(ghost), margin: 1.5, marginLeft: 0, backgroundColor: colors.canvas, borderWidth: 1.5, borderColor: budgetColors.spent, borderStyle: 'dashed', borderTopRightRadius: height / 2, borderBottomRightRadius: height / 2 }} /> : null}
    </View>
    {over ? <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: space.sm + 4, backgroundColor: budgetColors.over, borderTopRightRadius: height / 2, borderBottomRightRadius: height / 2 }} /> : null}
  </View>;
}

/** Amount left (or over) with the bar under it: pinned at the top of browsing. */
export function BudgetDock({ status, compact }: { status: Status; compact?: boolean }) {
  const over = status.leftMinor < 0;
  return <Stack gap={space.xs}>
    <Row style={{ alignItems: 'baseline', gap: space.xs, flexWrap: 'wrap' }}>
      <Text role={compact ? 'card' : 'title'} style={over ? { color: warningText } : undefined}>{money(Math.abs(status.leftMinor))}</Text>
      <Text muted>{over ? `over your ${money(status.budgetMinor)} budget` : `left of ${money(status.budgetMinor)} this week`}</Text>
    </Row>
    <BudgetBar status={status} />
  </Stack>;
}

function Key({ swatch, children }: { swatch: 'spent' | 'planned' | 'meal'; children: string }) {
  const style = swatch === 'meal' ? { borderWidth: 1.5, borderColor: budgetColors.spent, borderStyle: 'dashed' as const } : { backgroundColor: swatch === 'spent' ? budgetColors.spent : budgetColors.planned };
  return <Row style={{ gap: space.xxs }}><View style={[{ width: space.sm, height: space.sm, borderRadius: 3 }, style]} /><Text role="caption" muted>{children}</Text></Row>;
}

/** What one meal does to the week: what it adds, what is left after it, and the bar with the meal as a dashed slot. */
export function BudgetImpact({ status, addMinor, compact }: { status: Status; addMinor: number; compact?: boolean }) {
  const after = status.leftMinor - addMinor, over = after < 0;
  return <View accessibilityLiveRegion="polite" style={{ gap: space.xs }}>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <Stack gap={0}><Text role="caption" muted>This meal adds</Text><Text role="card" style={{ color: over ? warningText : colors.brand }}>+{money(addMinor)}</Text></Stack>
      <Stack gap={0} style={{ alignItems: 'flex-end' }}><Text role="caption" muted>{over ? 'Over budget by' : 'Left after adding'}</Text><Text role="card" style={over ? { color: warningText } : undefined}>{money(Math.abs(after))}</Text></Stack>
    </Row>
    <BudgetBar status={status} addMinor={addMinor} />
    {compact ? null : <Row style={{ gap: space.sm, flexWrap: 'wrap' }}><Key swatch="spent">Spent</Key><Key swatch="planned">Planned</Key><Key swatch="meal">This meal</Key></Row>}
  </View>;
}
