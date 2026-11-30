import { useId, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ViewInstance } from 'react-native';
import { Field, Text, useFocusScroll } from '@/components/ui';
import { colors, radius, space, token } from '@/theme';

export interface FoodOption { foodId: string; label: string; aisle: string }

/**
 * Editable food field with an offline suggestion list. While the person types, the page scrolls the field to the top of the screen and the
 * list sits directly underneath it (scrollable); when they finish, the page scrolls back to where the field was.
 */
export function FoodAutocompleteField({ label, value, onChangeText, suggestions, onSelect, onSubmit, placeholder = 'Start typing a food' }: {
  label: string; value: string; onChangeText: (value: string) => void; suggestions: FoodOption[];
  onSelect: (food: FoodOption) => void; onSubmit?: (value: string) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const page = useFocusScroll();
  const owner = useId();
  const wrap = useRef<ViewInstance>(null);
  const lifted = useRef(false);
  const { height } = useWindowDimensions();
  const matches = useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    if (!query) return [];
    return suggestions.filter(item => item.label.toLocaleLowerCase().includes(query))
      .sort((a, b) => Number(!a.label.toLocaleLowerCase().startsWith(query)) - Number(!b.label.toLocaleLowerCase().startsWith(query)) || a.label.localeCompare(b.label))
      .slice(0, 30);
  }, [value, suggestions]);

  const lift = () => { if (!lifted.current) { lifted.current = true; page?.toTop(wrap.current, owner); } };
  const settle = () => { lifted.current = false; page?.restore(owner); };
  return <View ref={wrap}>
    <Field label={label} value={value} onChangeText={next => { setOpen(true); lift(); onChangeText(next); }} placeholder={placeholder} autoScroll={!page}
      onFocus={() => { setOpen(true); lift(); }} onSubmitEditing={onSubmit ? () => onSubmit(value) : undefined} blurOnSubmit={!onSubmit} returnKeyType={onSubmit ? 'done' : undefined}
      onBlur={() => setTimeout(() => { setOpen(false); settle(); }, 180)} autoCorrect={false} />
    {open && matches.length ? <View style={[styles.suggestions, { maxHeight: Math.min(260, height * 0.34) }]}>
      <ScrollView keyboardShouldPersistTaps="always" nestedScrollEnabled>
        {matches.map(item => <Pressable key={item.foodId} accessibilityRole="button" accessibilityLabel={`Use ${item.label}`} onPress={() => { onSelect(item); setOpen(false); settle(); }} style={styles.suggestionRow}>
          <Text role="body-strong">{item.label}</Text><Text role="caption" muted>{item.aisle}</Text>
        </Pressable>)}
      </ScrollView>
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  suggestions: { marginTop: space.xs, borderRadius: radius.control, backgroundColor: colors.card, borderWidth: token('semantic.border.default'), borderColor: colors.border, overflow: 'hidden' },
  suggestionRow: { minHeight: token('component.control.min-height'), paddingHorizontal: space.md, paddingVertical: space.xs,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, borderBottomWidth: token('semantic.border.default'), borderBottomColor: colors.border },
});
