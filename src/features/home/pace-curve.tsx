import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, ClipPath, Defs, Line, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { Row, Stack, Text } from '@/components/ui';
import { warningText } from '@/components/budget-dock';
import { budgetColors } from '@/components/ui/budget-breakdown';
import { money, type BudgetDay } from '@/services/planning';
import { colors, radius, space, token, typography } from '@/theme';

/**
 * Weekly budget on Home: the week's spending as a running total against an even pace to the budget.
 * The day buttons sit above the curve and line up with its points, so the curve needs no day letters of its own.
 * Solid line = through today, dotted = planned, dashed grey = an even pace, dark green line = the budget; anything above the budget turns orange.
 */
const HEIGHT = 190, PAD_TOP = 12, PAD_BOTTOM = 8;
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const longWeekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const noon = (date: string) => new Date(`${date}T12:00:00`);

export function PaceCurve({ days, budgetMinor, today, selected, onSelect, titles }: { days: BudgetDay[]; budgetMinor: number; today: string; selected: number; onSelect: (index: number) => void; titles?: Record<string, string[]> }) {
  const [width, setWidth] = useState(0);
  const costs = days.map(d => d.spentMinor + d.plannedMinor);
  const cum = costs.reduce<number[]>((acc, c) => [...acc, (acc[acc.length - 1] ?? 0) + c], []);
  const total = cum[cum.length - 1] ?? 0;
  const over = total > budgetMinor, left = budgetMinor - total;
  const todayIdx = Math.max(0, days.findIndex(d => d.date === today));
  const day = days[selected];

  const colW = width / 7;
  const yMax = Math.max(budgetMinor * 1.2, total * 1.08, 1);
  const Y = (v: number) => PAD_TOP + (1 - v / yMax) * (HEIGHT - PAD_TOP - PAD_BOTTOM);
  const X = (i: number) => (i + 0.5) * colW;
  const step = Math.max(500, Math.round(budgetMinor / 3 / 500) * 500);
  const ticks = Array.from({ length: Math.floor(yMax / step) }, (_, i) => (i + 1) * step).filter(t => t < budgetMinor * 0.95 || t > budgetMinor * 1.05);
  const origin = `${X(-1)},${Y(0)}`;
  const pts = cum.map((v, i) => `${X(i)},${Y(v)}`);
  const area = `${origin} ${pts.join(' ')} ${X(6)},${Y(0)}`;
  const firstOver = cum.findIndex(v => v > budgetMinor);
  const pace = budgetMinor * (todayIdx + 1) / 7, todayCum = cum[todayIdx] ?? 0;
  const note = over ? { text: `The week crosses the budget line on ${longWeekday.format(noon(days[Math.max(0, firstOver)].date))}.`, color: warningText }
    : todayCum <= pace ? { text: `${money(pace - todayCum)} under an even pace through ${longWeekday.format(noon(today))}.`, color: colors.brand }
    : { text: `${money(todayCum - pace)} above an even pace through ${longWeekday.format(noon(today))}.`, color: colors.muted };
  const dayParts = [...(titles?.[day.date] ?? []), day.spentMinor > 0 ? `${money(day.spentMinor)} spent` : null, day.plannedMinor > 0 ? `${money(day.plannedMinor)} planned` : null,
    costs[selected] === 0 ? 'Nothing planned' : null, day.overMinor > 0 ? `${money(day.overMinor)} over its share` : null].filter(Boolean).join(' · ');

  return <Stack gap={space.lg}>
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="section" accessibilityRole="header">Weekly budget</Text>
        {budgetMinor > 0 ? <Row style={{ alignItems: 'baseline', gap: space.xs, flexWrap: 'wrap' }}>
          <Text role="title" style={over ? { color: warningText } : undefined}>{money(Math.abs(left))}</Text>
          <Text muted>{over ? `over your ${money(budgetMinor)} budget` : `left of your ${money(budgetMinor)} budget`}</Text>
        </Row> : <Text muted>Set a weekly budget to track your spending.</Text>}
      </Stack>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit weekly budget" hitSlop={space.xs} onPress={() => router.push('/onboarding?edit=budget')} style={{ minHeight: token('component.control.min-height'), justifyContent: 'center', marginTop: -space.xxs }}>
        <Text role="label" style={{ color: colors.brand }}>Edit</Text>
      </Pressable>
    </Row>
    {budgetMinor > 0 ? <>
      {/* The day buttons: tap one to pick the day. Each shows what that day costs. */}
      <View style={{ flexDirection: 'row' }}>
        {days.map((d, i) => {
          const on = i === selected, flag = d.overMinor > 0, cost = costs[i];
          return <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: on }}
            accessibilityLabel={`${longDate.format(noon(d.date))}: ${cost ? money(cost) : 'nothing planned'}${flag ? `, ${money(d.overMinor)} over its share` : ''}`} onPress={() => onSelect(i)}
            style={{ flex: 1, alignItems: 'center', gap: space.xxs, paddingVertical: space.xs, borderRadius: radius.control, backgroundColor: on ? colors.brand : 'transparent' }}>
            <Text muted style={on ? { color: colors.onBrand } : undefined}>{weekday.format(noon(d.date))}</Text>
            <Text muted style={on ? { color: colors.onBrand } : undefined}>{noon(d.date).getDate()}</Text>
            <Text role="label-small" style={{ color: on ? colors.onBrand : flag ? warningText : colors.ink }}>{cost ? `$${Math.round(cost / 100)}${flag ? ' ▲' : ''}` : '–'}</Text>
          </Pressable>;
        })}
      </View>
      <View style={{ height: HEIGHT }} onLayout={e => setWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={`Running total for the week: ${money(total)} of ${money(budgetMinor)}${over ? `, ${money(total - budgetMinor)} over` : ''}`}>
        {width > 0 ? <Svg width={width} height={HEIGHT}>
          <Defs><ClipPath id="aboveBudget"><Rect x={0} y={0} width={width} height={Y(budgetMinor)} /></ClipPath></Defs>
          {ticks.map(t => <Line key={t} x1={0} x2={width} y1={Y(t)} y2={Y(t)} stroke={colors.border} strokeOpacity={0.5} strokeWidth={1} />)}
          <Line x1={0} x2={width} y1={Y(0)} y2={Y(0)} stroke={colors.border} strokeWidth={1} />
          {ticks.map(t => <SvgText key={`l${t}`} x={2} y={Y(t) - 4} fontSize={11} fontFamily={typography.caption.fontFamily} fill={colors.muted}>{`$${Math.round(t / 100)}`}</SvgText>)}
          <Polygon points={area} fill={budgetColors.planned} fillOpacity={0.22} />
          {over ? <Polygon points={area} fill={budgetColors.over} fillOpacity={0.35} clipPath="url(#aboveBudget)" /> : null}
          <Line x1={0} x2={width} y1={Y(budgetMinor)} y2={Y(budgetMinor)} stroke={colors.brand} strokeWidth={2} />
          <SvgText x={2} y={Y(budgetMinor) - 5} fontSize={11} fontWeight="600" fontFamily={typography.caption.fontFamily} fill={colors.brand}>{`Budget $${Math.round(budgetMinor / 100)}`}</SvgText>
          <Line x1={X(-1)} y1={Y(0)} x2={X(6)} y2={Y(budgetMinor)} stroke={colors.border} strokeWidth={2} strokeDasharray="6 6" />
          <Polyline points={`${origin} ${pts.slice(0, todayIdx + 1).join(' ')}`} fill="none" stroke={colors.brand} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Polyline points={pts.slice(todayIdx).join(' ')} fill="none" stroke={budgetColors.planned} strokeWidth={4} strokeDasharray="1 8" strokeLinecap="round" />
          {over ? <Polyline points={pts.join(' ')} fill="none" stroke={budgetColors.over} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" clipPath="url(#aboveBudget)" /> : null}
          {cum.map((v, i) => i === selected ? null : <Circle key={i} cx={X(i)} cy={Y(v)} r={i <= todayIdx ? 4.5 : 3.5} fill={i <= todayIdx ? colors.brand : budgetColors.planned} />)}
          <Circle cx={X(selected)} cy={Y(cum[selected])} r={9} fill={colors.card} stroke={colors.brand} strokeWidth={4} />
        </Svg> : null}
      </View>
      <Row style={{ gap: space.md, flexWrap: 'wrap' }}>
        <Row style={{ gap: space.xs }}><View style={{ width: space.md + 4, height: 4, borderRadius: 2, backgroundColor: colors.brand }} /><Text role="caption" muted>Through today</Text></Row>
        <Row style={{ gap: space.xs }}><View style={{ width: space.md + 4, borderTopWidth: 4, borderStyle: 'dotted', borderColor: budgetColors.planned }} /><Text role="caption" muted>Planned</Text></Row>
        <Row style={{ gap: space.xs }}><View style={{ width: space.md + 4, borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.border }} /><Text role="caption" muted>Even pace</Text></Row>
      </Row>
      <Text role="body-strong" style={{ color: note.color }}>{note.text}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="See the receipt for this week" hitSlop={space.xs} onPress={() => router.push('/receipt')}>
        <Text role="label" style={{ color: colors.brand }}>See the receipt ›</Text>
      </Pressable>
      <View accessibilityLiveRegion="polite" style={{ gap: space.xxs }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text role="body-strong">{longDate.format(noon(day.date))}{day.date === today ? ' · Today' : ''}</Text>
          <Text role="body-strong">{money(day.allowanceMinor)}<Text role="small" muted> allowance</Text></Text>
        </Row>
        <Text muted>{dayParts}</Text>
      </View>
    </> : null}
  </Stack>;
}
