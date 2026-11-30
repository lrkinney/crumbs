import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Row, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { money, type BudgetDay } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';

/** Proposed Home chart. Same data and allowance logic as WeeklyBudget. No container: it sits on the page like the calendar above it.
 * The day tabs are the calendar's tabs (same size, radius and selected fill), so tapping a day works the way people already know. */
const chartHeight = 168;
const barWidth = 28;
const corner = 8;
const outline = 1.5;
const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);

function barSizes(days: BudgetDay[]) {
  // The tallest allowance (plus any overage) fills the chart height.
  const top = Math.max(1, ...days.map(d => d.allowanceMinor + d.overMinor));
  const px = (minor: number) => Math.round(minor / top * chartHeight);
  return days.map(d => {
    const track = px(d.allowanceMinor);
    const spent = Math.min(track, px(Math.min(d.spentMinor, d.allowanceMinor)));
    const planned = Math.min(track - spent, px(Math.min(d.plannedMinor, Math.max(0, d.allowanceMinor - d.spentMinor))));
    const over = d.overMinor > 0 ? Math.max(8, px(d.overMinor)) : 0;
    return { track, spent, planned, over };
  });
}

/** Spent is solid, planned is an outline (not committed yet), the allowance is the tan track behind both. */
function Bar({ size }: { size: ReturnType<typeof barSizes>[number] }) {
  const hasOver = size.over > 0;
  const topRadius = (above: boolean) => above ? { borderTopLeftRadius: 0, borderTopRightRadius: 0 } : { borderTopLeftRadius: corner, borderTopRightRadius: corner };
  return <View style={{ width: barWidth, height: chartHeight + 8, justifyContent: 'flex-end' }}>
    {hasOver ? <View style={{ height: size.over, borderTopLeftRadius: corner, borderTopRightRadius: corner, backgroundColor: budgetColors.over }} /> : null}
    <View style={[{ height: size.track, backgroundColor: budgetColors.remaining, overflow: 'hidden', justifyContent: 'flex-end' }, topRadius(hasOver)]}>
      {size.planned > 0 ? <View style={{ height: size.planned, borderWidth: outline, borderBottomWidth: size.spent > 0 ? 0 : outline, borderColor: colors.brand, backgroundColor: 'transparent' }} /> : null}
      {size.spent > 0 ? <View style={{ height: size.spent, backgroundColor: colors.brand }} /> : null}
    </View>
  </View>;
}

function Key({ children, swatch }: { children: string; swatch: 'spent' | 'planned' | 'track' | 'over' }) {
  const style = swatch === 'planned' ? { borderWidth: outline, borderColor: colors.brand } : { backgroundColor: swatch === 'spent' ? colors.brand : swatch === 'over' ? budgetColors.over : budgetColors.remaining };
  return <Row style={{ gap: space.xs }}><View style={[{ width: space.sm, height: space.sm, borderRadius: 3 }, style]} /><Text role="caption" muted>{children}</Text></Row>;
}

export function WeeklyBudgetV2({ days, budgetMinor, today, date, compact, titles, onSelectDate }: { days: BudgetDay[]; budgetMinor: number; today: string; date: string; compact?: boolean; titles?: Record<string, string[]>; onSelectDate?: (date: string) => void }) {
  const indexOf = (d: string) => days.findIndex(day => day.date === d);
  const todayIndex = indexOf(today);
  const [picked, setPicked] = useState<number | null>(null);
  // Follow the calendar above when it changes day; tapping here only changes this chart's readout, unless `onSelectDate` makes the date shared.
  useEffect(() => setPicked(null), [date]);
  const selected = (onSelectDate ? null : picked) ?? (indexOf(date) >= 0 ? indexOf(date) : Math.max(0, todayIndex));
  const spent = days.reduce((s, d) => s + d.spentMinor, 0);
  const planned = days.reduce((s, d) => s + d.plannedMinor, 0);
  const total = spent + planned;
  const over = total > budgetMinor;
  const sizes = barSizes(days);
  const lastOver = days.reduce((last, d, i) => d.overMinor > 0 ? i : last, -1);
  const day = days[selected];
  const dayParts = [...(titles?.[day.date] ?? []), day.spentMinor > 0 ? `${money(day.spentMinor)} spent` : null, day.plannedMinor > 0 ? `${money(day.plannedMinor)} planned` : null,
    day.spentMinor + day.plannedMinor === 0 ? 'Nothing planned' : null, day.overMinor > 0 ? `${money(day.overMinor)} over` : null].filter(Boolean).join(' · ');
  return <Stack gap={space.lg}>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="section" accessibilityRole="header">Weekly budget</Text>
        {compact ? null : budgetMinor > 0 ? <Row style={{ alignItems: 'baseline', gap: space.xs, flexWrap: 'wrap' }}>
          <Text role="title">{over ? money(total - budgetMinor) : money(budgetMinor - total)}</Text>
          <Text muted>{over ? `over your ${money(budgetMinor)} budget` : `left of your ${money(budgetMinor)} budget`}</Text>
        </Row> : <Text muted>Set a weekly budget to track your spending.</Text>}
      </Stack>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit weekly budget" hitSlop={space.xs} onPress={() => router.push('/onboarding?edit=budget')}
        style={{ minHeight: token('component.control.min-height'), justifyContent: 'center', marginTop: -space.xxs }}>
        <Text role="label" style={{ color: colors.brand }}>Edit</Text>
      </Pressable>
    </Row>
    {budgetMinor > 0 ? <>
      <View>
        {/* Each column is one tap target: the bar and the day tab below it. The tab is the calendar's tab. */}
        <View style={{ flexDirection: 'row' }}>
          {days.map((d, i) => {
            const isSelected = i === selected;
            const label = `${longDate.format(noon(d.date))}: ${money(d.spentMinor)} spent, ${money(d.plannedMinor)} planned, ${money(d.allowanceMinor)} allowance${d.overMinor > 0 ? `, ${money(d.overMinor)} over` : ''}`;
            return <Pressable key={d.date} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: isSelected }} onPress={() => onSelectDate ? onSelectDate(d.date) : setPicked(i)} style={{ flex: 1, alignItems: 'center' }}>
              <Bar size={sizes[i]} />
              <View style={{ height: space.xs, width: '100%', borderTopWidth: token('semantic.border.default'), borderTopColor: colors.border }} />
              <View style={{ width: '100%', minHeight: token('component.button.height.large'), alignItems: 'center', justifyContent: 'center', gap: space.xxs, borderRadius: radius.control, backgroundColor: isSelected ? colors.brand : 'transparent' }}>
                <Text muted style={isSelected ? { color: colors.onBrand } : undefined}>{dayName.format(noon(d.date))}</Text>
                <Text muted style={isSelected ? { color: colors.onBrand } : undefined}>{noon(d.date).getDate()}</Text>
                {i === todayIndex ? <View style={{ position: 'absolute', bottom: space.xxs, width: space.xxs, height: space.xxs, borderRadius: space.xxs, backgroundColor: isSelected ? colors.onBrand : colors.brand }} /> : null}
              </View>
            </Pressable>;
          })}
        </View>
      </View>
      <View accessibilityLiveRegion="polite" style={{ gap: space.xxs, paddingTop: space.xxs }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text role="body-strong">{longDate.format(noon(day.date))}{selected === todayIndex ? ' · Today' : ''}</Text>
          <Text role="body-strong">{money(day.allowanceMinor)}<Text role="small" muted> allowance</Text></Text>
        </Row>
        <Text muted>{dayParts}</Text>
      </View>
      <Stack gap={space.xs}>
        <Row style={{ flexWrap: 'wrap', columnGap: space.md, rowGap: space.xxs }}>
          <Key swatch="spent">Spent</Key><Key swatch="planned">Planned</Key><Key swatch="track">Daily allowance</Key>
          {lastOver >= 0 ? <Key swatch="over">Over</Key> : null}
        </Row>
        {lastOver >= 0 && lastOver < 6 ? <Text role="caption" muted>Days after an overspend share what’s left, so their bars get shorter.</Text> : null}
      </Stack>
    </> : null}
  </Stack>;
}
