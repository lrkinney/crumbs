import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppScreen } from '@/components/app-screen';
import { Button, Dialog, Icon, Row, Stack, Text } from '@/components/ui';
import { PlanCalendar } from '@/features/planning/plan-calendar';
import { useApp } from '@/state/app-state';
import { choosePrepDay, prepDateFor, prepTasks, setPrepDone, type PrepTask } from '@/services/cooking';
import { localDate } from '@/services/planning';
import { colors, radius, space, token } from '@/theme';

const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const noon = (date: string) => new Date(`${date}T12:00:00`);

/** Prep day: the week's prep-ahead jobs as a checklist, with storage notes. Ticked jobs show as done when that meal is cooked. */
export function PrepScreen() {
  const { data, change, busy } = useApp();
  const today = localDate();
  const prepDay = prepDateFor(data, today);
  const tasks = prepTasks(data, today);
  const done = tasks.filter(t => t.done).length;
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState(prepDay);
  const [usual, setUsual] = useState(false);
  const toggle = (task: PrepTask) => void change(d => setPrepDone(d, today, task, !task.done));

  return <AppScreen title="Prep day" navigation="cook" bodyGap={space.xl}>
    <Stack gap={space.xs}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text role="body-strong">{longDate.format(noon(prepDay))}{prepDay === today ? ' · today' : ''}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Change prep day" hitSlop={space.xs} onPress={() => { setPicked(prepDay); setUsual(false); setChoosing(true); }}>
          <Text role="label" style={{ color: colors.brand }}>Change</Text>
        </Pressable>
      </Row>
      <Text muted>{tasks.length ? `Get ahead on the week’s cutting, sauces and marinades. Anything you tick here shows as done when you cook. ${done} of ${tasks.length} done.` : 'None of this week’s meals have prep-ahead steps yet.'}</Text>
    </Stack>
    {tasks.length ? <Stack gap={0}>{tasks.map((task, i) => <TaskRow key={task.key} task={task} last={i === tasks.length - 1} disabled={busy} onToggle={() => toggle(task)} />)}</Stack> : null}
    <Dialog visible={choosing} title="Choose this week’s prep day" onClose={() => setChoosing(false)}>
      <PlanCalendar date={picked} onChange={setPicked} weekOf={today} />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: usual }} onPress={() => setUsual(v => !v)}>
        <Row style={{ gap: space.sm }}><Check on={usual} /><Text style={{ flex: 1 }}>Make {weekday.format(noon(picked))} my usual prep day</Text></Row>
      </Pressable>
      <Button label="Save" busy={busy} onPress={() => void change(d => choosePrepDay(d, picked, usual)).then(ok => { if (ok) setChoosing(false); })} />
    </Dialog>
  </AppScreen>;
}

function Check({ on }: { on: boolean }) {
  return <View style={{ width: 24, height: 24, borderRadius: radius.control / 2, borderWidth: 1.5, borderColor: on ? colors.brand : colors.border, backgroundColor: on ? colors.brand : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
    {on ? <Icon name="check" size={16} color={colors.onBrand} /> : null}
  </View>;
}

function TaskRow({ task, last, disabled, onToggle }: { task: PrepTask; last: boolean; disabled: boolean; onToggle: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: task.done, disabled }} accessibilityLabel={`${task.title}. ${task.detail}. ${task.store}`} disabled={disabled} onPress={onToggle}>
    <Row style={{ gap: space.md, alignItems: 'flex-start', paddingVertical: space.md, borderBottomWidth: last ? 0 : token('semantic.border.default'), borderBottomColor: colors.border }}>
      <View style={{ paddingTop: 2 }}><Check on={task.done} /></View>
      <Stack gap={space.xxs} style={{ flex: 1 }}>
        <Text role="body-strong" style={task.done ? { color: colors.muted, textDecorationLine: 'line-through' } : undefined}>{task.title}</Text>
        <Text role="small" muted>{task.detail}</Text>
        <Text role="caption" muted>{task.store}</Text>
      </Stack>
    </Row>
  </Pressable>;
}
