import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { IconButton, Text } from '@/components/ui';
import { toStoredQuantity, type InputUnit } from '@/services/quantities';
import { colors, radius, space, token, typography } from '@/theme';

const STEP: Record<InputUnit, number> = { each: 1, breast: 1, oz: 1, lb: 0.5, 'fl oz': 1, cup: 0.25, tbsp: 1, tsp: 1 };
const LABEL: Partial<Record<InputUnit, string>> = { breast: 'breasts' };
const show = (value: number) => String(Number(value.toFixed(2)));
const same = (a: InputUnit, b: InputUnit) => toStoredQuantity(1, a).unit === toStoredQuantity(1, b).unit;

/**
 * One compact control for "how much": − number + with the unit labels attached to it in the same outlined shape.
 * Tap the unit to switch (the number converts, so 8 oz becomes 0.5 lb); type the number or nudge it with − and +.
 */
export function QuantityInput({ label, value, unit, units, onChange }: { label: string; value: number; unit: InputUnit; units: InputUnit[]; onChange: (value: number, unit: InputUnit) => void }) {
  const [text, setText] = useState(show(value));
  useEffect(() => { if (Number(text.replace(',', '.')) !== value) setText(show(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = STEP[unit];
  const nudge = (direction: 1 | -1) => onChange(Math.max(step, Math.round((value + direction * step) * 100) / 100), unit);
  const pick = (next: InputUnit) => {
    if (next === unit) return;
    const converted = same(unit, next) ? value * toStoredQuantity(1, unit).amount / toStoredQuantity(1, next).amount : value;
    onChange(Math.round(converted * 100) / 100 || step, next);
  };
  return <View accessibilityLabel={label} style={{ alignSelf: 'flex-start', maxWidth: '100%', borderRadius: radius.control, borderWidth: token('semantic.border.default'), borderColor: colors.border, backgroundColor: colors.card, overflow: 'hidden' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
      <IconButton bare compact name="minus" label={`Decrease ${label.toLowerCase()}`} disabled={value <= step} onPress={() => nudge(-1)} />
      <TextInput value={text} accessibilityLabel={label} keyboardType="decimal-pad" selectTextOnFocus maxLength={7}
        onChangeText={next => { setText(next); const n = Number(next.replace(',', '.')); if (Number.isFinite(n) && n > 0) onChange(n, unit); }}
        onBlur={() => setText(show(value))}
        style={{ ...typography.body, fontFamily: 'MatterSemibold', color: colors.ink, minWidth: 48, width: 56, textAlign: 'center', paddingVertical: space.xs, paddingHorizontal: 0 }} />
      <IconButton bare compact name="add" label={`Increase ${label.toLowerCase()}`} onPress={() => nudge(1)} />
      {units.length <= 3 ? <UnitSegments units={units} unit={unit} onPick={pick} /> : null}
    </View>
    {units.length > 3 ? <View style={{ borderTopWidth: token('semantic.border.default'), borderTopColor: colors.border }}><UnitSegments units={units} unit={unit} onPick={pick} wrap /></View> : null}
  </View>;
}

function UnitSegments({ units, unit, onPick, wrap }: { units: InputUnit[]; unit: InputUnit; onPick: (u: InputUnit) => void; wrap?: boolean }) {
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: wrap ? 'wrap' : 'nowrap', alignSelf: 'stretch', borderLeftWidth: wrap ? 0 : token('semantic.border.default'), borderLeftColor: colors.border }}>
    {units.map(u => <Pressable key={u} accessibilityRole="radio" accessibilityState={{ selected: u === unit, checked: u === unit }} accessibilityLabel={LABEL[u] ?? u} onPress={() => onPick(u)}
      style={{ justifyContent: 'center', paddingHorizontal: space.sm, minHeight: token('foundation.space.40'), backgroundColor: u === unit ? colors.brand : 'transparent' }}>
      <Text role="small" style={{ color: u === unit ? colors.onBrand : colors.ink }}>{LABEL[u] ?? u}</Text>
    </Pressable>)}
  </View>;
}
