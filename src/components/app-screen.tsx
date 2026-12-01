import { Children, cloneElement, isValidElement, type PropsWithChildren, type ReactElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Icon, IconButton, Row, Screen, Stack, Text, type IconName } from '@/components/ui';
import { useApp } from '@/state/app-state';
import { colors, radius, space, token, type TypeRole } from '@/theme';
import { layout } from '@/theme/layout';
import { StandaloneTabs } from '@/components/navigation';

export function ProfileLink() {
  const { data } = useApp();
  return <Pressable accessibilityRole="button" accessibilityLabel="Your kitchen and household" onPress={() => router.push('/household')} style={styles.profile}>
    <Text role="label" muted>{data.household.name}</Text><Icon name="user" color={colors.muted} />
  </Pressable>;
}
export function AppScreen({ title, subtitle, children, back = true, largeTitle, titleRole, bodyGap = layout.journeyBodyGap, footer, headerLeft, floatLeft, footerSafeArea = false, navigation }: PropsWithChildren<{
  title: string; subtitle?: string; back?: boolean; largeTitle?: boolean; titleRole?: TypeRole; bodyGap?: number;
  footer?: ReactNode; headerLeft?: ReactNode; floatLeft?: ReactNode; footerSafeArea?: boolean;
  navigation?: 'index' | 'plan' | 'shop' | 'cook' | 'pantry';
}>) {
  const backButton = <IconButton name="back" label="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />;
  return <View style={{ flex: 1 }}><Screen footer={footer} footerSafeArea={footerSafeArea} contentStyle={{ gap: bodyGap }}
    floating={floatLeft ? { left: floatLeft } : back && !headerLeft ? { left: backButton } : {}}
    header={<Stack gap={layout.headerTitleGap}>
      {/* The profile link scrolls with the page. Where the back button floats, an empty slot keeps its place in the row. */}
      <Row style={styles.header}>{headerLeft ?? <View style={{ minWidth: token('component.control.min-height'), minHeight: token('component.control.min-height') }} />}<ProfileLink /></Row>
      {title ? <Stack gap={layout.subtitleGap}><Text role={titleRole ?? (largeTitle ? 'display' : 'title')} accessibilityRole="header">{title}</Text>{subtitle ? <Text muted>{subtitle}</Text> : null}</Stack> : null}
    </Stack>}>
    {children}
  </Screen>{navigation ? <StandaloneTabs active={navigation} /> : null}</View>;
}
/** A settings option: title, a quiet line under it, and a chevron, with a divider and no fill (the same look as the rows on Home). */
export function SettingsRow({ title, description, onPress, value, style, last }: { title: string; description?: string; onPress: () => void; value?: string; style?: StyleProp<ViewStyle>; last?: boolean }) {
  const detail = value ?? description;
  return <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${title}. ${detail}` : title} onPress={onPress}
    style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md, opacity: pressed ? 0.6 : 1,
      borderBottomWidth: last ? 0 : token('semantic.border.default'), borderBottomColor: colors.border }, style]}>
    <Stack gap={space.xxs} style={{ flex: 1 }}><Text role="body-strong">{title}</Text>{detail ? <Text role="small" muted>{detail}</Text> : null}</Stack>
    <Text muted>›</Text>
  </Pressable>;
}
/** Stacks SettingsRows and leaves the divider off the last one. */
export function SettingsList({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return <Stack gap={0}>{rows.map((row, i) => cloneElement(row as ReactElement<{ last?: boolean }>, { last: i === rows.length - 1 }))}</Stack>;
}
export function InfoCard({ title, description, meta, emphasized, children, largeTitle }: PropsWithChildren<{ title: string; description?: string; meta?: string; emphasized?: boolean; largeTitle?: boolean }>) {
  return <Stack gap={space.xs} style={[styles.infoCard, emphasized && { backgroundColor: colors.subtle }]}>
    <Text role={largeTitle ? 'section' : 'card'}>{title}</Text>{description ? <Text>{description}</Text> : null}{meta ? <Text role="label-small" style={{ color: colors.brand }}>{meta}</Text> : null}{children}
  </Stack>;
}
export function FeatureRow({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  return <Row><Icon name={icon} color={colors.muted} /><Stack gap={space.xs} style={{ flex: 1 }}><Text role="label">{title}</Text><Text muted>{description}</Text></Stack></Row>;
}
const styles = StyleSheet.create({
  header: { minHeight: token('component.control.min-height'), justifyContent: 'space-between' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs, minHeight: token('component.control.min-height') },
  settingsRow: { backgroundColor: colors.card, borderRadius: radius.control, padding: token('component.row.padding'), gap: token('component.row.gap') },
  infoCard: { backgroundColor: colors.card, borderRadius: radius.card, padding: token('component.card.padding') },
});
