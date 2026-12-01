import { useEffect, useState } from 'react';
import { Pressable, TextInput } from 'react-native';
import { FoodImage } from '@/components/food-image';
import { Button, Dialog, Icon, Row, Stack, Text } from '@/components/ui';
import type { SwapOption } from '@/fixtures/swaps';
import type { MealSwap } from '@/models/domain';
import { colors, radius, space, token, typography } from '@/theme';
import { layout } from '@/theme/layout';

/**
 * An ingredient in a pop-up: its photo, the amount, and what it does. A Swap button opens a dropdown right inside the pop-up with recommended
 * swaps and a field for anything else; picking one applies it and closes. A swapped ingredient shows what it replaced and can be put back.
 */
export function IngredientPopup({ visible, onClose, name, original, photoId, amount, purpose, options, current, onSwap, startOpen, busy }: {
  visible: boolean; onClose: () => void; name: string; original: string; photoId: string; amount: string; purpose?: string; options: SwapOption[];
  current?: MealSwap; onSwap: (swap: MealSwap | null) => void; startOpen?: boolean; busy?: boolean;
}) {
  const [open, setOpen] = useState(!!startOpen);
  const [typed, setTyped] = useState('');
  useEffect(() => { if (visible) { setOpen(!!startOpen); setTyped(''); } }, [visible, startOpen]);
  const pick = (swap: MealSwap | null) => { onSwap(swap); onClose(); };
  const note = current ? options.find(option => option.label === current.label)?.note : undefined;
  return <Dialog visible={visible} title={name} onClose={onClose}>
    <Stack gap={space.sm} style={{ alignItems: 'center' }}>
      <FoodImage foodId={photoId} size={110} />
      <Text role="title">{amount}</Text>
      {current ? <Text muted>Instead of {original.toLowerCase()}</Text> : null}
    </Stack>
    {purpose ? <Text muted style={{ textAlign: 'center' }}>{purpose}</Text> : null}
    {note ? <Text role="small" muted style={{ textAlign: 'center' }}>{note}</Text> : null}
    <Button label="Swap" variant="secondary" disabled={busy} onPress={() => setOpen(o => !o)} />
    {open ? <Stack gap={space.xs} style={{ backgroundColor: colors.card, borderRadius: radius.control, borderWidth: token('semantic.border.default'), borderColor: colors.border, overflow: 'hidden' }}>
      {options.length ? <Text role="label-small" muted style={{ paddingHorizontal: space.md, paddingTop: space.sm }}>SUGGESTED</Text> : null}
      {options.map(option => <Pressable key={option.label} accessibilityRole="button" accessibilityLabel={`Swap for ${option.label}`} disabled={busy} onPress={() => pick({ label: option.label, ...(option.foodId ? { foodId: option.foodId } : {}) })}
        style={({ pressed }) => ({ paddingHorizontal: space.md, paddingVertical: space.sm, opacity: pressed ? 0.6 : 1, borderTopWidth: token('semantic.border.default'), borderTopColor: colors.border })}>
        <Row style={{ justifyContent: 'space-between' }}><Text role="body-strong">{option.label}</Text>{current?.label === option.label ? <Icon name="check" size={18} color={colors.brand} /> : null}</Row>
        {option.note ? <Text role="small" muted>{option.note}</Text> : null}
      </Pressable>)}
      <Stack gap={space.xs} style={{ padding: space.md, borderTopWidth: options.length ? token('semantic.border.default') : 0, borderTopColor: colors.border }}>
        <Text role="label-small" muted>SOMETHING ELSE</Text>
        <Row style={{ gap: space.sm }}>
          <TextInput value={typed} onChangeText={setTyped} placeholder={`What are you using instead of ${original.toLowerCase()}?`} placeholderTextColor={colors.muted} maxLength={60} accessibilityLabel={`Something else instead of ${original}`}
            style={{ ...typography.small, flex: 1, color: colors.ink, backgroundColor: colors.canvas, borderRadius: radius.control, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.sm, minHeight: layout.fieldHeight }} />
          <Button compact label="Use" disabled={!typed.trim() || busy} onPress={() => pick({ label: typed.trim() })} />
        </Row>
      </Stack>
    </Stack> : null}
    {current ? <Button label={`Use ${original.toLowerCase()} after all`} variant="ghost" disabled={busy} onPress={() => pick(null)} /> : null}
    <Button label="Done" variant="ghost" onPress={onClose} />
  </Dialog>;
}
