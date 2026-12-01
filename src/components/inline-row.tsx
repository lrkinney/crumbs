import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, Text } from '@/components/ui';
import { colors, space, token } from '@/theme';

/**
 * A settings row that opens in place instead of in a pop-up: the label and current value stay on the row, and the controls appear right under it.
 * Same look as the other option rows (divider, no fill).
 */
export function InlineRow({ label, value, open, onToggle, last, children }: { label: string; value: string; open: boolean; onToggle: () => void; last?: boolean; children: ReactNode }) {
  return <View style={{ borderBottomWidth: last ? 0 : token('semantic.border.default'), borderBottomColor: colors.border }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}. ${value}`} onPress={onToggle}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}>
      <Stack gap={space.xxs} style={{ flex: 1 }}><Text role="small" muted>{label}</Text><Text role="body-strong">{value}</Text></Stack>
      <Text muted style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>›</Text>
    </Pressable>
    {open ? <View style={{ paddingBottom: space.md, gap: space.sm }}>{children}</View> : null}
  </View>;
}
