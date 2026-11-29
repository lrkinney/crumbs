import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Row, Stack, Text } from '@/components/ui';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { money, type BudgetDay } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';

/** Proposed Home chart. Same data and allowance logic as WeeklyBudget; a calmer one-hue drawing with today marked and a tap-for-details readout. */
const chartHeight = 168;
const barWidth = 28;
const corner = 8;
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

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

function Bar({ size }: { size: ReturnType<typeof barSizes>[number] }) {
  const hasOver = size.over > 0;
  return <View style={{ width: barWidth, height: chartHeight + 8, justifyContent: 'flex-end'}}>
    {hasOver ? <View style={{ height: size.over, borderTopLeftRadius: corner, borderTopRightRadius: corner, backgroundColor: budgetColors.over }} /> : null}
    <View style={{ height: size.track, backgroundColor: budgetColors.remaining, borderTopLeftRadius: hasOver ? 0 : corner, borderTopRightRadius: hasOver ? 0 : corner, overflow: 'hidden', justifyContent: 'flex-end', gap: 1.5 }}>
      {size.planned > 0 ? <View style={{ height: size.planned, backgroundColor: colors.brand, opacity: 0.5 }} /> : null}
      {size.spent > 0 ? <View style={{ height: size.spent, backgroundColor: colors.brand }} /> : null}
    </View>
  </View>;
}

function Dot({ color, ring, faint }: { color: string; ring?: boolean; faint?: boolean }) {
  return <View style={{ width: space.xs, height: space.xs, borderRadius: space.xs, backgroundColor: ring ? 'transparent' : color, opacity: faint ? 0.5 : 1 }} />;
}

export function WeeklyBudgetV2({ days, budgetMinor, today }: { days: BudgetDay[]; budgetMinor: number; today: string }) {
  const todayIndex = days.findIndex(d => d.date === today);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked ?? (todayIndex >= 0 ? todayIndex : 0);
  const spent = days.reduce((s, d) => s + d.spentMinor, 0);
  const planned = days.reduce((s, d) => s + d.plannedMinor, 0);
  const total = spent + planned;
  const over = total > budgetMinor;
  const sizes = barSizes(days);
  const anyOver = days.some(d => d.overMinor > 0);
  const lastOver = days.reduce((last, d, i) => d.overMinor > 0 ? i : last, -1);
  const day = days[selected];
  const dayDate = new Date(`${day.date}T12:00:00`);
  const dayParts = [day.spentMinor > 0 ? `${money(day.spentMinor)} spent` : null, day.plannedMinor > 0 ? `${money(day.plannedMinor)} planned` : null,
    day.spentMinor + day.plannedMinor === 0 ? 'Nothing planned' : null].filter(Boolean).join(' · ');
  const edit = () => router.push('/onboarding?edit=budget');
  return <Stack gap={space.md}>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="section" accessibilityRole="header">Weekly budget</Text>
        {budgetMinor > 0 ? <Row style={{ alignItems: 'baseline', gap: space.xs, flexWrap: 'wrap' }}>
          <Text role="title">{over ? money(total - budgetMinor) : money(budgetMinor - total)}</Text>
          <Text muted>{over ? `over your ${money(budgetMinor)} budget` : `left of your ${money(budgetMinor)} budget`}</Text>
        </Row> : <Text muted>Set a weekly budget to track your spending.</Text>}
      </Stack>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit weekly budget" hitSlop={space.xs} onPress={edit} style={{ minHeight: token('component.control.min-height'), justifyContent: 'center', marginTop: -space.xxs }}>
        <Text role="label" style={{ color: colors.brand }}>Edit</Text>
      </Pressable>
    </Row>
    {budgetMinor > 0 ? <View style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border }}>
        {days.map((d, i) => <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: i === selected }}
          accessibilityLabel={`${longDate.format(new Date(`${d.date}T12:00:00`))}: ${money(d.spentMinor)} spent, ${money(d.plannedMinor)} planned, ${money(d.allowanceMinor)} allowance${d.overMinor > 0 ? `, ${money(d.overMinor)} over` : ''}`}
          onPress={() => setPicked(i)} style={{ flex: 1, alignItems: 'center' }}>
          <Bar size={sizes[i]} />
        </Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', paddingTop: space.xs }} importantForAccessibility="no-hide-descendants">
        {days.map((d, i) => {
          const isSelected = i === selected, isToday = i === todayIndex, past = todayIndex >= 0 && i < todayIndex;
          return <View key={d.date} style={{ flex: 1, alignItems: 'center', gap: space.xxs }}>
            <Text role="caption" muted={!isToday} style={{ opacity: past ? 0.6 : 1 }}>{weekday.format(new Date(`${d.date}T12:00:00`))}</Text>
            <View style={[styles.dateChip, isSelected && { backgroundColor: colors.brand }, !isSelected && isToday && { borderWidth: 1.5, borderColor: colors.brand }]}>
              <Text role="small" style={{ color: isSelected ? colors.onBrand : colors.ink, opacity: past && !isSelected ? 0.6 : 1 }}>{new Date(`${d.date}T12:00:00`).getDate()}</Text>
            </View>
          </View>;
        })}
      </View>
      <View style={styles.readout} accessibilityLiveRegion="polite">
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text role="body-strong">{longDate.format(dayDate)}{selected === todayIndex ? ' · Today' : ''}</Text>
          <Text role="body-strong">{money(day.allowanceMinor)}<Text role="small" muted> allowance</Text></Text>
        </Row>
        <Text muted>{dayParts}{day.overMinor > 0 ? ` · ${money(day.overMinor)} over` : ''}</Text>
      </View>
      <Row style={{ flexWrap: 'wrap', columnGap: space.md, rowGap: space.xxs }}>
        <Row style={{ gap: space.xxs }}><Dot color={colors.brand} /><Text role="caption" muted>Spent</Text></Row>
        <Row style={{ gap: space.xxs }}><Dot color={colors.brand} faint /><Text role="caption" muted>Planned</Text></Row>
        <Row style={{ gap: space.xxs }}><Dot color={budgetColors.remaining} /><Text role="caption" muted>Daily allowance</Text></Row>
        {anyOver ? <Row style={{ gap: space.xxs }}><Dot color={budgetColors.over} /><Text role="caption" muted>Over</Text></Row> : null}
      </Row>
      {lastOver >= 0 && lastOver < 6 ? <Text role="caption" muted>Days after an overspend share what’s left, so their bars get shorter.</Text> : null}
    </View> : null}
  </Stack>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: token('component.card.padding'), gap: space.md },
  dateChip: { minWidth: space.lg + space.xxs, height: space.lg + space.xxs, borderRadius: space.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xxs },
  readout: { backgroundColor: colors.canvas, borderRadius: radius.control, padding: space.sm, gap: space.xxs },
});
