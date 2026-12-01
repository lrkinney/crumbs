import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { IconButton, Row, Text } from '@/components/ui';
import { dateLabel, nextDays, weekBounds } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';

const addDays = (date: string, days: number) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + days); return nextDays(1, d)[0].value; };
const short = (date: string) => dateLabel(date).split(', ')[1];

/**
 * Seven day tabs, starting on the weekday the plan starts on (a Tue–Mon plan reads Tue to Mon). With `pager`, arrows move a week at a time so any
 * day can be reached, such as the days after the first week; the view follows the selected date when it changes from elsewhere.
 */
export function PlanCalendar({ date, onChange, weekOf, disabled, pager }: { date: string; onChange: (date: string) => void; weekOf: string; disabled?: boolean; pager?: boolean }) {
  const [view, setView] = useState(() => weekBounds(weekOf).start);
  useEffect(() => { if (pager && date && (date < view || date > addDays(view, 6))) setView(weekBounds(date).start); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = pager ? view : weekBounds(weekOf).start;
  const week = nextDays(7, new Date(`${start}T12:00:00`));
  return <View>
    {pager ? <Row style={{ justifyContent: 'space-between', marginBottom: space.xxs }}>
      <IconButton bare compact name="back" label="Previous week" disabled={disabled} onPress={() => setView(addDays(view, -7))} />
      <Text role="label" muted accessibilityLiveRegion="polite">{short(week[0].value)} – {short(week[6].value)}</Text>
      <IconButton bare compact name="arrow" label="Next week" disabled={disabled} onPress={() => setView(addDays(view, 7))} />
    </Row> : null}
    <Row style={{ gap: 0 }}>{week.map(day => <Pressable key={day.value} disabled={disabled} onPress={() => onChange(day.value)} accessibilityRole="button" accessibilityLabel={day.label} accessibilityState={{ selected: date === day.value }}
      style={{ flex: 1, minHeight: token('component.button.height.large'), alignItems: 'center', justifyContent: 'center', gap: space.xxs, borderRadius: radius.control, backgroundColor: date === day.value ? token('semantic.color.action.primary') : 'transparent' }}>
      <Text muted style={date === day.value ? { color: colors.onBrand } : undefined}>{new Date(`${day.value}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })}</Text><Text muted style={date === day.value ? { color: colors.onBrand } : undefined}>{Number(day.value.slice(-2))}</Text>
    </Pressable>)}</Row>
  </View>;
}
