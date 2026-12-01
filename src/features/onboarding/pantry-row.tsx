import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Stack, Text } from '@/components/ui';
import { QuantityInput } from '@/components/quantity-input';
import type { PantryItem } from '@/models/domain';
import { GRAMS_PER_OUNCE, inputUnits, toStoredQuantity, type InputUnit } from '@/services/quantities';
import { colors, radius, space, token } from '@/theme';

/** A pantry choice. Picking it opens its quantity control inside the same card, so the amount is right there instead of a fixed default. */
export function PantryRow({ title, detail, selected, onToggle, quantity }: { title: string; detail: string; selected: boolean; onToggle: () => void; quantity?: ReactNode }) {
  return <View style={{ borderRadius: radius.control, borderWidth: token('semantic.border.default'), borderColor: selected ? colors.brand : colors.border, backgroundColor: selected ? colors.success : 'transparent', overflow: 'hidden' }}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={`${title}. ${detail}`} onPress={onToggle}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
      <Stack gap={token('foundation.space.2')} style={{ flex: 1 }}><Text role="label">{title}</Text><Text role="small" muted>{detail}</Text></Stack>
      <View style={{ width: space.lg, height: space.lg, borderWidth: token('semantic.border.default'), borderColor: colors.border, borderRadius: token('foundation.radius.4'), justifyContent: 'center', alignItems: 'center' }}>
        {selected ? <Icon name="check" size={space.lg} color={colors.muted} /> : null}
      </View>
    </Pressable>
    {selected && quantity ? <View style={{ paddingHorizontal: space.md, paddingBottom: space.sm }}>{quantity}</View> : null}
  </View>;
}

/** The unit an item starts out shown in: counts as "each", chicken as breasts, weights as oz (lb from a pound up), liquids as fl oz. */
function startUnit(item: PantryItem): InputUnit {
  if (item.foodId === 'chicken') return 'breast';
  if (item.unit === 'each') return 'each';
  if (item.unit === 'g') return item.amount >= 16 * GRAMS_PER_OUNCE ? 'lb' : 'oz';
  return 'fl oz';
}

/** QuantityInput for a stored pantry item: converts between the stored amount and whatever unit it is shown in. */
export function PantryQuantity({ item, unit, onChange }: { item: PantryItem; unit?: InputUnit; onChange: (item: PantryItem, value: number, unit: InputUnit) => void }) {
  const shown = unit ?? startUnit(item);
  const value = item.amount / toStoredQuantity(1, shown).amount;
  return <QuantityInput label={`${item.label} amount`} value={Math.round(value * 100) / 100} unit={shown} units={inputUnits({ foodId: item.foodId, unit: item.unit })} onChange={(next, nextUnit) => onChange(item, next, nextUnit)} />;
}
